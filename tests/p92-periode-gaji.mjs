import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { setTimeout as tunggu } from "node:timers/promises";
import { siapkanRekapGaji, tampilkanRekap, bekukanRekapGaji } from "../packages/domain/src/hrd/rekap-gaji.ts";
import { bekukanPayslip } from "../packages/domain/src/hrd/payslip.ts";

const kontainer = process.argv[2] ?? "";
assert.match(kontainer, /^supabase_db_ssn-ck-jalur-(?:[1-6]|ci2?)(?:-p92-review)?$/,
  "Pilih kontainer Supabase lokal P92 yang diizinkan.");
const argumen = ["exec", "-i", kontainer, "psql", "-XAtq", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres"];
const sql = (nilai) => "'" + String(nilai).replaceAll("'", "''") + "'";
const json = (nilai) => sql(JSON.stringify(nilai)) + "::jsonb";
const bulanBonus = "2013-01-01";
const bulanTutup = "2013-02-01";
const bulanBanding = "2013-03-01";
const bulan = [bulanBonus, bulanTutup, bulanBanding];
const daftarBulan = bulan.map(sql).join(",");
const id = "P92-" + randomUUID().slice(0, 8).toUpperCase();
const kode = id;
const alamatSql = sql("uji-" + kode.toLowerCase()) + "||chr(64)||'example.test'";

function sqlSekali(query) {
  return execFileSync("docker", argumen, { input: query, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
}
const aktor = sqlSekali("select md5(" + alamatSql + ")::uuid;");
function jsonSekali(query) {
  const teks = sqlSekali(query);
  const baris = teks.split("\n").find((x) => x.startsWith("P92_JSON:"));
  if (!baris) throw new Error("Keluaran JSON P92 tidak ditemukan: " + teks.slice(0, 200));
  return JSON.parse(baris.slice("P92_JSON:".length));
}

function koneksi() {
  const proses = spawn("docker", argumen, { stdio: ["pipe", "pipe", "pipe"] });
  const selesai = once(proses, "close");
  const baris = createInterface({ input: proses.stdout })[Symbol.asyncIterator]();
  let galat = "";
  proses.stderr.on("data", (isi) => { galat += isi; });
  proses.stdin.on("error", () => {});
  return {
    async jalan(query) {
      const penanda = "p92-" + randomUUID();
      proses.stdin.write(query + ";\n\\echo " + penanda + "\n");
      const hasil = [];
      for (;;) {
        const item = await baris.next();
        if (item.done) {
          await selesai;
          throw new Error(galat || "Koneksi SQL P92 berhenti sebelum selesai.");
        }
        if (item.value === penanda) return hasil.join("\n");
        hasil.push(item.value);
      }
    },
    async lepas() { proses.stdin.end(); await selesai; },
  };
}
function bacaP92(hari) {
  return jsonSekali("select 'P92_JSON:'||public.hrd_p92_baca(" + sql(hari) + "," + sql(aktor) + ")::text;");
}
function nilaiSlip(hari, dataBaca) {
  const sumber = structuredClone(dataBaca.sumber);
  const overlay = structuredClone(dataBaca.overlay);
  const snapshot = siapkanRekapGaji(hari, sumber, overlay);
  const rekap = tampilkanRekap(snapshot, overlay, dataBaca.ditutup, dataBaca.tanda);
  return bekukanPayslip(rekap.orang.find((o) => o.id === id));
}
function simpanBonus(hari, revisi, bonus) {
  const payload = { [id]: { revisi, bonus, catatan: "Catatan uji P92" } };
  return sqlSekali("begin; set local request.jwt.claim.sub=" + sql(aktor)
    + "; set local role authenticated; select public.hrd_p55_simpan(" + sql(hari) + "," + json(payload) + "); commit;");
}
function normalisasiSumber(data) {
  function bersih(nilai) {
    if (Array.isArray(nilai)) return nilai.map(bersih);
    if (!nilai || typeof nilai !== "object") return nilai;
    return Object.fromEntries(Object.keys(nilai).sort().map((k) => [k, bersih(nilai[k])]));
  }
  return bersih(data);
}
function tanpaWaktuTerbit(data) {
  const salinan = structuredClone(data);
  for (const slip of Object.values(salinan.overlay?.slip ?? {})) delete slip.terbit_pada;
  return normalisasiSumber(salinan);
}
function pasangSlipAwal(hari) {
  const bacaAwal = bacaP92(hari);
  const calon = nilaiSlip(hari, bacaAwal.data);
  assert.ok(calon && calon.nominalTercatat?.tf1 > 0 && calon.nominalTercatat?.tf2 > 0,
    "Fixture harus memiliki nominal TF 1 dan TF 2.");
  const tf1 = calon.nominalTercatat.tf1;
  const tf2 = calon.nominalTercatat.tf2;
  sqlSekali("begin; "
    + "insert into hrd.p54_tf1_beku(bulan,karyawan_id,nominal,dibekukan_pada) values ("
    + sql(hari) + "," + sql(id) + "," + tf1 + "," + sql(hari.slice(0, 8) + "05 10:00+07") + "); "
    + "insert into hrd.p54_transfer_resmi(bulan,karyawan_id,tahap,status,pada,nominal) values ("
    + sql(hari) + "," + sql(id) + ",1,'dibayar'," + sql(hari.slice(0, 8) + "05 12:00+07") + "," + tf1 + "),("
    + sql(hari) + "," + sql(id) + ",2,'dibayar'," + sql(hari.slice(0, 8) + "15 12:00+07") + "," + tf2 + "); commit;");
  const bacaSiap = bacaP92(hari);
  const isi = nilaiSlip(hari, bacaSiap.data);
  sqlSekali("select hrd.p58_terbit(" + sql(hari) + "," + sql(id) + "," + json(isi) + ",false);");
  return { isi, baca: bacaP92(hari) };
}
async function tungguKunci(namaTunggu, namaPegang) {
  for (let i = 0; i < 200; i++) {
    const hasil = sqlSekali("select exists(select from pg_stat_activity b join pg_stat_activity a on a.pid=any(pg_blocking_pids(b.pid)) "
      + "where b.application_name=" + sql(namaTunggu) + " and a.application_name=" + sql(namaPegang)
      + " and b.wait_event_type='Lock' and b.wait_event='advisory' and b.state='active')::text;");
    if (hasil === "true") return;
    await tunggu(25);
  }
  throw new Error("Revisi P92 tidak menunggu kunci periode yang dipegang " + namaPegang + ".");
}

let siap = false;
let revisiKoneksi;
let penutupKoneksi;
let tarifRevisi;
try {
  const awal = jsonSekali("select 'P92_JSON:'||jsonb_build_object('tarif',(select count(*) from hrd.gaji_tarif_umum where berlaku_mulai=date '2012-01-01'),"
    + "'periode',(select count(*) from hrd.p54_periode_tutup where bulan in (" + sql(bulanBonus) + "," + sql(bulanTutup) + "," + sql(bulanBanding) + ")))::text;");
  assert.deepEqual(awal, { tarif: 0, periode: 0 },
    "Jalankan P92 pada database lokal sintetis yang bersih untuk bulan uji 2013.");
  tarifRevisi = Number(sqlSekali("begin; "
    + "insert into hrd.outlet(id,nama) values(" + sql(kode) + "," + sql("Outlet Uji " + kode) + "); "
    + "insert into hrd.jam_kerja_outlet(outlet_id,berlaku_mulai,jam_masuk,jam_pulang,toleransi_telat_menit,batas_pulang_cepat_menit,mode_lembur,nominal_lembur) "
    + "values(" + sql(kode) + ",date '2012-01-01',time '09:45',time '21:45',5,30,'per_hari',10000); "
    + "insert into hrd.gaji_tarif_umum(berlaku_mulai,outlet,ck) values (date '2012-01-01',"
    + json({ tarif_jam: 4000, transport_harian: 4000, uang_makan_harian: 10000, lembur_harian: 10000, tunjangan_spv: 250000, tunjangan_wakil_spv: 150000, denda_atribut: 5000 }) + ","
    + json({ tarif_jam: 5000, transport_harian: 7500, lembur_jam: 6500 }) + ") returning revisi; commit;"));
  siap = true;
  sqlSekali("begin; "
    + "insert into public.undangan(alamat,peran) values(" + alamatSql + ",'hrd'); "
    + "insert into auth.users(id,email,raw_app_meta_data) values(" + sql(aktor) + "::uuid," + alamatSql + ",'{\"provider\":\"google\"}'); "
    + "insert into hrd.karyawan(id,nama_lengkap,outlet_id,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat,skema_manual) values("
    + sql(id) + ",'Crew Uji P92'," + sql(kode) + ",'Staff',true,true,date '2012-12-01','probation'); "
    + "insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek) "
    + "select gen_random_uuid(),jenis," + sql(id) + "," + sql(id) + "," + sql(kode) + ",b+i,((b+i)+(case when jenis='masuk' then time '10:05' else time '21:45' end)) at time zone 'Asia/Jakarta',"
    + "statement_timestamp(),false,'dalam_radius'," + sql(kode) + "||'/'||to_char(b,'YYYYMM')||'/'||i||'/'||jenis||'.jpg',false "
    + "from (values (date '2013-01-01'),(date '2013-02-01'),(date '2013-03-01')) x(b) cross join generate_series(1,3) i "
    + "cross join (values ('masuk'),('pulang')) j(jenis); "
    + "insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,bukti,akun,dibuat) "
    + "select 'foto','crew',subjek_id,tanggal,'ok',array_agg(id)," + sql(aktor) + "::uuid,(tanggal+time '22:00') at time zone 'Asia/Jakarta' "
    + "from hrd.absen_kejadian where subjek_id=" + sql(id) + " group by subjek_id,tanggal; "
    + "insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,akun,dibuat) "
    + "select distinct 'hari','crew',subjek_id,tanggal,'sah'," + sql(aktor) + "::uuid,(tanggal+time '22:05') at time zone 'Asia/Jakarta' "
    + "from hrd.absen_kejadian where subjek_id=" + sql(id) + "; commit;");
  const awalBonus = pasangSlipAwal(bulanBonus);
  simpanBonus(bulanBonus, 0, 10000);
  const bacaBonus = bacaP92(bulanBonus);
  const calonBonus = nilaiSlip(bulanBonus, bacaBonus.data);
  assert.notDeepEqual(calonBonus.hasil, awalBonus.isi.hasil, "Perubahan bonus harus mengubah hitungan slip.");
  const tandaBonus = bacaBonus.data.tanda;
  const versiAwal = bacaBonus.data.overlay.slip[id].versi;
  revisiKoneksi = koneksi();
  penutupKoneksi = koneksi();
  await revisiKoneksi.jalan("set application_name='p92-revisi'; set statement_timeout='15s'; set role service_role");
  await penutupKoneksi.jalan("set application_name='p92-bonus'; set statement_timeout='15s'; set request.jwt.claim.sub="
    + sql(aktor) + "; set role authenticated; begin");
  await penutupKoneksi.jalan("select public.hrd_p55_simpan(" + sql(bulanBonus) + ","
    + json({ [id]: { revisi: 1, bonus: 25000, catatan: "Bonus saat revisi menunggu" } }) + ")");
  const menungguBonus = revisiKoneksi.jalan("select public.hrd_p92_revisi(" + sql(bulanBonus) + "," + sql(tandaBonus) + ","
    + json({ [id]: calonBonus }) + "," + json(bacaBonus.validasi) + ")::text");
  await tungguKunci("p92-revisi", "p92-bonus");
  await penutupKoneksi.jalan("commit");
  const hasilBonus = (await menungguBonus).trim();
  assert.ok(hasilBonus === "" || hasilBonus === "null", "Revisi dengan tanda usang harus mengembalikan null.");
  const setelahBonus = jsonSekali("select 'P92_JSON:'||jsonb_build_object("
    + "'tanda',public.hrd_p54_sumber(" + sql(bulanBonus) + "," + sql(aktor) + ")->>'tanda',"
    + "'versi',(select max(versi) from hrd.p54_slip_resmi where bulan=" + sql(bulanBonus) + " and karyawan_id=" + sql(id) + "),"
    + "'isi',(select isi from hrd.p54_slip_resmi where bulan=" + sql(bulanBonus) + " and karyawan_id=" + sql(id) + " order by versi desc limit 1),"
    + "'bonus',(select bonus from hrd.p54_penyesuaian where bulan=" + sql(bulanBonus) + " and karyawan_id=" + sql(id) + "))::text;");
  assert.equal(setelahBonus.versi, versiAwal, "Tanda usang tidak boleh menambah versi slip.");
  assert.deepEqual(setelahBonus.isi, awalBonus.baca.data.overlay.slip[id].isi, "Isi slip lama harus tetap.");
  assert.equal(setelahBonus.bonus, 25000, "Bonus dari koneksi lain harus tersimpan.");
  assert.notEqual(setelahBonus.tanda, tandaBonus);
  console.log("P92: revisi menunggu kunci periode; bonus tersimpan, tanda usang ditolak, versi dan isi slip tetap.");

  // Revisi dengan konteks baru tetap dapat menerbitkan slip sesudah bonus.
  const bacaBonusBaru = bacaP92(bulanBonus);
  const calonBonusBaru = nilaiSlip(bulanBonus, bacaBonusBaru.data);
  const hasilBaru = jsonSekali("select 'P92_JSON:'||public.hrd_p92_revisi(" + sql(bulanBonus) + ","
    + sql(bacaBonusBaru.data.tanda) + "," + json({ [id]: calonBonusBaru }) + "," + json(bacaBonusBaru.validasi) + ")::text;");
  assert.equal(hasilBaru[id].versi, versiAwal + 1, "Revisi dengan tanda baru harus diterbitkan.");

  // Penutupan periode nyata di antara Baca dan revisi, tanpa mengubah arsip.
  const awalTutup = pasangSlipAwal(bulanTutup);
  simpanBonus(bulanTutup, 0, 5000);
  const bacaTutup = bacaP92(bulanTutup);
  const calonTutup = nilaiSlip(bulanTutup, bacaTutup.data);
  const snapshotTutup = bekukanRekapGaji(
    siapkanRekapGaji(bulanTutup, bacaTutup.data.sumber, bacaTutup.data.overlay), bacaTutup.data.overlay.tf1Beku);
  await penutupKoneksi.lepas();
  penutupKoneksi = koneksi();
  await penutupKoneksi.jalan("set application_name='p92-tutup'; set statement_timeout='15s'; begin");
  const hasilTutup = await penutupKoneksi.jalan("select public.hrd_p54_tutup(" + sql(bulanTutup) + "," + sql(aktor) + ","
    + sql(bacaTutup.data.tanda) + "," + json(snapshotTutup) + ")::text");
  const waktuTutup = hasilTutup.trim().split("\n").at(-1);
  const menungguTutup = revisiKoneksi.jalan("select public.hrd_p92_revisi(" + sql(bulanTutup) + ","
    + sql(bacaTutup.data.tanda) + "," + json({ [id]: calonTutup }) + "," + json(bacaTutup.validasi) + ")::text");
  await tungguKunci("p92-revisi", "p92-tutup");
  await penutupKoneksi.jalan("commit");
  const hasilTutupRevisi = (await menungguTutup).trim();
  assert.ok(hasilTutupRevisi === "" || hasilTutupRevisi === "null", "Revisi sesudah tutup harus ditolak.");
  const arsip = jsonSekali("select 'P92_JSON:'||jsonb_build_object("
    + "'arsip',(select to_jsonb(t) from hrd.p54_periode_tutup t where bulan=" + sql(bulanTutup) + "),"
    + "'versi',(select max(versi) from hrd.p54_slip_resmi where bulan=" + sql(bulanTutup) + " and karyawan_id=" + sql(id) + "),"
    + "'isi',(select isi from hrd.p54_slip_resmi where bulan=" + sql(bulanTutup) + " and karyawan_id=" + sql(id) + " order by versi desc limit 1))::text;");
  assert.equal(new Date(arsip.arsip.ditutup_pada).getTime(), new Date(waktuTutup).getTime(), "Waktu arsip tutup tidak boleh berubah.");
  assert.equal(arsip.arsip.tanda_sumber, bacaTutup.data.tanda, "Tanda arsip harus tetap.");
  assert.deepEqual(arsip.arsip.snapshot, snapshotTutup, "Snapshot arsip tidak boleh berubah atau dibentuk ulang oleh revisi.");
  assert.equal(arsip.versi, 1, "Revisi sesudah tutup tidak boleh mengubah versi slip.");
  assert.deepEqual(arsip.isi, awalTutup.baca.data.overlay.slip[id].isi, "Isi slip sesudah tutup tidak boleh berubah.");
  console.log("P92: revisi menunggu penutupan; periode tertutup menolak tanda usang, versi, isi slip, dan arsip tetap.");

  // Pembanding hasil akhir Baca sesudah revisi terhadap main pada fixture yang sama.
  pasangSlipAwal(bulanBanding);
  simpanBonus(bulanBanding, 0, 15000);
  const bacaBanding = bacaP92(bulanBanding);
  const calonBanding = nilaiSlip(bulanBanding, bacaBanding.data);
  const fixtureSumber = readFileSync(new URL("../supabase/tests/fixtures/p92_sumber_main.inc", import.meta.url), "utf8");
  const fixtureRevisi = readFileSync(new URL("../supabase/tests/fixtures/p92_revisi_main.inc", import.meta.url), "utf8");
  const keluaranMain = sqlSekali("begin;\n" + fixtureSumber + "\n" + fixtureRevisi + "\n"
    + "select public.hrd_p58_revisi(" + sql(bulanBanding) + "," + sql(bacaBanding.data.tanda) + "," + json({ [id]: calonBanding }) + ");\n"
    + "select 'P92_MAIN:'||public.hrd_p54_sumber(" + sql(bulanBanding) + "," + sql(aktor) + ")::text;\nrollback;");
  const barisMain = keluaranMain.split("\n").find((x) => x.startsWith("P92_MAIN:"));
  assert.ok(barisMain, "Keluaran Baca main tidak ditemukan.");
  const akhirMain = JSON.parse(barisMain.slice("P92_MAIN:".length));
  const keluaranP92 = sqlSekali("begin;\n"
    + "select public.hrd_p92_revisi(" + sql(bulanBanding) + "," + sql(bacaBanding.data.tanda) + ","
    + json({ [id]: calonBanding }) + "," + json(bacaBanding.validasi) + ");\n"
    + "select 'P92_BARU:'||(public.hrd_p92_baca(" + sql(bulanBanding) + "," + sql(aktor) + ")->'data')::text;\nrollback;");
  const barisP92 = keluaranP92.split("\n").find((x) => x.startsWith("P92_BARU:"));
  assert.ok(barisP92, "Keluaran Baca P92 tidak ditemukan.");
  const akhirP92 = JSON.parse(barisP92.slice("P92_BARU:".length));
  assert.equal(akhirMain.overlay.slip[id].versi, 2);
  assert.equal(akhirP92.overlay.slip[id].versi, 2);
  assert.equal(akhirP92.overlay.slip[id].isi.hasil.komponen.bonus, 15000);
  assert.deepEqual(tanpaWaktuTerbit(akhirP92), tanpaWaktuTerbit(akhirMain),
    "Hasil akhir Baca P92 harus identik dengan main selain waktu terbit slip.");
  assert.deepEqual(akhirP92.overlay.bayar, akhirMain.overlay.bayar);
  assert.deepEqual(akhirP92.overlay.tf1Beku, akhirMain.overlay.tf1Beku);
  assert.deepEqual(akhirP92.overlay.slip[id].isi, akhirMain.overlay.slip[id].isi);
  assert.equal(akhirP92.tanda, akhirMain.tanda);
  console.log("P92: hasil akhir Baca sesudah revisi identik dengan main; hanya terbit_pada yang dikecualikan.");
} finally {
  await Promise.all([
    revisiKoneksi?.lepas(),
    penutupKoneksi?.lepas(),
  ].map((p) => p?.catch(() => {})));
  if (siap) {
    sqlSekali("begin; "
      + "delete from hrd.p54_periode_tutup where bulan in (" + daftarBulan + ") and ditutup_oleh=" + sql(aktor) + "::uuid; "
      + "delete from hrd.p55_riwayat_penyesuaian where bulan in (" + daftarBulan + ") and karyawan_id=" + sql(id) + "; "
      + "delete from hrd.p55_pembagian where bulan in (" + daftarBulan + ") and outlet_id=" + sql(kode) + "; "
      + "delete from hrd.p54_penyesuaian where bulan in (" + daftarBulan + ") and karyawan_id=" + sql(id) + "; "
      + "delete from hrd.p54_slip_resmi where bulan in (" + daftarBulan + ") and karyawan_id=" + sql(id) + "; "
      + "delete from hrd.p54_transfer_resmi where bulan in (" + daftarBulan + ") and karyawan_id=" + sql(id) + "; "
      + "delete from hrd.p54_tf1_beku where bulan in (" + daftarBulan + ") and karyawan_id=" + sql(id) + "; "
      + "delete from hrd.p48_putusan where subjek=" + sql(id) + "; "
      + "delete from hrd.absen_kejadian where subjek_id=" + sql(id) + "; "
      + "delete from hrd.karyawan where id=" + sql(id) + "; "
      + "delete from hrd.jam_kerja_outlet where outlet_id=" + sql(kode) + "; "
      + "delete from hrd.outlet where id=" + sql(kode) + "; "
      + "delete from hrd.gaji_tarif_umum where revisi=" + tarifRevisi + "; "
      + "delete from public.profil where id=" + sql(aktor) + "::uuid; "
      + "delete from auth.users where id=" + sql(aktor) + "::uuid; "
      + "delete from public.undangan where alamat=" + alamatSql + "; commit;");
  }
}
