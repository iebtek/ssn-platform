import assert from "node:assert/strict";
import { test } from "node:test";
import { cocokkanNota, hargaSatuanFaktur, kondisiPerbandinganNota, penerimaanSatuan, perluAlasanHarga, progresBacaNota, selisihHargaRupiah, ubahSatuanNota } from "../src/nota.ts";

test("P14c-6: cocokkan total keputusan dan cek kelengkapan barang secara terpisah", () => {
  const lengkap = { tidakAda: 0, tidakTerbaca: 0, luar: 0, satuanBeda: false };
  assert.deepEqual(kondisiPerbandinganNota(225000, 200000, lengkap),
    { bedaTotal: 25000, sesuaiNota: false, wajibAlasan: true });
  assert.deepEqual(kondisiPerbandinganNota(225000, 225000, lengkap),
    { bedaTotal: 0, sesuaiNota: true, wajibAlasan: false });
  for (const kendala of [{ tidakAda: 1 }, { tidakTerbaca: 1 }, { luar: 1 }, { satuanBeda: true }]) {
    assert.deepEqual(kondisiPerbandinganNota(225000, 225000, { ...lengkap, ...kendala }),
      { bedaTotal: 0, sesuaiNota: false, wajibAlasan: true });
  }
  assert.deepEqual(kondisiPerbandinganNota(null, 225000, { ...lengkap, tidakTerbaca: 1 }),
    { bedaTotal: null, sesuaiNota: false, wajibAlasan: true });
});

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

test("P14z3: isi aktual mengubah stok dan harga per satuan Faktur", () => {
  assert.deepEqual(penerimaanSatuan(10, 16, null), { jumlahDasar: 160, faktor: 16 });
  assert.deepEqual(penerimaanSatuan(10, 16, 158), { jumlahDasar: 158, faktor: 15.8 });
  assert.equal(penerimaanSatuan(3, 1000, 2999).jumlahDasar, 2999);
  assert.equal(hargaSatuanFaktur(1000, 1, 15.8), 15800);
  assert.equal(selisihHargaRupiah(25200, 15800, 10), 94000);
});

test("P14z3: nota satuan terdaftar dinormalisasi ke satuan Faktur", () => {
  const f = [{ id: "s", nama: "Serai", satuan: "kg", jumlah: 2, harga: 15000, konversi: 1000,
    satuanTerdaftar: { g: 1, kg: 1000, ikat: 500 } }];
  const baris = { nama: "Serai", satuan: "ikat", jumlah: 4, harga: 7000, subtotal: 28000 };
  const cocok = cocokkanNota(f, nota(baris));
  assert.equal(cocok.baris[0].satuanBeda, false);
  assert.equal(cocok.baris[0].jumlahBeda, false);
  assert.equal(cocok.baris[0].hargaBeda, true);
  assert.equal(cocok.baris[0].hargaSatuanFaktur, 14000);
  assert.equal(cocok.baris[0].hargaNota, 7000);
  assert.deepEqual(ubahSatuanNota(4, 7000, 0.5, 1), { jumlahSatuanFaktur: 2, hargaSatuanFaktur: 14000 });
  assert.equal(Math.round(cocok.baris[0].hargaSatuanFaktur * f[0].jumlah), 28000);
});

test("P14z3: dua baris nota dengan satuan terdaftar digabung menjadi satu", () => {
  const f = [{ id: "t", nama: "Telur", satuan: "kg", jumlah: 10, harga: 16000, konversi: 16,
    satuanTerdaftar: { butir: 1, kg: 16 } }];
  const hasil = cocokkanNota(f, nota(
    { nama: "Telur", satuan: "kg", jumlah: 5, harga: 16000, subtotal: 80000 },
    { nama: "Telur", satuan: "butir", jumlah: 80, harga: 1000, subtotal: 80000 },
  ));
  assert.equal(hasil.status, "siap_bayar");
  assert.equal(hasil.baris[0].jumlahNota, 10);
  assert.equal(hasil.baris[0].hargaNota, 16000);
  assert.equal(hasil.baris[0].jumlahBarisNota, 2);
});
