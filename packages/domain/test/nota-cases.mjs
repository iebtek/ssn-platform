import assert from "node:assert/strict";
import { test } from "node:test";
import { cocokkanNota, perluAlasanHarga, progresBacaNota } from "../src/nota.ts";

const faktur = [{ id: "k", nama: "Kencur", satuan: "kg", jumlah: 5, harga: 40000 }];
const kencur = { nama: "  KENCUR ", satuan: "kilogram", jumlah: 5, harga: 40000, subtotal: 200000 };
const nota = (...baris) => ({ baris, total: null, yakin: null });

test("P14z2: pisahkan barang nota di luar Faktur dari baris PO", () => {
  const hasil = cocokkanNota([...faktur, { id: "l", nama: "Lengkuas", satuan: "kg", jumlah: 0, harga: 18000 }],
    nota(kencur, { ...kencur, nama: "Cabai" }));
  assert.equal(hasil.status, "perlu_cek");
  assert.equal(hasil.baris.length, 1);
  assert.equal(hasil.alasan, "Barang di luar PO");
  assert.deepEqual(hasil.luarFaktur.map((b) => [b.indeks, b.nama]), [[1, "Cabai"]]);
});

test("P14b: harga, jumlah, dan baris tak terbaca", () => {
  assert.equal(cocokkanNota(faktur, nota({ ...kencur, harga: 45000 })).alasan, "Harga beda");
  assert.equal(cocokkanNota(faktur, nota({ ...kencur, jumlah: 3 })).alasan, "Jumlah beda");
  assert.equal(cocokkanNota(faktur, nota({ ...kencur, harga: null })).alasan, "Angka nota belum lengkap");
  assert.equal(cocokkanNota(faktur, null).status, "perlu_cek");
});

test("P14b: takaran beberapa lembar dijumlah dan harga dibobot", () => {
  const hasil = cocokkanNota(faktur, nota({ ...kencur, jumlah: 2, harga: 42000 }, { ...kencur, jumlah: 3, harga: 47000 }));
  assert.equal(hasil.status, "perlu_cek");
  const hargaSalingMenutup = cocokkanNota(faktur, nota(
    { ...kencur, jumlah: 2, harga: 37000 }, { ...kencur, jumlah: 3, harga: 42000 },
  ));
  assert.equal(hargaSalingMenutup.baris[0].hargaNota, 40000);
  assert.equal(hargaSalingMenutup.alasan, "Harga beda");
  assert.deepEqual(hasil.baris, [{ id: "k", jumlahNota: 5, hargaNota: 45000,
    satuanNota: "kilogram", satuanBeda: false, jumlahBarisNota: 2, tidakAdaDiNota: false,
    tidakTerbaca: false, hargaBeda: true, jumlahBeda: false }]);
});

test("P14y: angka kurang yakin tetap tampil dan angka cocok tetap perlu cek", () => {
  const hasil = cocokkanNota(faktur, { ...nota(kencur), yakin: 0.3 });
  assert.equal(hasil.status, "perlu_cek");
  assert.equal(hasil.alasan, "AI kurang yakin, cek manual");
  assert.equal(hasil.baris[0].jumlahNota, 5);
  assert.equal(hasil.baris[0].hargaNota, 40000);

  const hanyaJumlah = cocokkanNota(faktur, { ...nota({ ...kencur, harga: null }), yakin: 0.3 }).baris[0];
  assert.equal(hanyaJumlah.jumlahNota, 5);
  assert.equal(hanyaJumlah.hargaNota, null);
  assert.equal(hanyaJumlah.tidakTerbaca, true);
  const hanyaHarga = cocokkanNota(faktur, { ...nota({ ...kencur, jumlah: null }), yakin: 0.3 }).baris[0];
  assert.equal(hanyaHarga.jumlahNota, null);
  assert.equal(hanyaHarga.hargaNota, 40000);
  const tidakCocok = cocokkanNota(faktur, { ...nota({ ...kencur, nama: "lain" }), yakin: 0.3 }).baris[0];
  assert.equal(tidakCocok.tidakTerbaca, false);
  assert.equal(tidakCocok.tidakAdaDiNota, true);
});

test("P14z2: satuan nota berbeda ditandai tanpa membandingkan angka yang belum dikonversi", () => {
  const hasil = cocokkanNota(faktur, nota({ ...kencur, satuan: "ikat", jumlah: 3, harga: 7000 }));
  assert.equal(hasil.alasan, "Satuan nota beda");
  assert.equal(hasil.baris[0].satuanNota, "ikat");
  assert.equal(hasil.baris[0].satuanBeda, true);
  assert.equal(hasil.baris[0].hargaBeda, false);
  assert.equal(hasil.baris[0].jumlahBeda, false);
  assert.equal(perluAlasanHarga(40000, 40000, null, hasil.baris[0]), true);
  const jumlahBeda = cocokkanNota(faktur, nota({ ...kencur, jumlah: 6 })).baris[0];
  assert.equal(perluAlasanHarga(40000, 40000, jumlahBeda.hargaNota, jumlahBeda), true);
});

test("P14z2: progres memakai jumlah foto dan ambang lebih dari dua kali perkiraan", () => {
  assert.deepEqual(progresBacaNota(2, 11), { perkiraan: 20, sisa: 9, persen: 55, langkah: 1, lama: false });
  assert.equal(progresBacaNota(3, 24, 4).lama, false);
  assert.equal(progresBacaNota(3, 25, 4).lama, true);
  assert.equal(progresBacaNota(0, 0, 0).perkiraan, 10);
});

test("P14z2: ID baris menyambungkan nama yang berbeda, unit cetak tetap, ID lain tidak dicocokkan", () => {
  const telur = [{ id: "telur", nama: "CK-Telur Ayam", satuan: "pcs", jumlah: 30, harga: 1000 }];
  const b = { nama: "Telur Ayam", satuan: "kg", jumlah: 10, harga: 25200, subtotal: 252000 };
  const cocok = cocokkanNota(telur, nota({ ...b, faktur_baris_id: "telur" }));
  assert.equal(cocok.baris[0].satuanBeda, true);
  assert.equal(cocok.baris[0].satuanNota, "kg");
  assert.equal(cocok.baris[0].hargaNota, 25200);
  assert.equal(cocok.luarFaktur.length, 0);
  const asing = cocokkanNota(telur, nota({ ...b, nama: telur[0].nama, faktur_baris_id: "asing" }));
  assert.equal(asing.baris[0].tidakAdaDiNota, true);
  assert.equal(asing.luarFaktur.length, 1);
});

test("P14z: bawaan, selisih rupiah dan alasan memakai harga pembanding", async () => {
  const { hargaDasar, hargaDipakai, selisihHargaRupiah, perluAlasanHarga } = await import("../src/nota.ts");
  assert.equal(hargaDasar(46000, 40000), 40000);
  assert.equal(hargaDipakai(40000, 40000, 45000, false), 45000);
  assert.equal(hargaDipakai(46000, 40000, null, false), 40000);
  assert.equal(hargaDipakai(46000, null, null, false), 46000);
  assert.equal(hargaDipakai(46000, 40000, 45000, true), 46000);
  assert.equal(selisihHargaRupiah(45000, 40000, 5), 25000);
  assert.equal(selisihHargaRupiah(15500, 16000, 10), -5000);
  assert.equal(selisihHargaRupiah(null, 16000, 10), null);
  assert.equal(perluAlasanHarga(45000, 40000, 45000), false);
  assert.equal(perluAlasanHarga(46000, 40000, 45000), true);
  assert.equal(perluAlasanHarga(40000, 40000, null), false);
  assert.equal(perluAlasanHarga(41000, 40000, null), true);
});
