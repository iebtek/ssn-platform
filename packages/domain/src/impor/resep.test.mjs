import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bacaResepImpor } from "./resep.ts";

const { test } = process.env.VITEST ? await import("vitest") : await import("node:test");
const contoh = JSON.parse(readFileSync(new URL("../../fixtures/impor/resep-contoh.json", import.meta.url), "utf8"));

function sel(data) {
  const hasil = [];
  for (const [kode, nilai] of Object.entries(data)) {
    const nomor = [...kode].reduce((n, huruf) => n * 26 + huruf.charCodeAt(0) - 64, 0);
    hasil[nomor - 1] = nilai;
  }
  return hasil;
}

function baca(overrides = {}) {
  const { baris, judul, ...masukan } = { ...contoh, ...overrides };
  return bacaResepImpor({ ...masukan, baris: [[], sel(judul), ...baris.map(sel)] });
}

const cari = (draf, nama) => draf.find((p) => p.nama === "CK-" + nama);

test("PRD 162, 164, 174 — penyaringan dan hasil Draf deterministik", () => {
  const hasil = baca();
  assert.deepEqual(hasil, baca());
  const { draf, laporan, ringkasan } = hasil;
  assert.equal(draf.length, 8);
  assert.equal(ringkasan.produkCK, 14);
  assert.equal(ringkasan.setelahOldRiset, 13);
  assert.equal(ringkasan.setelahUsang, 10);
  assert.deepEqual(laporan.dilewati.map((p) => p.kode), ["produk-usang", "produk-usang", "produk-usang",
    "dagang-prd-164", "dua-produk-satu-baris", "old-riset"]);
  assert.ok(laporan.produkTerbaca.includes("Bumbu Kuah Creamy Kerry"));
  assert.ok(draf.some((p) => p.nama === "Bumbu Kuah Creamy Kerry" && p.perluTinjau));
  assert.deepEqual(laporan.pertanyaan.map((p) => p.kode),
    ["dua-produk-satu-baris"]);
  assert.ok(draf.every((p) => p.nomor === 1 && p.status === "Draf" &&
    p.toleransiWastePersen === "5" && p.kemasanJual.length === 0));
  assert.deepEqual(laporan.perluKemasanJual,
    ["CK-Uji Roti", "CK-Dimsum Goreng Keju", "CK-Uji Lanjutan", "CK-Minyak Bawang", "Bumbu Kuah Creamy Kerry"]);
});

test("K2 — Bumbu Kuah Creamy Kerry ikut sebagai Draf dan produk tanpa awalan lain dilewati", () => {
  const nama = "Bumbu Kuah Creamy Kerry";
  const baris = { D: "Tepung Uji", E: 1, F: "g", M: 10, N: "g", J: 0 };
  const hasil = baca({
    baris: [
      { A: "Riset", C: nama, ...baris },
      { C: "CK-Produk Arsip Uji", ...baris },
      { A: "Aktif", C: "Produk Lain Uji", ...baris },
    ],
    produk: [{ nama, satuanDasar: "g" }, { nama: "Produk Lain Uji", satuanDasar: "g" }],
  });
  assert.deepEqual(hasil.draf.map((p) => [p.nama, p.status]), [[nama, "Draf"]]);
  assert.equal(hasil.draf[0].perluTinjau, true);
  assert.deepEqual(hasil.laporan.dilewati.map((p) => [p.produk, p.kode]),
    [["CK-Produk Arsip Uji", "old-riset"], ["Produk Lain Uji", "produk-tanpa-awalan-perlu-keputusan"]]);
});

test("K2 — Dimsum tetap menunjuk Adonan Wonton dan mencatat sub-resep yang harus disiapkan", () => {
  const { draf, laporan } = baca();
  const dimsum = cari(draf, "Dimsum Goreng Keju");
  assert.equal(dimsum.perluTinjau, true);
  assert.deepEqual(dimsum.baris.map((b) => [b.jenis, b.nama]), [["produk", "CK-Adonan Wonton"]]);
  assert.ok(laporan.masalah.some((m) => m.kode === "sub-resep-tanpa-daun-pre-perlu-dibuat" &&
    m.produk === dimsum.nama && m.sumber === "Adonan Wonton tanpa daun Pre"));
  assert.ok(!laporan.pertanyaan.some((m) => m.produk === dimsum.nama));
  assert.ok(!draf.some((p) => p.nama === "Adonan Wonton tanpa daun Pre"));
});

test("PRD 45, 162, 163 — normalisasi, bahan tanpa SKU, padanan, dan satuan dasar", () => {
  const { draf, laporan } = baca();
  const roti = cari(draf, "Uji Roti");
  assert.equal(roti.sku, "PRO-UJI");
  assert.equal(roti.hasilStandar, "30");
  assert.equal(roti.hasilRealAwal, "24");
  assert.equal(roti.biayaTambahanPersen, "7.5");
  assert.deepEqual(roti.baris, [
    { jenis: "bahan", nama: "Tepung Uji", sku: "SKU-UJI", takaran: "125", satuanDasar: "g", barisExcel: 3 },
    { jenis: "bahan", nama: "Air Uji", sku: null, takaran: "500", satuanDasar: "ml", barisExcel: 4 },
    { jenis: "produk", nama: "CK-Uji Adonan", sku: null, takaran: "100", satuanDasar: "g", barisExcel: 5 },
    { jenis: "bahan", nama: "Kertas Uji", sku: null, takaran: null, satuanDasar: "pcs", barisExcel: 7 },
  ]);
  assert.equal(cari(draf, "Uji Adonan").jenis, "Sub Produk");
  assert.equal(cari(draf, "Uji Adonan").biayaTambahanPersen, "5");
  assert.equal(cari(draf, "Uji Adonan").baris[1].takaran, "2");
  assert.equal(cari(draf, "Uji Lanjutan").baris[0].nama, "CK-Chili Oil Dimsum");
  assert.equal(cari(draf, "Uji Lanjutan").hasilRealAwal, "25");
  assert.equal(cari(draf, "Minyak Bawang").hasilRealAwal, "105");
  assert.equal(cari(draf, "Minyak Bawang").baris[0].jenis, "hasil_sampingan");
  assert.equal(laporan.hasilSampingan[0].kode, "usulan-hasil-sampingan-minyak-bawang");
  assert.equal(laporan.cocokBahan[0].kode, "huruf-atau-spasi");
  assert.equal(laporan.cocokBahan[1].kode, "padanan");
  assert.ok(laporan.cocokBahan.some((p) => p.kode === "tanpa-sku"));
  assert.equal(laporan.masalah[0].sumber, "Bahan Tak Dikenal Uji");
  assert.equal(laporan.peringatan[0].kode, "hasil-standar-melebihi-hasil-real-awal");
  assert.equal(cari(draf, "Dimsum Goreng Keju").baris[0].takaran, null);
});

test("PRD 48 — koreksi berlaku untuk M kosong, angka Excel menang bila M terisi", () => {
  const hasil = baca();
  const adonan = cari(hasil.draf, "Adonan Wonton");
  assert.equal(adonan.hasilStandar, "24000");
  assert.equal(adonan.hasilRealAwal, "24375");
  assert.deepEqual(hasil.laporan.koreksi.map((p) => p.kode), ["hasil-standar-adonan-wonton-prd-48"]);
  const beda = baca({ baris: [{ C: "CK-Adonan Wonton", D: "Tepung Uji", E: 1, F: "g", J: 0, M: 25000, N: "gram" }] });
  assert.equal(beda.draf[0].hasilStandar, "25000");
  assert.equal(beda.laporan.koreksi.length, 0);
  assert.equal(beda.laporan.peringatan[0].selisih, "1000");
});

test("PRD 6.1, 174 — rantai tiga tingkat sah, putaran dan tingkat keempat ditolak", () => {
  function baris(nama, sumber) {
    return { C: "CK-" + nama, D: sumber, E: 1, F: "g", M: 10, N: "g", J: 0 };
  }
  const hasil = baca({ baris: [
    baris("A Uji", "Liat Resep B Uji diatas"), baris("B Uji", "Liat Resep C Uji diatas"), baris("C Uji", "Liat Resep D Uji diatas"),
    baris("D Uji", "Tepung Uji"), baris("Putar Uji", "Liat Resep Putar Uji diatas"), baris("Hilang Uji", "Liat Resep Tidak Ada diatas"),
  ] });
  assert.deepEqual(hasil.laporan.ditolak.map((p) => p.kode), ["Resep maksimal 3 tingkat.", "Resep berputar. Periksa pilihan sumber."]);
  assert.ok(cari(hasil.draf, "B Uji"));
  assert.ok(cari(hasil.draf, "Hilang Uji").perluTinjau);
  assert.ok(hasil.laporan.masalah.some((p) => p.kode === "sub-resep-tidak-cocok"));
});

test("PRD 6.3 — angka tak valid, konversi balik, dan rujukan tepat via nama produk", () => {
  const hasil = baca({ baris: [
    { C: "CK-Uji Adonan", D: "Air Uji", E: "0.0001", F: "ml", J: "salah", N: "kg", M: "0.5" },
    { C: "CK-Uji Lanjutan", D: "CK-Uji Adonan", E: "20", F: "g", J: 0, N: "g", M: 1 },
    { C: "CK-Uji Rusak", D: "Tepung Uji", E: -1, F: "gram", J: "", N: "" },
  ], produk: [{ nama: "CK-Uji Adonan", satuanDasar: "kg" }] });
  assert.equal(cari(hasil.draf, "Uji Adonan").baris[0].takaran, null);
  assert.equal(cari(hasil.draf, "Uji Lanjutan").baris[0].takaran, "0.02");
  assert.equal(cari(hasil.draf, "Uji Rusak").hasilStandar, null);
  assert.ok(hasil.laporan.masalah.some((p) => p.kode === "biaya-tambahan-tidak-valid"));
  assert.throws(() => baca({ judul: {} }), /Judul kolom HPP Database tidak sesuai/);
});

test("PRD 162 — dua nama Excel yang mengarah ke satu master ditolak", () => {
  const isi = { D: "Tepung Uji", E: 1, F: "g", J: 0, M: 1, N: "g" };
  const hasil = baca({
    baris: [{ ...isi, C: "CK-Uji Adonan" }, { ...isi, C: "CK-Alias Uji" }],
    produk: [{ nama: "CK-Uji Adonan", satuanDasar: "g" }],
    padanan: [{ jenis: "produk", dari: "CK-Alias Uji", ke: "CK-Uji Adonan" }],
  });
  assert.equal(hasil.draf.length, 0);
  assert.deepEqual(hasil.laporan.ditolak.map((p) => p.kode), ["Nama produk ambigu.", "Nama produk ambigu."]);
});

test("PRD 165, 170, 174 — kemasan ulang menempel pada induk dan komposisi sama digabung", () => {
  const hasil = baca(contoh.kemasanUji);
  assert.deepEqual(hasil, baca(contoh.kemasanUji));
  const { draf, usulanAcuanPacking, laporan, ringkasan } = hasil;
  const saus = cari(draf, "Uji Saus");
  const cair = cari(draf, "Uji Cair");
  assert.deepEqual(draf.map((p) => [p.nama, p.jenis]), [["CK-Uji Saus", "Produk"], ["CK-Uji Cair", "Produk"]]);
  assert.deepEqual(laporan.perluKemasanJual, []);
  assert.equal(ringkasan.varianKemasanUlang, 5);
  assert.equal(ringkasan.varianTanpaInduk, 2);
  assert.equal(ringkasan.usulanKemasanJual, 3);
  assert.equal(ringkasan.usulanKemasanPerluTinjau, 1);
  assert.equal(ringkasan.usulanAcuanPacking, 2);
  assert.equal(ringkasan.usulanPackingPerluTinjau, 1);
  assert.equal(ringkasan.subResepTertaut, 0);
  assert.deepEqual(saus.kemasanJual.map(({ isi }) => isi), ["100", "200"]);
  const [botol, tidakJelas] = usulanAcuanPacking;
  assert.ok(saus.kemasanJual.every((varian) => varian.acuanPackingId === botol.id && !varian.perluTinjau));
  assert.equal(saus.perluTinjau, false);
  assert.deepEqual([botol.nama, botol.satuanKemasan, botol.namaAlternatif], ["Botol Uji Kecil", "botol", ["Botol Uji Besar"]]);
  assert.deepEqual(botol.komposisi.map(({ nama, takaran }) => [nama, takaran]), [["Botol Uji", "1"], ["Label Uji", "2"]]);
  assert.equal(tidakJelas.satuanKemasan, null);
  assert.equal(tidakJelas.komposisi[0].takaran, null);
  assert.equal(cair.kemasanJual[0].isi, null);
  assert.ok(cair.kemasanJual[0].perluTinjau);
  assert.ok(cair.perluTinjau);
  assert.deepEqual(laporan.masalah.map(({ kode }) => kode), [
    "isi-varian-perlu-tinjau", "jumlah-kemasan-per-resep-tidak-jelas", "induk-kemasan-tidak-ditemukan", "induk-kemasan-ambigu",
  ]);
});

test("PRD 165, 170 — laporan ketika bahan tak cocok atau takaran tidak bisa dibagi tepat", () => {
  const isi = { C: "CK-Uji Saus 100g", D: "CK-Uji Saus", E: 100, F: "g", M: 3, N: "pcs" };
  const sumber = contoh.kemasanUji;
  const hasil = baca({ ...sumber, baris: [
    sumber.baris[0], isi, { D: "Bahan Baru Uji", E: 2, F: "pcs" }, { D: "Botol Uji", E: 1, F: "pcs" },
  ] });
  assert.equal(hasil.draf.length, 1);
  assert.deepEqual(hasil.usulanAcuanPacking[0].komposisi.map((p) => p.takaran), [null, null]);
  assert.deepEqual(hasil.laporan.masalah.map(({ kode }) => kode), ["bahan-tidak-cocok", "takaran-packing-perlu-tinjau"]);
  assert.equal(hasil.ringkasan.tidakCocok, 1);
});
