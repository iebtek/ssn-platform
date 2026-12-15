import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { setTimeout as tunggu } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { siapkanRekapGaji, tampilkanRekap, bekukanRekapGaji } from "../packages/domain/src/hrd/rekap-gaji.ts";
import { bekukanPayslip } from "../packages/domain/src/hrd/payslip.ts";
import { koneksiDockerLokal, proyekUji } from "./p92-docker-lokal.mjs";

const kontainer = process.argv[2] ?? "";
const proyek = proyekUji(kontainer, process.env);
for (const jalur of ["1", "2", "3", "4", "5", "6"]) {
  assert.throws(() => proyekUji("supabase_db_ssn-ck-jalur-" + jalur, {
    GITHUB_ACTIONS: "true", SUPABASE_CI_PROJECT: "ssn-ck-jalur-" + jalur,
  }), /hanya boleh/);
}
assert.throws(() => proyekUji("supabase_db_ssn-ck-jalur-ci", {}), /hanya boleh/);
assert.throws(() => proyekUji("supabase_db_ssn-ck-jalur-ci", {
  GITHUB_ACTIONS: "true", SUPABASE_CI_PROJECT: "ssn-ck-jalur-ci2",
}), /hanya boleh/);
const { docker, env, idKontainer } = koneksiDockerLokal(kontainer, proyek);
const psql = ["psql", "-XAtq", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres"];
const argumen = [...docker, "exec", "-i", idKontainer, ...psql];
const argumenAdmin = [...docker, "exec", "-i", idKontainer, "psql", "-XAtq", "-v", "ON_ERROR_STOP=1",
  "-U", "supabase_admin", "-d", "postgres"];
const sql = (nilai) => "'" + String(nilai).replaceAll("'", "''") + "'";
const json = (nilai) => sql(JSON.stringify(nilai)) + "::jsonb";
const bulanBonus = "2013-01-01";
const bulanTutup = "2013-02-01";
const bulanBanding = "2013-03-01";
const bulanTutupAktif = "2013-04-01";
const bulan = [bulanBonus, bulanTutup, bulanBanding, bulanTutupAktif];
const daftarBulan = bulan.map(sql).join(",");
const id = "P92-" + randomUUID().slice(0, 8).toUpperCase();
const kode = id;
const alamatSql = sql("uji-" + kode.toLowerCase()) + "||chr(64)||'example.test'";

function sqlSekali(query, koneksi = argumen) {
  return execFileSync("docker", koneksi, { input: query, encoding: "utf8", env, stdio: ["pipe", "pipe", "pipe"] }).trim();
}
function sqlAdmin(query) {
  return execFileSync("docker", argumenAdmin, { input: query, encoding: "utf8", env, stdio: ["pipe", "pipe", "pipe"] }).trim();
}
function bacaJson(teks) {
  const baris = teks.split("\n").find((x) => x.startsWith("P92_JSON:"));
  if (!baris) throw new Error("Keluaran JSON P92 tidak ditemukan: " + teks.slice(0, 200));
  return JSON.parse(baris.slice("P92_JSON:".length));
}
function jsonSekali(query, koneksi = argumen) {
  return bacaJson(sqlSekali(query, koneksi));
}

const jumlahBaris = (skema, tabel) => "(xpath('/row/n/text()',query_to_xml('select count(*) n from "
  + skema + "." + tabel + "',false,true,'')))[1]::text::int";
const periksaData = "select 'P92_JSON:'||coalesce(jsonb_object_agg(nama,jumlah),'{}'::jsonb)::text from ("
  + "select schemaname||'.'||relname nama,"
  + "(xpath('/row/n/text()',query_to_xml(case when schemaname||'.'||relname='hrd.berkah_bulan' "
  + "then 'select count(*) n from hrd.berkah_bulan where salin_dari is not null or revisi<>0' "
  + "else format('select count(*) n from %I.%I',schemaname,relname) end,false,true,'')))[1]::text::int jumlah "
  + "from pg_stat_user_tables where schemaname in ('hrd','public','ck','fin') "
  + "union all select 'auth.users'," + jumlahBaris("auth", "users")
  + " union all select 'auth.identities'," + jumlahBaris("auth", "identities")
  + " union all select 'auth.sessions'," + jumlahBaris("auth", "sessions")
  + " union all select 'auth.refresh_tokens'," + jumlahBaris("auth", "refresh_tokens")
  + " union all select 'storage.objects'," + jumlahBaris("storage", "objects") + ") x";
async function bacaBawaanMigrasi() {
  const soket = createServer();
  soket.listen(0, "127.0.0.1");
  await once(soket, "listening");
  const { port } = soket.address();
  const tertutup = once(soket, "close");
  soket.close();
  await tertutup;

  const proyekBawaan = "ssn-p92-bawaan-" + randomUUID().slice(0, 8);
  const cli = fileURLToPath(new URL("../node_modules/.bin/supabase", import.meta.url));
  const supabase = new URL("../supabase/", import.meta.url);
  const configAsal = readFileSync(new URL("config.jsonc", supabase), "utf8");
  const configProyek = configAsal.replace('"ssn-platform-local"', JSON.stringify(proyekBawaan));
  assert.ok(configProyek !== configAsal, "ID proyek pembanding P92 belum terganti.");
  const config = configProyek.replace('"port": 54322', '"port": ' + port);
  assert.ok(config !== configProyek, "Port database pembanding P92 belum terganti.");
  const dir = mkdtempSync(join(tmpdir(), proyekBawaan + "-"));
  const opsi = { env: { ...env, DOCKER_HOST: docker[1] }, stdio: ["ignore", "ignore", "inherit"] };
  try {
    mkdirSync(join(dir, "supabase"));
    writeFileSync(join(dir, "supabase", "config.jsonc"), config);
    cpSync(new URL("migrations/", supabase), join(dir, "supabase", "migrations"), { recursive: true });

    // Pembanding dibuat terpisah agar perubahan pada database uji tidak ikut dianggap bawaan.
    execFileSync(cli, ["db", "start", "--workdir", dir], opsi);
    const awal = koneksiDockerLokal("supabase_db_" + proyekBawaan, proyekBawaan);
    const koneksi = [...awal.docker, "exec", "-i", awal.idKontainer, ...psql];
    return jsonSekali("begin read only; " + periksaData + "; commit;", koneksi);
  } finally {
    try {
      execFileSync(cli, ["stop", "--workdir", dir, "--project-id", proyekBawaan, "--no-backup"], opsi);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
}

const barisBawaan = await bacaBawaanMigrasi();
function pastikanBersih(data) {
  assert.deepEqual(data, barisBawaan, "Database uji P92 berisi data selain bawaan migrasi.");
}
let cronAktif;
// Penjadwal Berkah (hrd-kunci-voucher-berkah) menulis hrd.berkah_bulan tiap jam. Jeda dulu sebelum cek pertama,
// lalu tunggu job yang sudah terlanjur berjalan agar tidak menulis di tengah pemeriksaan.
const jobCronBerjalan = "select count(*) from cron.job_run_details d where d.status in ('starting','running') "
  + "and (d.job_pid is null or exists(select from pg_stat_activity a where a.pid=d.job_pid))";
async function matikanCron() {
  cronAktif = JSON.parse(sqlAdmin("select coalesce(jsonb_agg(jobid),'[]'::jsonb)::text from cron.job where active;"));
  assert.ok(Array.isArray(cronAktif) && cronAktif.every(Number.isInteger));
  sqlAdmin("begin; update cron.job set active=false where active; commit;");
  let menunggu = 0;
  for (; Number(sqlAdmin(jobCronBerjalan)) > 0; menunggu++) {
    assert.ok(menunggu < 120, "Job pg_cron belum selesai setelah 30 detik; pemeriksaan bersih dibatalkan.");
    await tunggu(250);
  }
  if (menunggu) console.log("P92: menunggu job pg_cron yang sudah berjalan selesai (" + menunggu * 250 + " ms).");
  pastikanBersih(jsonSekali("begin read only; " + periksaData + "; commit;"));
}
function pulihkanCron() {
  if (!cronAktif?.length) return;
  sqlAdmin("begin; update cron.job set active=true where jobid in (" + cronAktif.join(",") + "); commit;");
}
const aktor = sqlSekali("select md5(" + alamatSql + ")::uuid;");

function koneksi() {
  const proses = spawn("docker", argumen, { env, stdio: ["pipe", "pipe", "pipe"] });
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
  // Edge memanggil Baca sebagai service_role (bukan pemilik) di transaksi baru; tiru persis agar hak akses teruji.
  return jsonSekali("begin; set local role service_role; " + kueriBaca("hrd_p92_baca", hari) + "; commit;");
}
function kueriBaca(fungsi, hari) {
  return "select 'P92_JSON:'||public." + fungsi + "(" + sql(hari) + "," + sql(aktor) + ")::text";
}
function susunRekap(hari, dataBaca) {
  const sumber = structuredClone(dataBaca.sumber);
  const overlay = structuredClone(dataBaca.overlay);
  const snapshot = siapkanRekapGaji(hari, sumber, overlay);
  const rekap = tampilkanRekap(snapshot, overlay, dataBaca.ditutup, dataBaca.tanda);
  return { snapshot, rekap };
}
function nilaiSlip(hari, dataBaca) {
  return bekukanPayslip(susunRekap(hari, dataBaca).rekap.orang.find((o) => o.id === id));
}
function calonRevisi(rekap) {
  // Fixture tanpa atribut mengikuti jalur Edge yang tidak memerlukan data historis.
  for (const { isi } of Object.values(rekap.slip)) {
    assert.equal(isi.hasil.komponen.kejadianAtribut ?? 0, 0);
    assert.equal(isi.hasil.komponen.dendaAtribut ?? 0, 0);
  }
  return Object.fromEntries(rekap.orang.flatMap((orang) => {
    const calon = rekap.slip[orang.id] && bekukanPayslip(orang);
    return calon ? [[orang.id, calon]] : [];
  }));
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
function tutupFixture(koneksiPenutup, hari, tanda, snapshotTutup, revisiSlip) {
  assert.ok(Array.isArray(snapshotTutup.tidakTampil) && snapshotTutup.tidakTampil.every((crew) => crew === id),
    "tidakTampil memuat sasaran di luar fixture P92.");
  if (revisiSlip !== undefined) {
    assert.ok(revisiSlip && typeof revisiSlip === "object" && !Array.isArray(revisiSlip)
      && Object.entries(revisiSlip).every(([crew, calon]) => crew === id && calon?.id === id),
      "revisiSlip memuat sasaran di luar fixture P92.");
  }
  return koneksiPenutup.jalan("select public.hrd_p54_tutup(" + sql(hari) + "," + sql(aktor) + ","
    + sql(tanda) + "," + json({ ...snapshotTutup, revisiSlip }) + ")::text");
}

const tanpaKueri = { jalan: () => assert.fail("Payload berbahaya sempat dikirim ke penutup.") };
assert.throws(() => tutupFixture(tanpaKueri, bulanTutupAktif, "", { tidakTampil: ["Crew luar fixture"] }, {}),
  /tidakTampil memuat sasaran/);
assert.throws(() => tutupFixture(tanpaKueri, bulanTutupAktif, "", { tidakTampil: [] }, { "Crew luar fixture": { id } }),
  /revisiSlip memuat sasaran/);
assert.throws(() => tutupFixture(tanpaKueri, bulanTutupAktif, "", { tidakTampil: [] }, { [id]: { id: "Crew luar fixture" } }),
  /revisiSlip memuat sasaran/);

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

function kueriArsip(hari) {
  const semuaSlip = "from hrd.p54_slip_resmi s where s.bulan=" + sql(hari) + " and s.karyawan_id=" + sql(id);
  return "select 'P92_JSON:'||jsonb_build_object("
    + "'arsip',(select to_jsonb(t) from hrd.p54_periode_tutup t where t.bulan=" + sql(hari) + "),"
    + "'versi',(select max(versi) " + semuaSlip + "),"
    + "'isi',(select isi " + semuaSlip + " order by versi desc limit 1),"
    + "'riwayatSlip',(select jsonb_agg(to_jsonb(s) order by s.versi) " + semuaSlip + "))::text";
}

async function ujiTutup(hari, aktif, revisi) {
  const awal = pasangSlipAwal(hari);
  simpanBonus(hari, 0, 5000);
  const bacaUsang = bacaP92(hari);
  const calonUsang = nilaiSlip(hari, bacaUsang.data);
  if (aktif) simpanBonus(hari, 1, 12000);
  const dataTutup = jsonSekali(kueriBaca("hrd_p54_sumber", hari));
  const { snapshot, rekap } = susunRekap(hari, dataTutup);
  const snapshotTutup = bekukanRekapGaji(snapshot, dataTutup.overlay.tf1Beku);
  const revisiSlip = aktif ? calonRevisi(rekap) : undefined;
  if (aktif) {
    assert.deepEqual(Object.keys(revisiSlip), [id]);
    assert.equal(calonUsang.hasil.komponen.bonus, 5000);
    assert.equal(revisiSlip[id].hasil.komponen.bonus, 12000);
    assert.notEqual(dataTutup.tanda, bacaUsang.data.tanda);
  }

  const nama = aktif ? "p92-tutup-aktif" : "p92-tutup";
  const penutup = koneksi();
  try {
    await penutup.jalan("set application_name=" + sql(nama) + "; set statement_timeout='15s'; begin");
    const waktuTutup = await tutupFixture(penutup, hari, dataTutup.tanda, snapshotTutup, revisiSlip);
    const saatTutup = bacaJson(await penutup.jalan(kueriArsip(hari)));
    const menunggu = revisi.jalan("select public.hrd_p92_revisi(" + sql(hari) + ","
      + sql(bacaUsang.data.tanda) + "," + json({ [id]: calonUsang }) + "," + json(bacaUsang.validasi) + ")::text");
    menunggu.catch(() => {}); // Galat koneksi tetap diperiksa saat promise ini ditunggu.
    await tungguKunci("p92-revisi", nama);
    await penutup.jalan("commit");
    const hasilRevisi = (await menunggu).trim();
    assert.ok(hasilRevisi === "" || hasilRevisi === "null", "Revisi sesudah tutup harus ditolak.");

    const sesudah = jsonSekali(kueriArsip(hari));
    assert.deepEqual(sesudah, saatTutup, "Revisi yang menunggu tidak boleh mengubah arsip dan riwayat slip.");
    assert.equal(new Date(sesudah.arsip.ditutup_pada).getTime(), new Date(waktuTutup).getTime(), "Waktu arsip tutup tidak boleh berubah.");
    assert.equal(sesudah.arsip.tanda_sumber, dataTutup.tanda, "Tanda arsip harus tetap.");
    assert.deepEqual(sesudah.arsip.snapshot, snapshotTutup, "Snapshot arsip tidak boleh berubah atau dibentuk ulang oleh revisi.");
    if (aktif) {
      assert.equal(saatTutup.versi, 2, "Payload tutup aktif harus menerbitkan versi 2 sebelum commit.");
      assert.equal(saatTutup.isi.hasil.komponen.bonus, 12000, "Slip yang diterbitkan penutup harus memuat bonus terbaru.");
      assert.deepEqual(saatTutup.riwayatSlip.map((slip) => slip.versi), [1, 2]);
    } else {
      assert.equal(sesudah.versi, 1, "Revisi sesudah tutup tidak boleh mengubah versi slip.");
      assert.deepEqual(sesudah.isi, awal.baca.data.overlay.slip[id].isi, "Isi slip sesudah tutup tidak boleh berubah.");
    }
    console.log("P92: revisi menunggu " + nama + "; versi, isi slip dan arsip penutupan tetap.");
  } finally {
    await penutup.lepas();
  }
}

async function hasilBanding(koneksiBanding, definisiMain) {
  const hari = bulanBanding;
  await koneksiBanding.jalan("begin");
  try {
    if (definisiMain) await koneksiBanding.jalan(definisiMain);
    const rpcBaca = definisiMain ? "hrd_p54_sumber" : "hrd_p92_baca";
    const baca = bacaJson(await koneksiBanding.jalan(kueriBaca(rpcBaca, hari)));
    const data = definisiMain ? baca : baca.data;
    const calon = calonRevisi(susunRekap(hari, data).rekap);
    assert.deepEqual(Object.keys(calon), [id]);
    const args = sql(hari) + "," + sql(data.tanda) + "," + json(calon);
    const kueri = definisiMain ? "hrd_p58_revisi(" + args + ")" : "hrd_p92_revisi(" + args + "," + json(baca.validasi) + ")";
    await koneksiBanding.jalan("select public." + kueri);
    const akhir = bacaJson(await koneksiBanding.jalan(kueriBaca(rpcBaca, hari)));
    return { data, calon, akhir: definisiMain ? akhir : akhir.data };
  } finally {
    await koneksiBanding.jalan("rollback");
  }
}

let siap = false;
let revisiKoneksi;
let penutupKoneksi;
let bandingKoneksi;
let tarifRevisi;
let undanganId;
try {
  await matikanCron();
  const dataLuar = jsonSekali("begin; "
    + "insert into hrd.karyawan(id,nama_lengkap,outlet_id,jabatan) values("
    + sql(id) + ",'Crew Uji Guard P92','HO','Staff'); " + periksaData + "; rollback;");
  assert.equal(dataLuar["hrd.karyawan"], 1, "Pengaman harus mendeteksi satu Crew tambahan.");
  assert.throws(() => pastikanBersih(dataLuar), /berisi data selain bawaan migrasi/);
  const tabelBerisi = Object.keys(barisBawaan).find((tabel) => barisBawaan[tabel] > 0);
  assert.ok(tabelBerisi, "Migrasi harus menyediakan baris bawaan untuk uji pengaman.");
  const dataBersih = jsonSekali("begin read only; " + periksaData + "; commit;");
  assert.throws(() => pastikanBersih({ ...dataBersih, [tabelBerisi]: 0 }), /berisi data selain bawaan migrasi/);
  const bulanKosong = jsonSekali("begin; insert into hrd.berkah_bulan(bulan) values (date '2099-01-01'); " + periksaData + "; rollback;");
  assert.doesNotThrow(() => pastikanBersih(bulanKosong), "Baris bulan kosong hasil penjadwal Berkah harus ditoleransi.");
  const bulanDiatur = jsonSekali("begin; insert into hrd.berkah_bulan(bulan,revisi) values (date '2099-01-01',1); " + periksaData + "; rollback;");
  assert.throws(() => pastikanBersih(bulanDiatur), /berisi data selain bawaan migrasi/);
  pastikanBersih(jsonSekali("begin read only; " + periksaData + "; commit;"));
  console.log("P92: jalur umum, Crew tambahan dan sasaran penutupan di luar fixture ditolak.");
  tarifRevisi = Number(sqlSekali("begin; "
    + "insert into hrd.outlet(id,nama) values(" + sql(kode) + "," + sql("Outlet Uji " + kode) + "); "
    + "insert into hrd.jam_kerja_outlet(outlet_id,berlaku_mulai,jam_masuk,jam_pulang,toleransi_telat_menit,batas_pulang_cepat_menit,mode_lembur,nominal_lembur) "
    + "values(" + sql(kode) + ",date '2012-01-01',time '09:45',time '21:45',5,30,'per_hari',10000); "
    + "insert into hrd.gaji_tarif_umum(berlaku_mulai,outlet,ck) values (date '2012-01-01',"
    + json({ tarif_jam: 4000, transport_harian: 4000, uang_makan_harian: 10000, lembur_harian: 10000, tunjangan_spv: 250000, tunjangan_wakil_spv: 150000, denda_atribut: 5000 }) + ","
    + json({ tarif_jam: 5000, transport_harian: 7500, lembur_jam: 6500 }) + ") returning revisi; commit;"));
  siap = true;
  undanganId = sqlSekali("insert into public.undangan(alamat,peran) values(" + alamatSql + ",'hrd') returning id;");
  sqlSekali("begin; "
    + "insert into auth.users(id,email,raw_app_meta_data) values(" + sql(aktor) + "::uuid," + alamatSql + ",'{\"provider\":\"google\"}'); "
    + "insert into hrd.karyawan(id,nama_lengkap,outlet_id,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat,skema_manual) values("
    + sql(id) + ",'Crew Uji P92'," + sql(kode) + ",'Staff',true,true,date '2012-12-01','probation'); "
    + "insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek) "
    + "select gen_random_uuid(),jenis," + sql(id) + "," + sql(id) + "," + sql(kode) + ",b+i,((b+i)+(case when jenis='masuk' then time '10:05' else time '21:45' end)) at time zone 'Asia/Jakarta',"
    + "statement_timestamp(),false,'dalam_radius'," + sql(kode) + "||'/'||to_char(b,'YYYYMM')||'/'||i||'/'||jenis||'.jpg',false "
    + "from unnest(array[" + daftarBulan + "]::date[]) x(b) cross join generate_series(1,3) i "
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
  // Pasang penanganan segera: bila koneksi putus sebelum promise ini ditunggu, penolakannya tidak boleh
  // mematikan proses dan melewati finally. Galatnya tetap muncul saat promise ini di-await di bawah.
  menungguBonus.catch(() => {});
  if (process.env.P92_UJI_GAGAL === "revisi-putus") {
    // Hanya untuk tests/p92-pengaman-gagal-dini.mjs: putuskan koneksi revisi yang sedang menunggu
    // lalu biarkan tungguKunci gagal dini, seperti galat koneksi nyata sebelum kunci terlihat.
    await tunggu(500);
    sqlSekali("select pg_terminate_backend(pid) from pg_stat_activity where application_name='p92-revisi' and pid<>pg_backend_pid();");
  }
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

  await penutupKoneksi.lepas();
  penutupKoneksi = undefined;
  await ujiTutup(bulanTutup, false, revisiKoneksi);
  await ujiTutup(bulanTutupAktif, true, revisiKoneksi);

  // Pembanding hasil akhir Baca sesudah revisi terhadap main pada fixture yang sama.
  pasangSlipAwal(bulanBanding);
  simpanBonus(bulanBanding, 0, 15000);
  const fixtureSumber = readFileSync(new URL("../supabase/tests/fixtures/p92_sumber_main.inc", import.meta.url), "utf8");
  const fixtureRevisi = readFileSync(new URL("../supabase/tests/fixtures/p92_revisi_main.inc", import.meta.url), "utf8");
  bandingKoneksi = koneksi();
  await bandingKoneksi.jalan("set statement_timeout='15s'");
  const main = await hasilBanding(bandingKoneksi, fixtureSumber + "\n" + fixtureRevisi);
  const p92 = await hasilBanding(bandingKoneksi);
  const akhirMain = main.akhir;
  const akhirP92 = p92.akhir;
  assert.equal(akhirMain.overlay.slip[id].versi, 2);
  assert.equal(akhirP92.overlay.slip[id].versi, 2);
  assert.equal(akhirP92.overlay.slip[id].isi.hasil.komponen.bonus, 15000);
  assert.deepEqual(tanpaWaktuTerbit(akhirP92), tanpaWaktuTerbit(akhirMain),
    "Hasil akhir Baca P92 harus identik dengan main selain waktu terbit slip.");
  assert.deepEqual(akhirP92.overlay.bayar, akhirMain.overlay.bayar);
  assert.deepEqual(akhirP92.overlay.tf1Beku, akhirMain.overlay.tf1Beku);
  assert.deepEqual(akhirP92.overlay.slip[id].isi, akhirMain.overlay.slip[id].isi);
  assert.equal(akhirP92.tanda, akhirMain.tanda);
  assert.equal(p92.data.tanda, main.data.tanda, "Tanda Baca awal harus dihitung sama oleh kedua jalur.");
  assert.deepEqual(p92.data.sumber, main.data.sumber, "Sumber Baca awal harus identik di kedua jalur.");
  assert.deepEqual(p92.data, main.data, "Baca awal, termasuk sumber dan tanda, harus sama.");
  assert.deepEqual(p92.calon, main.calon, "Calon slip yang dihitung independen harus sama.");
  console.log("P92: hasil akhir Baca sesudah revisi identik dengan main; hanya terbit_pada yang dikecualikan.");
} finally {
  await Promise.all([
    revisiKoneksi?.lepas(),
    penutupKoneksi?.lepas(),
    bandingKoneksi?.lepas(),
  ].map((p) => p?.catch(() => {})));
  try {
    if (siap) {
      const hapusAudit = undanganId
        ? "delete from public.hrd_riwayat_akses where undangan_id=" + sql(undanganId) + "; " : "";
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
        + "delete from hrd.karyawan_riwayat where karyawan_id=" + sql(id) + " and pelaku=" + sql(aktor) + "::uuid; "
        + "delete from hrd.karyawan where id=" + sql(id) + "; "
        + "delete from hrd.jam_kerja_outlet where outlet_id=" + sql(kode) + "; "
        + "delete from hrd.outlet where id=" + sql(kode) + "; "
        + "delete from hrd.gaji_tarif_umum where revisi=" + tarifRevisi + "; "
        + "delete from public.profil where id=" + sql(aktor) + "::uuid; "
        + "delete from auth.users where id=" + sql(aktor) + "::uuid; "
        + "delete from public.undangan where alamat=" + alamatSql + "; " + hapusAudit + "commit;");
      pastikanBersih(jsonSekali("begin read only; " + periksaData + "; commit;"));
    }
  } finally {
    pulihkanCron();
  }
}
