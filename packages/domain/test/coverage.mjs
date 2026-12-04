import assert from "node:assert/strict";
import { globSync } from "node:fs";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { normalisasiAlamat } from "../src/peran.ts";
import { ujiAcuan } from "../src/produksi/acuan-fixtures.mjs";
import { registerLogFixtures } from "../src/produksi/log-cases.mjs";
import { kasusP9a3 } from "../src/penjualan-kasus.mjs";
import { registerFixtures } from "./fixture-cases.mjs";
import "../fixtures/impor/cek.mjs";
import "../src/impor/resep.test.mjs";
import "./nota-cases.mjs";


// Ikut hitung sumber yang belum diimpor oleh satu pun tes.
for (const sumber of globSync("src/**/*.ts", { exclude: ["**/*.test.ts", "**/*.d.ts"] }))
  await import(pathToFileURL(sumber).href);

registerFixtures(test, test.skip);
ujiAcuan(test);
registerLogFixtures(test);
kasusP9a3(test, assert.deepEqual);

test("normalisasi alamat undangan mempertahankan alias dan domain", () => {
  const domain = "kantor.example.test";
  assert.equal(normalisasiAlamat(["  Divisi+CK", domain.toUpperCase() + "  "].join("@")),
    ["divisi+ck", domain].join("@"));
});
