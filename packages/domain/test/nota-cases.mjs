import assert from "node:assert/strict";
import { test } from "node:test";
import { cocokkanNota } from "../src/nota.ts";

const faktur = [{ id: "k", nama: "Kencur", satuan: "kg", jumlah: 5, harga: 40000 }];
const kencur = { nama: "  KENCUR ", satuan: "kilogram", jumlah: 5, harga: 40000, subtotal: 200000 };
const nota = (...baris) => ({ baris, total: null, yakin: null });

test("P14b: cocok, abaikan barang PO lain dan baris yang tidak diterima", () => {
  const hasil = cocokkanNota([...faktur, { id: "l", nama: "Lengkuas", satuan: "kg", jumlah: 0, harga: 18000 }],
    nota(kencur, { ...kencur, nama: "Cabai" }));
  assert.equal(hasil.status, "siap_bayar");
  assert.equal(hasil.baris.length, 1);
  assert.equal(hasil.alasan, null);
});

test("P14b: harga, jumlah, dan baris tak terbaca", () => {
  assert.equal(cocokkanNota(faktur, nota({ ...kencur, harga: 45000 })).alasan, "Harga beda");
  assert.equal(cocokkanNota(faktur, nota({ ...kencur, jumlah: 3 })).alasan, "Jumlah beda");
  assert.equal(cocokkanNota(faktur, nota({ ...kencur, harga: null })).alasan, "Nota belum terbaca");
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
    tidakTerbaca: false, hargaBeda: true, jumlahBeda: false }]);
});
