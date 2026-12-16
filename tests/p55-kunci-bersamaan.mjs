import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { setTimeout as tunggu } from "node:timers/promises";
import { koneksiDockerLokal, proyekUji } from "./p92-docker-lokal.mjs";

const kontainer = process.argv[2] ?? "";
const proyek = /^supabase_db_ssn-ck-jalur-ci2?$/.test(kontainer)
  ? proyekUji(kontainer, process.env)
  : `ssn-ck-jalur-${process.env.SSN_JALUR}-p111`;
assert.match(proyek, /^ssn-ck-jalur-(?:[1-6]-p111|ci2?)$/, "Pilih jalur uji P111 atau CI aktif.");
assert.equal(kontainer, `supabase_db_${proyek}`, "Kontainer harus milik jalur uji P111 atau CI aktif.");
const { docker, env, idKontainer } = koneksiDockerLokal(kontainer, proyek);
const argumen = [...docker, "exec", "-i", idKontainer, "psql", "-XAtq", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres"];
const sql = (nilai) => "'" + String(nilai).replaceAll("'", "''") + "'";
const json = (nilai) => sql(JSON.stringify(nilai)) + "::jsonb";
const jalankan = (input) => execFileSync("docker", argumen, { input, encoding: "utf8", env }).trim();

function koneksi() {
  const proses = spawn("docker", argumen, { env, stdio: ["pipe", "pipe", "pipe"] });
  const selesai = once(proses, "close");
  const keluaran = createInterface({ input: proses.stdout })[Symbol.asyncIterator]();
  let galat = "";
  proses.stderr.on("data", (isi) => { galat += isi; });
  proses.stdin.on("error", () => {});
  return {
    async jalan(query) {
      const tanda = randomUUID();
      proses.stdin.write(query + ";\n\\echo " + tanda + "\n");
      const hasil = [];
      for (;;) {
        const baris = await keluaran.next();
        if (baris.done) {
          await selesai;
          throw new Error(galat || "Koneksi transaksi P55 berhenti.");
        }
        if (baris.value === tanda) return hasil.join("\n");
        hasil.push(baris.value);
      }
    },
    async lepas() { proses.stdin.end(); await selesai; },
  };
}

const aktor = randomUUID();
const kode = "P55-" + aktor.slice(0, 8);
const alamat = sql(kode.toLowerCase()) + "||chr(64)||'example.test'";
const pertama = kode + "-A";
const kedua = kode + "-B";
const kunci = "selisih_stok/" + kode;
const bulan = "date '2007-06-01'";
const baca = "select hrd_p55_baca(" + bulan + ")";
const salin = (tab) => "begin; set local application_name=" + sql(kode + "-" + tab)
  + "; set local statement_timeout='12s'; set local idle_in_transaction_session_timeout='15s'"
  + "; set local request.jwt.claim.sub=" + sql(aktor) + "; set local role authenticated";
const simpan = (nilai, total, manual, revisi) => "select hrd_p55_simpan(" + bulan + "," + json(nilai) + ","
  + json({ [kunci]: { jenis: "selisih_stok", outlet_id: kode, total, manual, revisi } }) + ")";

async function tungguKunci() {
  for (let i = 0; i < 80; i++) {
    const tertahan = jalankan(`select exists(
      select from pg_stat_activity b join pg_stat_activity a on a.pid=any(pg_blocking_pids(b.pid))
      where b.application_name=${sql(kode + "-B")} and a.application_name=${sql(kode + "-A")}
        and b.wait_event_type='Lock' and b.wait_event='advisory')`);
    if (tertahan === "t") return;
    await tunggu(30);
  }
  throw new Error("Tab B belum menunggu kunci transaksi bulan yang dipegang Tab A.");
}

function perubahan(id, simpanan, nominal, catatan) {
  return { [id]: { selisih_stok: nominal, catatan, revisi: simpanan.nilai[id].revisi } };
}

function riwayat(id) {
  return JSON.parse(jalankan(`select coalesce(jsonb_agg(to_jsonb(r) order by r.revisi),'[]')
    from hrd.p55_riwayat_penyesuaian r where bulan=${bulan} and karyawan_id=${sql(id)};`));
}

async function ujiTab(idB, akhir, pesan) {
  const auditAwalA = riwayat(pertama);
  const auditAwalKedua = riwayat(kedua);
  const a = koneksi();
  const b = koneksi();
  try {
    const awalB = JSON.parse(await b.jalan(salin("B") + "; " + baca));
    const awalA = JSON.parse(await a.jalan(salin("A") + "; " + baca));
    const awalRencana = awalA.pembagian[kunci];
    assert.deepEqual(awalA, awalB);
    assert.equal(auditAwalKedua.length, 1, "Riwayat karyawan kedua harus tepat satu sebelum konflik.");
    const berhasil = JSON.parse(await a.jalan(simpan(perubahan(pertama, awalA, akhir.nominal, akhir.catatan), akhir.total,
      { [pertama]: akhir.nominal }, awalRencana.revisi)));
    const upayaB = b.jalan(simpan(perubahan(idB, awalB, 9900, "Catatan tab B"), 9900,
      { ...awalB.pembagian[kunci].manual, [idB]: 9900 }, awalB.pembagian[kunci].revisi) + "; commit");
    upayaB.catch(() => {});
    await tungguKunci();
    await a.jalan("commit");
    await assert.rejects(upayaB, pesan);

    const terakhir = JSON.parse(jalankan(salin("periksa") + "; " + baca + "; rollback;"));
    assert.deepEqual(terakhir.nilai[pertama], berhasil.nilai[pertama]);
    assert.deepEqual(terakhir.pembagian[kunci], berhasil.pembagian[kunci]);
    assert.equal(terakhir.pembagian[kunci].revisi, awalRencana.revisi + 1);
    assert.equal(terakhir.pembagian[kunci].total, akhir.total);
    assert.deepEqual(terakhir.pembagian[kunci].manual, { [pertama]: akhir.nominal });
    const { revisi: revisiAwal, ...sebelum } = awalA.nilai[pertama];
    const sesudah = { ...sebelum, selisih_stok: akhir.nominal, catatan: akhir.catatan };
    const revisi = revisiAwal + 1;
    assert.deepEqual(terakhir.nilai[pertama], { ...sesudah, revisi });
    assert.deepEqual(terakhir.nilai[kedua], awalB.nilai[kedua]);

    const auditA = riwayat(pertama);
    assert.deepEqual(auditA.slice(0, -1), auditAwalA);
    const catatanAkhir = auditA.at(-1);
    assert.equal(catatanAkhir.revisi, revisi);
    assert.equal(catatanAkhir.pelaku, aktor);
    assert.deepEqual(catatanAkhir.sebelum, sebelum);
    assert.deepEqual(catatanAkhir.sesudah, sesudah);
    assert.deepEqual(riwayat(kedua), auditAwalKedua);
  } finally {
    await Promise.all([a.lepas(), b.lepas()]);
  }
}

// Pembersihan hanya dijalankan jika transaksi fixture berhasil membuat semua ID uji.
jalankan(`begin;
  insert into public.undangan(id,alamat,peran) values (${sql(aktor)},${alamat},'hrd');
  insert into auth.users(id,email,raw_app_meta_data) values (${sql(aktor)},${alamat},'{"provider":"google"}');
  insert into hrd.outlet(id,nama) values (${sql(kode)},${sql("Outlet Uji " + kode)});
  insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat)
  select x.id,${sql(kode)},'Crew Uji '||x.id,'Staff',true,false,${bulan}-30
  from (values (${sql(pertama)}),(${sql(kedua)})) x(id);
  commit;`);
try {
  jalankan(salin("awal") + "; " + simpan({
    [pertama]: { selisih_stok: 2001, revisi: 0 },
    [kedua]: { selisih_stok: 1000, revisi: 0 },
  }, 3001, {}, 0) + "; commit;");

  await ujiTab(pertama, { nominal: 2100, total: 3001, catatan: "Uji konflik nominal" }, /Penyesuaian sudah berubah/);
  console.log("P55: revisi nominal lama ditolak sesudah menunggu kunci bulan. Rencana dan nominal Tab A bertahan.");

  await ujiTab(kedua, { nominal: 2300, total: 6000, catatan: "Uji konflik pembagian" }, /Pembagian sudah berubah/);
  console.log("P55: revisi rencana lama ditolak sesudah menunggu kunci bulan. Nominal dan audit Tab B ikut batal.");
} finally {
  jalankan(`begin;
    delete from hrd.p55_riwayat_penyesuaian where bulan=${bulan} and karyawan_id in (${sql(pertama)},${sql(kedua)});
    delete from hrd.p54_penyesuaian where bulan=${bulan} and karyawan_id in (${sql(pertama)},${sql(kedua)});
    delete from hrd.p55_pembagian where bulan=${bulan} and outlet_id=${sql(kode)};
    delete from hrd.karyawan where id in (${sql(pertama)},${sql(kedua)});
    delete from hrd.outlet where id=${sql(kode)};
    delete from public.profil where id=${sql(aktor)} and undangan_id=${sql(aktor)};
    delete from auth.users where id=${sql(aktor)};
    delete from public.undangan where id=${sql(aktor)} and alamat=${alamat};
    delete from public.hrd_riwayat_akses where undangan_id=${sql(aktor)};
    commit;`);
}
