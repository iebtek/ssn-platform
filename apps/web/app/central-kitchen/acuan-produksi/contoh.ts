import { bekukanHargaAcuan, nilaiResepAcuan } from "@ssn/domain";
import type { Bahan, BarisResep, Packing, Produk, Versi } from "./resep";

export const bahanContoh: Bahan[] = [
  { id: "kulit-ayam", nama: "[Contoh] Kulit Ayam", satuan: "g", harga: 32 },
  { id: "minyak", nama: "[Contoh] Minyak Goreng", satuan: "ml", harga: 18 },
  { id: "bawang-putih", nama: "[Contoh] Bawang Putih", satuan: "g", harga: 20 },
  { id: "kencur", nama: "[Contoh] Kencur", satuan: "g", harga: 40 },
  { id: "garam", nama: "[Contoh] Garam", satuan: "g", harga: 10 },
  { id: "tapioka", nama: "[Contoh] Tepung Tapioka", satuan: "g", harga: 12 },
  { id: "ayam", nama: "[Contoh] Daging Ayam", satuan: "g", harga: 42 },
  { id: "kulit-pangsit", nama: "[Contoh] Kulit Pangsit", satuan: "lembar", harga: 130 },
  { id: "botol-150", nama: "[Contoh] Botol 150 ml", satuan: "pcs", harga: 2500 },
  { id: "botol-250", nama: "[Contoh] Botol 250 ml", satuan: "pcs", harga: 3000 },
  { id: "segel", nama: "[Contoh] Segel Botol", satuan: "pcs", harga: 300 },
  { id: "label", nama: "[Contoh] Label Roll 10×15", satuan: "pcs", harga: 200 },
  { id: "pouch", nama: "[Contoh] Pouch 250 g", satuan: "pcs", harga: 800 },
  { id: "plastik", nama: "[Contoh] Plastik Vakum 250 g", satuan: "pcs", harga: 500 },
  { id: "kerupuk", nama: "[Contoh] Kerupuk Kemasan", satuan: "pcs", harga: 8000, jualOutlet: 12000 },
];
export const sumberContoh: Bahan[] = [...bahanContoh, { id: "tanpa-harga", nama: "[Contoh] Bahan tanpa harga", satuan: "g" }];
const bahanKemasan = new Set(["botol-150", "botol-250", "segel", "label", "pouch", "plastik"]);
export function kategoriBahanContoh(id: string) {
  return bahanKemasan.has(id) ? "Kemasan" : "Bahan masak";
}

const packing = (id: string, kode: string, nama: string, satuanId: string, bahan: string[]): Packing =>
  ({ id, kode, nama: "[Contoh] " + nama, satuanId, aktif: true, baris: bahan.map((id) => ({ id, takaran: 1 })) });
export const packingContoh = [
  packing("botol-150", "PK-003", "Botol 150 ml", "botol", ["botol-150", "segel", "label"]),
  packing("botol-250", "PK-004", "Botol 250 ml", "botol", ["botol-250", "segel", "label"]),
  packing("refill", "PK-005", "Refill Pouch 250 g", "pouch", ["pouch", "label"]),
  packing("vakum", "PK-006", "Plastik Vakum 250 g", "pcs", ["plastik"]),
  packing("plastik-10", "PK-007", "Plastik isi 10 pcs", "pack", ["plastik", "label"]),
];

export const satuanKemasanContoh = ["botol", "pouch", "pcs", "pack"].map((nama) => ({ id: nama, nama }));

// ID produk yang sudah tercatat di contoh Rencana, Log, atau Penjualan.
export const produkPernahDipakaiContoh = new Set(["minyak-bawang", "bumbu-kencur", "wonton"]);

const minyak: Versi = {
  nomor: 2, status: "Aktif", hasil: 4500, addCost: 5, toleransi: 5, dari: "2026-11-20", alasan: "Acuan awal",
  baris: [{ id: "kulit-ayam", takaran: 3000, menyusut: true }, { id: "minyak", takaran: 4000 }, { id: "bawang-putih", takaran: 600, menyusut: true }],
  kemasan: [{ id: "botol-150", isi: 150 }, { id: "botol-250", isi: 250 }, { id: "refill", isi: 250 }],
  catatan: "Goreng kulit ayam sampai kering, saring, lalu masukkan bawang putih. Simpan di wadah tertutup.",
};
const awal = (hasil: number, baris: BarisResep[], kemasan: Versi["kemasan"] = []): Versi =>
  ({ nomor: 1, status: "Aktif", hasil, baris, kemasan, addCost: 0, toleransi: 5, catatan: "", dari: "2026-11-20", alasan: "Acuan awal" });
export const kategoriProdukContoh = [
  { id: "topping", nama: "Topping Produksi" },
  { id: "bumbu", nama: "Bumbu" },
  { id: "adonan", nama: "Adonan" },
  { id: "lainnya", nama: "Lainnya" },
];
const produkAwal: Produk[] = [
  { id: "minyak-bawang", kode: "AP-007", nama: "[Contoh] Minyak Bawang", kategoriId: "topping", jenis: "Produk", satuan: "g", aktif: true,
    versi: [minyak, { ...minyak, nomor: 3, status: "Draf", addCost: 10, dari: undefined, alasan: undefined }] },
  { id: "bumbu-kencur", kode: "AP-008", nama: "[Contoh] Bumbu Kencur", kategoriId: "bumbu", jenis: "Produk", satuan: "g", aktif: true, hasilRealAwal: 25600,
    versi: [awal(25000, [{ id: "kencur", takaran: 8000, menyusut: true }, { id: "bawang-putih", takaran: 4000 }, { id: "garam", takaran: 500 }, { id: "minyak", takaran: 12000 }], [{ id: "vakum", isi: 250 }])] },
  { id: "adonan-wonton", kode: "AP-009", nama: "[Contoh] Adonan Wonton", kategoriId: "adonan", jenis: "Sub Produk", satuan: "g", aktif: true,
    versi: [awal(24000, [{ id: "ayam", takaran: 20000 }, { id: "tapioka", takaran: 4000 }])] },
  { id: "wonton", kode: "AP-010", nama: "[Contoh] Wonton", kategoriId: "topping", jenis: "Produk", satuan: "pcs", aktif: true,
    versi: [awal(400, [{ id: "adonan-wonton", takaran: 6000 }, { id: "kulit-pangsit", takaran: 400 }], [{ id: "plastik-10", isi: 10 }])] },
];
export const produkContoh = produkAwal.map((produk) => ({
  ...produk,
  versi: produk.versi.map((versi) => versi.status === "Aktif" ? {
    ...versi, jenis: produk.jenis,
    hargaAktivasi: bekukanHargaAcuan(produk.satuan, nilaiResepAcuan(produk, versi, produkAwal, bahanContoh).harga,
      versi.kemasan, packingContoh, bahanContoh),
  } : versi),
}));

export const produkKemasanContoh = [
  { nama: "[Contoh] Minyak Bawang Botol 150 ml", hargaOutlet: 18000 },
  { nama: "[Contoh] Minyak Bawang Botol 250 ml", hargaOutlet: 28000 },
  { nama: "[Contoh] Minyak Bawang Refill 250 g", hargaOutlet: 24000 },
  { nama: "[Contoh] Bumbu Kencur Plastik Vakum 250 g", hargaOutlet: 35000 },
];
export const hargaOutletWonton = 1500;
export const outletContoh = ["[Contoh] Outlet Contoh 1", "[Contoh] Outlet Contoh 2", "[Contoh] Outlet Contoh 3"];
