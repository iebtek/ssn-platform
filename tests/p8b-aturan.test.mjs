import assert from "node:assert/strict";
import test from "node:test";
import { hitungPacking, hitungWaste, modalAktual, sisaBelumDikemas, susut } from "../apps/web/app/central-kitchen/log-produksi/aturan.ts";

test("dua batch Minyak Bawang menghasilkan waste 600 g atau 6,7%", () => {
  const angka = hitungWaste(4500, 2, 8700, 2 * 150, 5);
  assert.equal(angka.kurang, 300);
  assert.equal(angka.total, 600);
  assert.equal(Math.round(angka.persen * 10) / 10, 6.7);
  assert.equal(angka.diAtas, true);
  assert.equal(hitungWaste(4500, 2, 9500, 150, 5).total, 150);
});

test("sisa belum dikemas memperhitungkan packing, gagal QC, dan jumlah yang dibuang", () => {
  const pack = hitungPacking([{ isi: 150, jumlah: 20, gagal: 2 },
    { isi: 250, jumlah: 10, gagal: 0 }, { isi: 250, jumlah: 8, gagal: 0 }], 0);
  assert.deepEqual(pack, { terpakai: 7500, gagal: 300 });
  assert.equal(sisaBelumDikemas(8700, [pack.terpakai, 1250]), -50);
  assert.equal(sisaBelumDikemas(8700, [pack.terpakai, 1000]), 200);
  assert.deepEqual(hitungPacking([], 80), { terpakai: 80, gagal: 80 });
});

test("susut dan modal aktual Minyak Bawang", () => {
  assert.equal(susut(6000, 5100), 15);
  assert.equal(susut(1200, 1080), 10);
  assert.equal(susut(0, 0), undefined);
  assert.equal(Math.round(modalAktual(360000, 10, 8700, 100)), 4552);
  assert.equal(modalAktual(360000, 10, 0, 100), undefined);
});
