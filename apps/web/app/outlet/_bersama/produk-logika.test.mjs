import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatHargaTeks,
  formatModalRentang,
  formatRupiahProduk,
  formatWaktuWIB,
  hargaEfektif,
  hargaKeTeks,
  hargaKosong,
  kodeDijualOutlet,
  kodeOtomatis,
  marginKotorProduk,
  outletTerhalang,
  sekarangWIB,
  teksKeHarga,
  waktuWIBValid,
} from "./produk-logika.ts";

test("harga 6 saluran membedakan kosong (ikut Kasir) dan 0 (gratis)", () => {
  const harga = { ...hargaKosong(12000), grabfood: 0, gofood: 15000 };
  assert.equal(hargaEfektif(harga, "Kasir"), 12000);
  assert.equal(hargaEfektif(harga, "GrabFood"), 0);
  assert.equal(hargaEfektif(harga, "GoFood"), 15000);
  assert.equal(hargaEfektif(harga, "ShopeeFood"), 12000);
  assert.equal(teksKeHarga(""), null);
  assert.equal(teksKeHarga("0"), 0);
  assert.equal(hargaKeTeks(null), "");
  assert.equal(hargaKeTeks(0), "0");
  assert.equal(formatHargaTeks(null, false), "Ikut Kasir");
  assert.equal(formatHargaTeks(null, true), "Belum diisi");
  assert.equal(formatHargaTeks(0, false), "Rp0");
});

test("kode otomatis melewati kode yang sudah dipakai tanpa peduli huruf besar", () => {
  assert.equal(kodeOtomatis("PU", ["pu-001", "PU-002"]), "PU-003");
  assert.equal(kodeOtomatis("PP", []), "PP-001");
  assert.equal(kodeOtomatis("RS", ["rs-001", "rs-003"]), "RS-002");
});

test("cakupan outlet Semua otomatis mencakup outlet baru sedangkan Sebagian tidak", () => {
  const awal = [{ id: "01" }, { id: "02" }];
  const baru = [{ id: "01" }, { id: "02" }, { id: "06" }];
  assert.deepEqual(kodeDijualOutlet(true, [], baru), ["01", "02", "06"]);
  assert.deepEqual(kodeDijualOutlet(false, ["02"], baru), ["02"]);
  assert.deepEqual(outletTerhalang(true, [], false, ["01", "02"], awal), {
    kurang: [],
    outletBaru: true,
  });
  assert.deepEqual(outletTerhalang(false, ["01", "03"], false, ["01", "02"], [...awal, { id: "03" }]), {
    kurang: ["03"],
    outletBaru: false,
  });
  assert.equal(outletTerhalang(false, ["02"], true, [], baru), null);
});

test("validasi waktu WIB menolak waktu lampau dan memformat tanggal Indonesia", () => {
  const nowMs = Date.UTC(2026, 11, 26, 1, 0); // 2026-12-26 08:00 WIB
  assert.equal(sekarangWIB(nowMs), "2026-12-26T08:00");
  assert.equal(formatWaktuWIB("2027-01-01T08:00"), "1 Jan 2027, 08.00 WIB");
  assert.match(waktuWIBValid("2026-12-26T08:00", nowMs), /sudah lewat/i);
  assert.equal(waktuWIBValid("2026-12-26T08:05", nowMs), "");
});

test("rentang HPP dan margin kotor tidak menganggap belum ada harga sebagai Rp0", () => {
  assert.equal(formatModalRentang([null, 5000]), "Belum ada harga");
  assert.equal(formatModalRentang([4500, 6000]), "Rp4.500 – Rp6.000");
  assert.equal(formatModalRentang([5000, 5000]), "Rp5.000");
  assert.equal(formatRupiahProduk(-1000), "−Rp1.000");
  assert.deepEqual(marginKotorProduk(10000, [null]), { teks: "—", rugi: false });
  assert.equal(marginKotorProduk(10000, [12000]).rugi, true);
  assert.equal(marginKotorProduk(10000, [6000]).teks, "40%\nRp4.000");
});
