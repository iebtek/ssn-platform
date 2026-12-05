import { test } from "node:test";
import { deepEqual, equal, match, doesNotMatch } from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { siapkanImpor } from "./impor-karyawan.mjs";

const { utils, writeFile } = createRequire(new URL("../../apps/web/package.json", import.meta.url))("xlsx");

test("XLSX tiruan: pertahankan nol awal, abaikan KK dan cetak jumlah saja", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "p15e-impor-uji-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const masukan = join(dir, "contoh.xlsx");
  const keluaran = join(dir, "contoh.impor-karyawan.sql");
  const buku = utils.book_new();
  const kepala = ["ID", "Nama", "Tampil di Web", "Outlet saat ini", "Jabatan", "Email", "NIK", "No. HP",
    "No. rekening", "No. KK", "Alamat", "Ukuran seragam"];
  const baris = ["UJI-1", "Contoh, 'Teratai'", "Ya", "CK", "Staff", "", "0000000000000001", "0700000000",
    "00012", "ABAIAKAN-KK", "Alamat uji", "ARSIP"];
  const lembar = utils.aoa_to_sheet([[], [], [], kepala, baris, ["UJI-2", ...baris.slice(1)]]);
  utils.book_append_sheet(buku, lembar, "Master_Karyawan");
  writeFile(buku, masukan);

  const stdout = execFileSync(process.execPath, ["scripts/hrd/impor-karyawan.mjs", masukan, keluaran], { encoding: "utf8" });
  const { sql, ringkasan } = siapkanImpor(masukan);
  deepEqual(JSON.parse(stdout), ringkasan);
  deepEqual(ringkasan.perOutlet, { "00": 2 });
  equal(ringkasan.nikGanda, 2);
  equal(ringkasan.tidakLolos.telepon, 2);
  equal(ringkasan.tidakLolos.ukuran_seragam, 2);
  doesNotMatch(stdout, /Teratai|ABAIAKAN|UJI-1|0000000000000001|0700000000|00012/);
  match(sql, /^begin;\n[\s\S]*,false\);\ncommit;\n$/);
  match(siapkanImpor(masukan, true).sql, /,true\);/);
  const muatan = /decode\('([A-Za-z0-9+/=]+)'/.exec(sql)[1];
  const [pertama] = JSON.parse(Buffer.from(muatan, "base64").toString("utf8"));
  equal(pertama.nik, "0000000000000001");
  equal(pertama.telepon, "0700000000");
  equal(pertama.nomor_rekening, "00012");
  equal(pertama.nama_lengkap, "Contoh, 'Teratai'");
  equal(Object.hasOwn(pertama, "kk"), false);
});
