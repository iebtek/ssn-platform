import type { RiwayatBatch } from "./aturan";

export const bahan = {
  kencur: { nama: "[Contoh] Kencur", satuan: "g", harga: 32, saldo: 42000 },
  bawang: { nama: "[Contoh] Bawang Putih", satuan: "g", harga: 35, saldo: 26000 },
  garam: { nama: "[Contoh] Garam", satuan: "g", harga: 8, saldo: 13000 },
  minyak: { nama: "[Contoh] Minyak Goreng", satuan: "ml", harga: 19, saldo: 30000 },
  tapioka: { nama: "[Contoh] Tepung Tapioka", satuan: "g", harga: 14, saldo: 39000 },
  ayam: { nama: "[Contoh] Daging Ayam", satuan: "g", harga: 46, saldo: 28000 },
  kulit: { nama: "[Contoh] Kulit Pangsit", satuan: "lembar", harga: 300, saldo: 1000 },
  plastik: { nama: "[Contoh] Plastik Vakum 250 g", satuan: "pcs", harga: 600, saldo: 250 },
  adonan: { nama: "[Contoh] Adonan Wonton", satuan: "g", saldo: 4800 },
};
export type Bahan = keyof typeof bahan;

type Takaran = { bahan: Bahan; jumlah: number; timbang?: boolean; faktorBersih?: number };
type Produk = {
  id: string; nama: string; jenis: "Produksi" | "Kemasan ulang" | "Dagang";
  standar?: number; realAwal?: number; satuan?: string; resep?: readonly Takaran[];
  induk?: string; disimpanSebagaiStok?: boolean; hargaOutlet?: number;
  versi?: number; riwayat?: readonly RiwayatBatch[];
};
export const produk: readonly Produk[] = [
  { id: "bumbu", nama: "[Contoh] Bumbu Kencur", jenis: "Produksi", standar: 25000, realAwal: 25875, satuan: "g", versi: 1,
    resep: [{ bahan: "kencur", jumlah: 12000, timbang: true, faktorBersih: 0.86 }, { bahan: "bawang", jumlah: 7000 }, { bahan: "garam", jumlah: 1000 }, { bahan: "minyak", jumlah: 6500 }] },
  { id: "adonan", nama: "[Contoh] Adonan Wonton", jenis: "Produksi", standar: 24000, satuan: "g", versi: 1, disimpanSebagaiStok: true,
    resep: [{ bahan: "ayam", jumlah: 18000, timbang: true, faktorBersih: 0.9 }, { bahan: "tapioka", jumlah: 6500 }, { bahan: "garam", jumlah: 500 }] },
  { id: "wonton", nama: "[Contoh] Wonton", jenis: "Produksi", standar: 400, satuan: "pcs", versi: 1, hargaOutlet: 1500,
    resep: [{ bahan: "adonan", jumlah: 6000 }, { bahan: "kulit", jumlah: 400 }],
    riwayat: [395, 410, 405, 400, 390].map((hasil) => ({ hasil, batch: 1, lolos: true, sesuai: true })) },
  { id: "kemasan", nama: "[Contoh] Bumbu Kencur 250 g", jenis: "Kemasan ulang", induk: "bumbu", hargaOutlet: 35000 },
  { id: "kerupuk", nama: "[Contoh] Kerupuk Kemasan", jenis: "Dagang", hargaOutlet: 12000 },
];
export const outlet = ["[Contoh] Outlet Contoh 1", "[Contoh] Outlet Contoh 2", "[Contoh] Outlet Contoh 3"];
export const pic = ["Inventory", "Manager", "Owner"];
export const prioritas = ["Normal", "Urgent"];
export const tahap = ["Olah", "Menunggu", "Packing", "QC", "Selesai"];
export const hasilQC = ["Lolos", "Tidak Lolos"];
export const produksi = produk.filter((p) => p.jenis === "Produksi");
export const cariProduk = (id: string) => produksi.find((p) => p.id === id);

export function kebutuhan(baris: readonly { produk: string; batch: number }[]) {
  const jumlah = new Map<Bahan, { mentah: number; bersih: number }>();
  for (const r of baris) {
    for (const t of cariProduk(r.produk)?.resep ?? []) {
      const mentah = r.batch * t.jumlah;
      const lama = jumlah.get(t.bahan) ?? { mentah: 0, bersih: 0 };
      jumlah.set(t.bahan, {
        mentah: lama.mentah + mentah,
        bersih: lama.bersih + mentah * (t.faktorBersih ?? 1),
      });
    }
  }
  return Array.from(jumlah, ([id, v]) => ({ id, ...bahan[id], ...v }));
}
