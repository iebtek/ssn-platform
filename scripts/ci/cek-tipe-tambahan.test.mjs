import assert from "node:assert/strict";
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { cekFungsi, salinFungsi } from "./cek-tipe-tambahan.mjs";

test("cek tipe menolak kesalahan pada implementasi server dan tes Node", (t) => {
  const folder = mkdtempSync(join(tmpdir(), "ssn-p112-regresi-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  salinFungsi(folder);

  const awal = cekFungsi(folder);
  assert.equal(awal.status, 0, awal.stderr || awal.stdout);

  for (const nama of ["handler.ts", "handler.test.ts"]) {
    const target = join(folder, "periode-gaji", nama);
    const isi = readFileSync(target, "utf8");
    appendFileSync(target, '\nexport const nilaiUjiP112: number = "salah";\n');
    try {
      const rusak = cekFungsi(folder);
      assert.equal(rusak.status, 1, rusak.stderr || rusak.stdout);
      const galat = "periode-gaji/" + nama + "(";
      assert.ok(rusak.stdout.split("\n").some((baris) =>
        baris.includes(galat) && baris.includes("error TS2322")), rusak.stdout);
      t.diagnostic(nama + " mendeteksi TS2322");
    } finally {
      writeFileSync(target, isi);
    }
  }

  const pulih = cekFungsi(folder);
  assert.equal(pulih.status, 0, pulih.stderr || pulih.stdout);
});
