import { nilaiResep, type Bahan, type Produk, type Versi } from "./resep";

export const bahanContoh: Bahan[] = [
  { id: "kencur", nama: "[Contoh] Kencur", satuan: "g", harga: 40 },
  { id: "bawang-putih", nama: "[Contoh] Bawang Putih", satuan: "g", harga: 35 },
  { id: "garam", nama: "[Contoh] Garam", satuan: "g", harga: 10 },
  { id: "minyak", nama: "[Contoh] Minyak Goreng", satuan: "ml", harga: 18 },
  { id: "tapioka", nama: "[Contoh] Tepung Tapioka", satuan: "g", harga: 12 },
  { id: "ayam", nama: "[Contoh] Daging Ayam", satuan: "g", harga: 42 },
  { id: "kulit", nama: "[Contoh] Kulit Pangsit", satuan: "lembar", harga: 130 },
  { id: "plastik", nama: "[Contoh] Plastik Vakum 250 g", satuan: "pcs", kemasan: true },
];

const aktif = (hasil: number, addCost: number, baris: Versi["baris"]): Versi => ({
  nomor: 1, status: "Aktif", hasil, addCost, baris, dari: "2026-11-20", alasan: "Acuan awal",
});
export const produkContoh: Produk[] = [
  { id: "bumbu-kencur", nama: "[Contoh] Bumbu Kencur", jenis: "Produksi", standar: 25000, satuan: "g", realAwal: 25875,
    ukuranPorsi: 10, isiKemasan: 25, versi: [aktif(25000, 5, [
      { id: "kencur", takaran: 8000, ditimbang: true, sebelum: 10000, sesudah: 8600, tanggalUkur: "2026-11-16" },
      { id: "bawang-putih", takaran: 4000 }, { id: "garam", takaran: 500 }, { id: "minyak", takaran: 12000 },
    ])] },
  { id: "adonan-wonton", nama: "[Contoh] Adonan Wonton", jenis: "Produksi", standar: 24000, satuan: "g", simpanStok: true,
    versi: [aktif(24000, 5, [{ id: "ayam", takaran: 20000 }, { id: "tapioka", takaran: 4000 }])] },
  { id: "wonton", nama: "[Contoh] Wonton", jenis: "Produksi", standar: 400, satuan: "pcs", ukuranPorsi: 1, isiKemasan: 10,
    hargaOutlet: 1500, versi: [aktif(400, 2, [{ id: "adonan-wonton", takaran: 6000 }, { id: "kulit", takaran: 400 }])] },
  { id: "bumbu-kencur-250", nama: "[Contoh] Bumbu Kencur 250 g", jenis: "Kemasan ulang", induk: "bumbu-kencur", hargaOutlet: 35000, versi: [] },
  { id: "kerupuk", nama: "[Contoh] Kerupuk Kemasan", jenis: "Dagang", hargaOutlet: 12000, versi: [] },
];
export const outletContoh = ["[Contoh] Outlet Contoh 1", "[Contoh] Outlet Contoh 2", "[Contoh] Outlet Contoh 3"];

for (const produk of produkContoh) {
  for (const versi of produk.versi) versi.hpp = nilaiResep(produk, versi, produkContoh, bahanContoh).hpp;
}
