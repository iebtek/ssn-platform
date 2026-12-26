import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { setTimeout as tunggu } from "node:timers/promises";

const kontainer = process.argv[2];
if (!/^supabase_db_ssn-ck-jalur-(?:[1-6]|ci2?|1-p54-review)$/.test(kontainer ?? "")) {
  throw new Error("Pilih kontainer Supabase lokal untuk tes P54.");
}
const sql = (nilai) => "'" + String(nilai).replaceAll("'", "''") + "'";
const json = (nilai) => sql(JSON.stringify(nilai)) + "::jsonb";
const argumen = ["exec", "-i", kontainer, "psql", "-XAtq", "-v", "ON_ERROR_STOP=1", "-U", "postgres"];

function koneksi(nama) {
  const psql = spawn("docker", argumen, { stdio: ["pipe", "pipe", "pipe"] });
  const selesai = once(psql, "close");
  const baris = createInterface({ input: psql.stdout })[Symbol.asyncIterator]();
  let error = "";
  psql.stderr.on("data", (isi) => { error += isi; });
  psql.stdin.on("error", () => {});
  return {
    async jalan(query) {
      const tanda = randomUUID();
      psql.stdin.write(query + ";\n\\echo " + tanda + "\n");
      const hasil = [];
      for (;;) {
        const it = await baris.next();
        if (it.done) throw new Error(error || "Koneksi SQL uji berhenti: " + nama);
        if (it.value === tanda) return hasil.join("\n");
        hasil.push(it.value);
      }
    },
    async lepas() { psql.stdin.end(); await selesai; },
  };
}

const idCrew = randomUUID();
const idHr = randomUUID();
const kode = idCrew.slice(0, 8);
const crewFoto = "P54-foto-" + kode;
const crewBaru = "P54-baru-" + kode;
const idBaru = randomUUID();
const masukFoto = randomUUID();
const pulangFoto = randomUUID();
const pulangBaru = randomUUID();
const lama = "2004-08-01";
const hari = "(statement_timestamp() at time zone 'Asia/Jakarta')::date";
const awalan = (nama, id) => "begin; set local statement_timeout='8s'; set local application_name=" + sql(nama)
  + "; select set_config('request.jwt.claim.sub'," + sql(id) + ",true)";
const catat = (id, jenis, subjek) => "select hrd_catat_absen(" + json({
  id, jenis, subjek_id: subjek, alasan_lokasi: "Tes lokal", alasan_wakil: "Tes lokal", sebab_cepat: "Izin", alasan_cepat: "Tes lokal",
}) + ")";
async function tungguKunci(pengamat, nama) {
  for (let i = 0; i < 100; i++) {
    if (await pengamat.jalan("select exists(select from pg_stat_activity where application_name=" + sql(nama)
      + " and wait_event_type='Lock')") === "t") return;
    await tunggu(30);
  }
  throw new Error("Koneksi tidak menunggu kunci: " + nama);
}

const setup = koneksi("fixture");
const a = koneksi("satu");
const b = koneksi("dua");
try {
  await setup.jalan([
    "insert into public.undangan(alamat,peran) values (" + sql("p54-crew-" + kode) + "||chr(64)||'example.test','crew'),("
      + sql("p54-hrd-" + kode) + "||chr(64)||'example.test','hrd')",
    "insert into auth.users(id,email,raw_app_meta_data) select " + sql(idCrew) + "::uuid,alamat,'{\"provider\":\"google\"}'"
      + " from public.undangan where alamat=" + sql("p54-crew-" + kode) + "||chr(64)||'example.test'",
    "insert into auth.users(id,email,raw_app_meta_data) select " + sql(idHr) + "::uuid,alamat,'{\"provider\":\"google\"}'"
      + " from public.undangan where alamat=" + sql("p54-hrd-" + kode) + "||chr(64)||'example.test'",
    "insert into hrd.karyawan(id, akun_id, outlet_id, nama_lengkap, jabatan, tampil_di_web, wajib_absen, tanggal_tercatat) values "
      + "(" + sql(crewFoto) + ",null,'01','Crew Uji Foto','Staff',true,true,date '2004-01-01'),"
      + "(" + sql(crewBaru) + "," + sql(idCrew) + ",'01','Crew Uji Lanjut','Staff',true,true,date '2004-01-01')",
    "insert into storage.objects(bucket_id,name) values "
      + [idBaru, masukFoto, pulangFoto, pulangBaru].map((id) => "('hrd-absensi'," + sql(idCrew + "/" + id + ".jpg") + ")").join(","),
    "insert into hrd.absen_kejadian(id,jenis,pelaku_id,akun_pelaku,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,perlu_dicek,foto) values ("
      + [sql(masukFoto), "'masuk'", sql(crewBaru), sql(idCrew), sql(crewFoto), "'01'", hari, "(" + hari + ")::timestamp at time zone 'Asia/Jakarta'",
        "statement_timestamp()", "false", "'dalam_radius'", "false", sql(idCrew + "/" + masukFoto + ".jpg")].join(",") + ")",
  ].join(";\n"));
  const namaFoto = "p54-foto-" + kode;
  const namaAbsen = "p54-absen-" + kode;
  await a.jalan(awalan(namaFoto, idHr) + "; select hrd.p48_kunci_periode(" + hari + ")");
  const pengujianAbsen = b.jalan(awalan(namaAbsen, idCrew) + "; "
    + catat(pulangFoto, "pulang", crewFoto) + "; commit");
  pengujianAbsen.catch(() => {});
  await tungguKunci(setup, namaAbsen);
  assert.equal(await a.jalan("select pg_try_advisory_xact_lock(4602,hashtext(" + sql(crewFoto) + "))"), "t");
  await a.jalan("select hrd_p48_putus_foto(jsonb_build_array(jsonb_build_object('tanggal',tanggal,'sumber',sumber,"
    + "'subjek',subjek,'bukti',(select jsonb_agg(b->>'id' order by b->>'jenis') from jsonb_array_elements(f.bukti) b))), 'ok')"
    + " from hrd.p48_foto_data(" + hari + "," + hari + ",'crew'," + sql(crewFoto) + ") f; commit");
  await pengujianAbsen;
  assert.equal(await setup.jalan("select jenis from hrd.absen_kejadian where id=" + sql(pulangFoto)), "pulang");

  // P48 menahan Februari. M2 harus berhenti di sana sebelum mengambil Maret.
  const namaIzin = "p54-izin-" + kode;
  const feb = json([{ tanggal: "2003-02-01" }]);
  const febMar = json([{ tanggal: "2003-02-01" }, { tanggal: "2003-03-01" }]);
  const izin = json({ jenis: "izin", rincian: "tidak_masuk", sebab: "pribadi", tanggal: "2003-01-31", sampai: "2003-03-01", alasan: "Izin uji tiga bulan" });
  // Longgarkan batas kirim sementara agar tidak_masuk bisa menguji rentang historis tiga bulan yang diterima p48_kunci_bulan_aktif.
  const batasAsli = Number(await setup.jalan("select batas_sesudah from hrd.pengaturan_pengajuan where tunggal"));
  try {
    await setup.jalan("update hrd.pengaturan_pengajuan set batas_sesudah = greatest(batas_sesudah, (statement_timestamp() at time zone 'Asia/Jakarta')::date - date '2003-01-31') where tunggal");
    await a.jalan(awalan("p54-batch-" + kode, idHr) + "; select hrd.p48_kunci_bulan_aktif(" + feb + ")");
    const pengajuan = b.jalan(awalan(namaIzin, idCrew) + "; select jsonb_array_length(hrd_m2_ajukan(" + izin + ")); rollback");
    pengajuan.catch(() => {});
    await tungguKunci(setup, namaIzin);
    // Tanpa perbaikan, M2 sudah menahan Maret dan batch P48 tidak bisa melanjutkan.
    await a.jalan("set local lock_timeout='2s'; select hrd.p48_kunci_bulan_aktif(" + febMar + "); commit");
    assert.equal((await pengajuan).trim().split("\n").at(-1), "30");
    console.log("P54: batch P48 Februari–Maret selesai saat M2 menunggu, lalu M2 menulis 30 hari di tiga bulan.");
  } finally {
    await setup.jalan("update hrd.pengaturan_pengajuan set batas_sesudah = " + batasAsli + " where tunggal");
  }

  // Ambil tanda sebelum transaksi Crew mencatat masuk bulan baru.
  const tanda = () => "hrd_p54_sumber(" + sql(lama) + "," + sql(idHr) + ")->>'tanda'";
  const sebelum = await setup.jalan("select " + tanda());
  const snapshot = json({ bulan: lama, orang: [], tidakTampil: [crewBaru], temuan: {}, revisiSlip: {} });
  const tutup = (t) => "select hrd_p54_tutup(" + sql(lama) + "," + sql(idHr) + "," + t + "," + snapshot + ")";
  const namaTutup = "p54-tutup-" + kode;
  await a.jalan(awalan("p54-masuk-" + kode, idCrew) + "; " + catat(idBaru, "masuk", crewBaru));
  const penutupan = b.jalan(awalan(namaTutup, idHr) + "; " + tutup(sql(sebelum)) + "; commit");
  penutupan.catch(() => {});
  await tungguKunci(setup, namaTutup);
  await a.jalan("commit");
  await assert.rejects(penutupan, /Sumber periode berubah/);
  await setup.jalan(tutup(tanda()));
  assert.equal(await setup.jalan("select tampil_di_web from hrd.karyawan where id=" + sql(crewBaru)), "t");
  await a.jalan(awalan("p54-pulang-" + kode, idCrew) + "; " + catat(pulangBaru, "pulang", crewBaru) + "; commit");
  assert.equal(await setup.jalan("select jenis from hrd.absen_kejadian where id=" + sql(pulangBaru)), "pulang");
  console.log("P54: pemeriksaan foto dan P46 selesai tanpa deadlock. Masuk bulan baru menggagalkan snapshot usang dan Crew tetap bisa pulang.");
} finally {
  await Promise.all([a.lepas(), b.lepas()]);
  await setup.jalan("begin; set local storage.allow_delete_query=true; delete from hrd.p54_periode_tutup where bulan=" + sql(lama) + " and ditutup_oleh=" + sql(idHr)
    + "; delete from hrd.p48_putusan where subjek=" + sql(crewFoto)
    + "; delete from hrd.absen_kejadian where subjek_id in (" + sql(crewFoto) + "," + sql(crewBaru) + ")"
    + "; delete from storage.objects where bucket_id='hrd-absensi' and name like " + sql(idCrew + "/%")
    + "; delete from hrd.karyawan where id in (" + sql(crewFoto) + "," + sql(crewBaru) + ")"
    + "; delete from auth.users where id in (" + sql(idCrew) + "," + sql(idHr) + ")"
    + "; delete from public.undangan where alamat in (" + sql("p54-crew-" + kode) + "||chr(64)||'example.test',"
      + sql("p54-hrd-" + kode) + "||chr(64)||'example.test'); commit")
    .finally(() => setup.lepas());
}
