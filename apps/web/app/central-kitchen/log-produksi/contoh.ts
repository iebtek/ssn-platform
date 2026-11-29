export const bahan = {
  kulitAyam: { nama: "[Contoh] Kulit Ayam", satuan: "g", harga: 32, saldo: 12000 },
  minyak: { nama: "[Contoh] Minyak Goreng", satuan: "ml", harga: 18, saldo: 20000 },
  bawang: { nama: "[Contoh] Bawang Putih", satuan: "g", harga: 20, saldo: 900 },
  kencur: { nama: "[Contoh] Kencur", satuan: "g", harga: 32, saldo: 10000 },
  garam: { nama: "[Contoh] Garam", satuan: "g", harga: 8, saldo: 13000 },
  tapioka: { nama: "[Contoh] Tepung Tapioka", satuan: "g", harga: 14, saldo: 39000 },
  ayam: { nama: "[Contoh] Daging Ayam", satuan: "g", harga: 46, saldo: 28000 },
  kulit: { nama: "[Contoh] Kulit Pangsit", satuan: "lembar", harga: 300, saldo: 1000 },
  botol150: { nama: "[Contoh] Botol 150 ml", satuan: "pcs", harga: 2500, saldo: 500 },
  botol250: { nama: "[Contoh] Botol 250 ml", satuan: "pcs", harga: 3000, saldo: 500 },
  segel: { nama: "[Contoh] Segel Botol", satuan: "pcs", harga: 300, saldo: 1000 },
  label: { nama: "[Contoh] Label Roll 10×15", satuan: "pcs", harga: 200, saldo: 1000 },
  pouch: { nama: "[Contoh] Pouch 250 g", satuan: "pcs", harga: 800, saldo: 500 },
  plastik: { nama: "[Contoh] Plastik Vakum 250 g", satuan: "pcs", harga: 600, saldo: 500 },
  kerupuk: { nama: "[Contoh] Kerupuk Kemasan", satuan: "pcs", harga: 8000, saldo: 250, hargaOutlet: 12000 },
  kulitSisa: { nama: "[Contoh] Kulit sisa Minyak Bawang", satuan: "g", harga: 0, saldo: 0 },
  adonan: { nama: "[Contoh] Adonan Wonton", satuan: "g", harga: 32, saldo: 4800 },
};
export type Bahan = keyof typeof bahan;
export const acuanPacking = {
  botol150: { nama: "[Contoh] Botol 150 ml", bahan: ["botol150", "segel", "label"] },
  botol250: { nama: "[Contoh] Botol 250 ml", bahan: ["botol250", "segel", "label"] },
  refill: { nama: "[Contoh] Refill Pouch 250 g", bahan: ["pouch", "label"] },
  plastik10: { nama: "[Contoh] Plastik isi 10 pcs", bahan: ["plastik", "label"] },
  vakum: { nama: "[Contoh] Plastik Vakum 250 g", bahan: ["plastik"] },
} satisfies Record<string, { nama: string; bahan: Bahan[] }>;
export type JenisKemasan = keyof typeof acuanPacking;
type Kemasan = { id: JenisKemasan; isi: number; produk: string; hargaOutlet: number };
type Takaran = { bahan: Bahan; jumlah: number; susut?: boolean };
export type Produk = {
  id: string; nama: string; standar: number; satuan: string; versi: number; biaya: number;
  toleransi: number; resep: readonly Takaran[]; kemasan: readonly Kemasan[];
  jenis: "Produk" | "Sub Produk"; hargaOutlet?: number; sampingan?: Bahan;
};
export const produk: readonly Produk[] = [
  { id: "minyak", jenis: "Produk", nama: "[Contoh] Minyak Bawang", standar: 4500, satuan: "g", versi: 2, biaya: 10, toleransi: 5,
    sampingan: "kulitSisa",
    resep: [{ bahan: "kulitAyam", jumlah: 3000, susut: true }, { bahan: "minyak", jumlah: 4000 }, { bahan: "bawang", jumlah: 600, susut: true }],
    kemasan: [
      { id: "botol150", isi: 150, produk: "[Contoh] Minyak Bawang Botol 150 ml", hargaOutlet: 18000 },
      { id: "botol250", isi: 250, produk: "[Contoh] Minyak Bawang Botol 250 ml", hargaOutlet: 28000 },
      { id: "refill", isi: 250, produk: "[Contoh] Minyak Bawang Refill 250 g", hargaOutlet: 24000 },
    ] },
  { id: "bumbu", jenis: "Produk", nama: "[Contoh] Bumbu Kencur", standar: 25000, satuan: "g", versi: 1, biaya: 5, toleransi: 5,
    resep: [{ bahan: "kencur", jumlah: 8000, susut: true }, { bahan: "garam", jumlah: 1000 }, { bahan: "minyak", jumlah: 6500 }],
    kemasan: [{ id: "vakum", isi: 250, produk: "[Contoh] Bumbu Kencur Plastik Vakum 250 g", hargaOutlet: 35000 }] },
  { id: "adonan", nama: "[Contoh] Adonan Wonton", standar: 24000, satuan: "g", versi: 1, biaya: 0, toleransi: 5,
    jenis: "Sub Produk", resep: [{ bahan: "ayam", jumlah: 18000 }, { bahan: "tapioka", jumlah: 6500 }, { bahan: "garam", jumlah: 500 }],
    kemasan: [] },
  { id: "wonton", jenis: "Produk", nama: "[Contoh] Wonton", standar: 400, satuan: "pcs", versi: 1, biaya: 0, toleransi: 5, hargaOutlet: 1500,
    resep: [{ bahan: "adonan", jumlah: 6000 }, { bahan: "kulit", jumlah: 400 }],
    kemasan: [{ id: "plastik10", isi: 10, produk: "[Contoh] Wonton 10 pcs", hargaOutlet: 15000 }] },
];
export const outlet = ["[Contoh] Outlet Contoh 1", "[Contoh] Outlet Contoh 2", "[Contoh] Outlet Contoh 3"];
export const prioritas = ["Rendah", "Sedang", "Tinggi"];
export const cariProduk = (id: string) => produk.find((p) => p.id === id)!;

export function totalBahan(pilihan: readonly { produk: string; batch: number }[]) {
  const jumlah = new Map<Bahan, number>();
  for (const r of pilihan) {
    for (const t of cariProduk(r.produk).resep) jumlah.set(t.bahan, (jumlah.get(t.bahan) ?? 0) + t.jumlah * r.batch);
  }
  return Array.from(jumlah, ([id, butuh]) => ({ id, ...bahan[id], butuh }));
}
