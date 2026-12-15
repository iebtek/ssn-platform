// Membuktikan tes P92 membersihkan fixture dan memulihkan pg_cron saat gagal dini, tanpa penolakan tak tertangani.
// Memakai penjaga proyek yang sama dengan tests/p92-periode-gaji.mjs (hanya ssn-p92-test atau kontainer CI sementara).
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { setTimeout as tunggu } from "node:timers/promises";
import { koneksiDockerLokal, proyekUji } from "./p92-docker-lokal.mjs";

const kontainer = process.argv[2] ?? "";
const proyek = proyekUji(kontainer, process.env);
const { docker, env, idKontainer } = koneksiDockerLokal(kontainer, proyek);
const psql = (query) => execFileSync("docker", [...docker, "exec", "-i", idKontainer, "psql", "-XAtq", "-v", "ON_ERROR_STOP=1",
  "-U", "supabase_admin", "-d", "postgres"], { input: query, encoding: "utf8", env }).trim();

const cronAktif = () => psql("select coalesce(jsonb_agg(jobid order by jobid),'[]'::jsonb)::text from cron.job where active;");
const sisaFixture = () => Number(psql("select (select count(*) from hrd.karyawan where id like 'P92-%')"
  + "+(select count(*) from hrd.outlet where id like 'P92-%')"
  + "+(select count(*) from auth.users where email like 'uji-p92-%@example.test')"
  + "+(select count(*) from public.undangan where alamat like 'uji-p92-%@example.test')"
  + "+(select count(*) from public.hrd_riwayat_akses)+(select count(*) from hrd.gaji_tarif_umum);"));
const koneksiP92 = () => Number(psql("select count(*) from pg_stat_activity where application_name like 'p92-%';"));

const cronAwal = cronAktif();
assert.notEqual(cronAwal, "[]", "Uji ini perlu minimal satu job pg_cron aktif untuk membuktikan pemulihan.");
assert.equal(sisaFixture(), 0, "Database sudah memuat sisa fixture P92 sebelum uji.");

const hasil = spawnSync(process.execPath, [new URL("./p92-periode-gaji.mjs", import.meta.url).pathname, kontainer], {
  env: { ...process.env, P92_UJI_GAGAL: "revisi-putus" }, encoding: "utf8", timeout: 180000,
});
const keluaran = (hasil.stdout ?? "") + (hasil.stderr ?? "");
assert.ok(hasil.status !== 0 && hasil.status !== null, "Tes P92 yang digagalkan dini harus berakhir dengan kode galat.\n" + keluaran);
assert.match(keluaran, /tidak menunggu kunci periode/, "Galat yang tampil harus galat awal, bukan galat koneksi susulan.\n" + keluaran);
assert.doesNotMatch(keluaran, /unhandled|ERR_UNHANDLED_REJECTION/i, "Tidak boleh ada penolakan promise tak tertangani.\n" + keluaran);

assert.equal(cronAktif(), cronAwal, "Job pg_cron yang aktif harus dipulihkan sesudah gagal dini.");
assert.equal(sisaFixture(), 0, "Fixture P92 harus bersih sesudah gagal dini.");
for (let i = 0; koneksiP92() > 0; i++) {
  assert.ok(i < 40, "Koneksi uji P92 masih tersisa sesudah gagal dini.");
  await tunggu(250);
}
console.log("P92: gagal dini dibersihkan; job cron pulih, fixture bersih, koneksi uji tidak tersisa, tanpa penolakan tak tertangani.");
