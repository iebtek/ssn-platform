import assert from "node:assert/strict";
import { test } from "node:test";
import {
  bahanKurangOutlet,
  ekstraTampilDiKasir,
  formatHargaTeks,
  formatModalRentang,
  formatRupiahProduk,
  formatWaktuWIB,
  hargaEfektif,
  hargaKeTeks,
  hargaKosong,
  hitungModalPaketOutlet,
  hitungModalResepOutlet,
  kodeDijualOutlet,
  kodeOtomatis,
  marginKotorProduk,
  modalResepLintasOutlet,
  outletHargaDiBawahModal,
  outletTerhalang,
  pesanPaketTerhalang,
  pernahTerbit,
  sekarangWIB,
  takaranLengkap,
  teksKeHarga,
  waktuWIBValid,
} from "./produk-logika.ts";

test("Ekstra baru tampil setelah terbit, dipasang, dan mempunyai outlet bersama produk yang tampil", () => {
  const outlets = [{ id: "01" }, { id: "02" }];
  const ekstra = { id: "ek-1", status: "aktif", berlaku: { jual_semua: true, outlet_ids: [] } };
  const berlaku = { jual_semua: false, outlet_ids: ["01"], ekstra_ids: ["ek-1"] };
  const utama = { tampil: true, berlaku };
  assert.equal(ekstraTampilDiKasir(ekstra, [], outlets), false);
  assert.equal(ekstraTampilDiKasir(ekstra, [{ ...utama, tampil: false }], outlets), false);
  assert.equal(ekstraTampilDiKasir({ ...ekstra, status: "nonaktif" }, [utama], outlets), false);
  assert.equal(ekstraTampilDiKasir(ekstra, [{ ...utama, berlaku: { ...berlaku, ekstra_ids: [] } }], outlets), false);
  assert.equal(ekstraTampilDiKasir(ekstra, [utama], outlets), true);
  assert.equal(ekstraTampilDiKasir(ekstra, [utama], outlets, "01"), true);
  assert.equal(ekstraTampilDiKasir(ekstra, [utama], outlets, "02"), false);
  assert.equal(ekstraTampilDiKasir({ ...ekstra, berlaku: { jual_semua: false, outlet_ids: ["02"] } }, [utama], outlets), false);
});

test("popup jadwal membedakan riwayat terbit dari draf dan jadwal yang belum pernah berlaku", () => {
  assert.equal(pernahTerbit(false, [{ aksi: "simpan" }, { aksi: "jadwal" }]), false);
  assert.equal(pernahTerbit(false, [{ aksi: "sekarang" }, { aksi: "mati" }]), true);
  assert.equal(pernahTerbit(false, [{ aksi: "jadwal_jalan" }]), true);
  assert.equal(pernahTerbit(true, []), true);
});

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
  assert.equal(hargaEfektif(harga, "GrabFood", false), 12000);
  assert.deepEqual(outletHargaDiBawahModal(harga, [{ kode: "01", modal: 12500 }], false), ["01"]);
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

test("perhitungan harga modal resep, master resep, paket, dan nilai kosong per outlet", () => {
  const bahan = [
    {
      id: "b1",
      satuan: [
        { id: "s-g", konversi_ke_dasar: 1 },
        { id: "s-kg", konversi_ke_dasar: 1000 },
      ],
      harga_modal: { "01": 100, "02": 150, "03": null },
    },
  ];
  const mr = [
    {
      id: "m1",
      berlaku: { hasil_jumlah: 2, resep: { master: [], bahan: [{ bahan_id: "b1", bahan_satuan_id: "s-g", jumlah: 10 }] } },
    },
  ];
  const resep = { master: [{ id: "m1", jumlah: 1 }], bahan: [{ bahan_id: "b1", bahan_satuan_id: "s-kg", jumlah: 0.01 }] };
  assert.equal(hitungModalResepOutlet(resep, "01", bahan, mr), 1500);
  assert.equal(hitungModalResepOutlet(resep, "02", bahan, mr), 2250);
  assert.equal(hitungModalResepOutlet(resep, "03", bahan, mr), null);
  assert.equal(formatModalRentang(modalResepLintasOutlet(resep, ["01", "02"], bahan, mr)), "Rp1.500 – Rp2.250");
  assert.equal(formatModalRentang(modalResepLintasOutlet(resep, ["01", "03"], bahan, mr)), "Belum ada harga");
  assert.equal(hitungModalPaketOutlet([{ produk_utama_id: "u1", jumlah: 2 }], "01", [{ id: "u1", berlaku: { resep } }], bahan, mr), 3000);
});

test("takaran, bahan kurang per outlet, peringatan 6 saluran, dan pesan paket Semua Outlet", () => {
  assert.equal(takaranLengkap({ master: [{ id: "m1", jumlah: 1 }], bahan: [{ bahan_id: "b1", bahan_satuan_id: null, jumlah: 0.5 }] }), true);
  assert.equal(takaranLengkap({ master: [], bahan: [{ bahan_id: "b1", bahan_satuan_id: null, jumlah: 0 }] }), false);
  assert.deepEqual(
    bahanKurangOutlet(
      [{ master: [{ id: "m1", jumlah: 1 }], bahan: [{ bahan_id: "b2", bahan_satuan_id: null, jumlah: 1 }] }],
      "02",
      [
        { id: "b1", nama: "Kerupuk", outlet_ids: ["01"] },
        { id: "b2", nama: "Cabe", outlet_ids: ["01", "02"] },
      ],
      [{ id: "m1", berlaku: { resep: { master: [], bahan: [{ bahan_id: "b1", bahan_satuan_id: null, jumlah: 1 }] } } }],
    ),
    ["Kerupuk"],
  );
  assert.deepEqual(
    outletHargaDiBawahModal({ ...hargaKosong(15000), gofood: 9000 }, [
      { kode: "01", modal: 10000 },
      { kode: "02", modal: 8000 },
    ]),
    ["01"],
  );
  const pesan = pesanPaketTerhalang([{ nama: "Paket Hemat", kurang: [], outletBaru: true }]);
  assert.match(pesan, /Semua Outlet termasuk outlet baru/);
  assert.match(pesan, /Sebagian/);
});
