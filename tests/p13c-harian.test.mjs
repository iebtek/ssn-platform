import assert from "node:assert/strict";
import { test } from "node:test";
import { susunProduksiHariIni } from "../apps/web/app/central-kitchen/log-produksi/ringkasan-harian.ts";

const rencana = (id, batch, batchVoid = 0, voidBaris = false) =>
  ({ id, produk: id, batch, batchVoid, void: voidBaris, pic: "", prioritas: "", tanggal: "2026-12-03" });
const log = (id, rencanaId, batch, status, bisaPacking = false, produk = rencanaId) =>
  ({ id, nomor: "LP-" + id, produk, rencanaId, batch, status, bisaPacking });

test("Segmen dihitung per Log dalam Rencana, mengabaikan Void dan Log di luar Rencana", () => {
  const hasil = susunProduksiHariIni(
    [rencana("ayam", 9, 2), rencana("saus", 2), rencana("batal", 9, 0, true)],
    [
      log("001", "ayam", 2, "Selesai"), log("002", "ayam", 3, "Dipacking", true),
      log("003", "ayam", 1, "Periksa", true), log("004", "ayam", 8, "Void"),
      log("005", undefined, 5, "Periksa", true, "adonan"),
    ],
    String,
  );
  assert.equal(hasil.total, 9);
  assert.equal(hasil.dicatat, 6);
  assert.equal(hasil.jumlahLuar, 1);
  assert.deepEqual(hasil.batch, { Selesai: 2, Dipacking: 3, Periksa: 1, "Belum dicatat": 3 });
  assert.deepEqual(hasil.baris.map((r) => r.status), ["Dipacking", "Periksa", "Belum dicatat"]);
  assert.equal(hasil.baris[0].aksi.jenis, "masak");
  assert.equal(hasil.baris[0].aksi.rencana.sisaBatch, 1);
  assert.equal(hasil.baris[1].target, null);
});

test("Pilih Log packing yang tepat, pertahankan Lihat untuk Sub Produk dan Selesai", () => {
  const hasil = susunProduksiHariIni([rencana("ayam", 2), rencana("sub", 1), rencana("selesai", 1)], [
    log("001", "ayam", 1, "Periksa"), log("002", "ayam", 1, "Dipacking", true),
    log("003", "sub", 1, "Periksa"), log("004", "selesai", 1, "Selesai"),
  ], String);
  assert.deepEqual(hasil.baris.map((r) => r.aksi), [
    { jenis: "packing", id: "002", nomor: "LP-002" },
    { jenis: "lihat", id: "003", nomor: "LP-003" },
    { jenis: "lihat", id: "004", nomor: "LP-004" },
  ]);
});
