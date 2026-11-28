import assert from "node:assert/strict";
import test from "node:test";
import { baseline, waste } from "../apps/web/app/central-kitchen/log-produksi/aturan.ts";

const hasil = (...angka) => angka.map((nilai) => ({ hasil: nilai * 2, batch: 2, lolos: true, sesuai: true }));

test("0 dan 2 batch menggunakan rantai cadangan tanpa membagi nol", () => {
  assert.deepEqual(baseline([], 25875, 25000), { nilai: 25875, sumber: "Real awal" });
  assert.deepEqual(baseline(hasil(8, 12), undefined, 10), { nilai: 10, sumber: "Standar" });
  assert.equal(baseline([], 0, 0), undefined);
  assert.deepEqual(waste(0, 1), { selisihStandar: undefined, waste: undefined, persen: undefined });
});

test("3 atau 5+ batch yang memenuhi syarat memakai median hasil per batch", () => {
  const ditolak = { hasil: 1000, batch: 1, lolos: false, sesuai: true };
  assert.deepEqual(baseline([ditolak, ...hasil(12, 7, 9)], 3, 2), { nilai: 9, sumber: "Tren" });
  assert.deepEqual(baseline(hasil(8, 5, 10, 9, 7, 1000), 3, 2), { nilai: 8, sumber: "Tren" });
});

test("tanda Selisih Standar dan Waste memakai pembanding berbeda", () => {
  const angka = waste(25875, 1, 26000, 25000);
  assert.equal(angka.selisihStandar, 875);
  assert.equal(angka.waste, 125);
  assert.equal(waste(27000, 1, 26000, 25000).waste, -1000);
  assert.equal(waste(51100, 2, 26000, 25000).selisihStandar, 1100);
});
