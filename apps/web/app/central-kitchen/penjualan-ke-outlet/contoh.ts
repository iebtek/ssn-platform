import { setelah } from "../_bersama/tanggal-ck";

const bahanBaku = [
  { id: "kulit-ayam", nama: "[Contoh] Kulit Ayam", satuan: "g", modal: 32, menyusut: true },
  { id: "minyak-goreng", nama: "[Contoh] Minyak Goreng", satuan: "ml", modal: 18 },
  { id: "bawang-putih", nama: "[Contoh] Bawang Putih", satuan: "g", modal: 20, menyusut: true },
  { id: "bahan-kencur", nama: "[Contoh] Kencur", satuan: "g", modal: 30 },
  { id: "garam", nama: "[Contoh] Garam", satuan: "g", modal: 8 },
  { id: "tapioka", nama: "[Contoh] Tepung Tapioka", satuan: "g", modal: 14 },
  { id: "daging-ayam", nama: "[Contoh] Daging Ayam", satuan: "g", modal: 40 },
  { id: "kulit-pangsit", nama: "[Contoh] Kulit Pangsit", satuan: "lembar", modal: 450 },
  { id: "bahan-botol-150", nama: "[Contoh] Botol 150 ml", satuan: "pcs", modal: 2500 },
  { id: "bahan-botol-250", nama: "[Contoh] Botol 250 ml", satuan: "pcs", modal: 3000 },
  { id: "segel", nama: "[Contoh] Segel Botol", satuan: "pcs", modal: 300 },
  { id: "label", nama: "[Contoh] Label Roll 10×15", satuan: "pcs", modal: 200 },
  { id: "pouch", nama: "[Contoh] Pouch 250 g", satuan: "pcs", modal: 800 },
  { id: "plastik", nama: "[Contoh] Plastik Vakum 250 g", satuan: "pcs", modal: 500 },
  { id: "kerupuk", nama: "[Contoh] Kerupuk Kemasan", satuan: "pcs", modal: 8500, bisaDijualKeOutlet: true, masuk: 80, harga: 12_000 },
] as const;

const produk = [
  { id: "minyak-bawang", nama: "[Contoh] Minyak Bawang", jenis: "Produksi", satuan: "g", masuk: 4500, harga: null },
  { id: "kencur", nama: "[Contoh] Bumbu Kencur", jenis: "Produksi", satuan: "g", masuk: 25_000, harga: null },
  { id: "adonan", nama: "[Contoh] Adonan Wonton", jenis: "Sub Produk", satuan: "g", masuk: 24_000, harga: null },
  { id: "wonton", nama: "[Contoh] Wonton", jenis: "Produksi", satuan: "pcs", masuk: 400, harga: 1500 },
  { id: "minyak-150", nama: "[Contoh] Minyak Bawang Botol 150 ml", jenis: "Produk kemasan", satuan: "pcs", masuk: 10, harga: 18_000 },
  { id: "minyak-250", nama: "[Contoh] Minyak Bawang Botol 250 ml", jenis: "Produk kemasan", satuan: "pcs", masuk: 6, harga: 28_000 },
  { id: "minyak-refill", nama: "[Contoh] Minyak Bawang Refill 250 g", jenis: "Produk kemasan", satuan: "pcs", masuk: 6, harga: 24_000 },
  { id: "kemasan-kencur", nama: "[Contoh] Bumbu Kencur Plastik Vakum 250 g", jenis: "Produk kemasan", satuan: "pcs", masuk: 100, harga: 35_000 },
] as const;

export const katalogOutlet = [
  ...produk,
  ...bahanBaku.flatMap((bahan) =>
    "bisaDijualKeOutlet" in bahan && bahan.bisaDijualKeOutlet ? [{ ...bahan, jenis: "Bahan Baku" as const }] : []),
];

export const outlet = ["Outlet Contoh 1", "Outlet Contoh 2", "Outlet Contoh 3"] as const;

export type Barang = (typeof katalogOutlet)[number];
export type Baris = { barang: Barang["id"]; jumlah: string; harga: string };
export type Nota = {
  nomor: string;
  tanggal: string;
  outlet: string;
  status: "Draf" | "Tersimpan" | "Void";
  baris: Baris[];
  catatan: string;
  riwayat: { id: number; status: string; waktu: string; catatan?: string }[];
};

const besok = (hari: string) => setelah(hari, 1);
export const barang = (id: Baris["barang"]) => katalogOutlet.find((p) => p.id === id)!;
export function angka(nilai: string) {
  const parsed = Number(nilai);
  return nilai && Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}
export const subtotal = (row: Baris) => Math.round((angka(row.jumlah) ?? 0) * (angka(row.harga) ?? 0));
export const total = (nota: Nota) => nota.baris.reduce((jumlah, row) => jumlah + subtotal(row), 0);

export function notaContoh(hari: string): Nota[] {
  const penjualan: Nota = {
    nomor: "PJ-CONTOH-001", tanggal: besok(hari), outlet: outlet[0], status: "Tersimpan",
    baris: [{ barang: "wonton", jumlah: "120", harga: "1500" }], catatan: "[Contoh] Antar bersama pesanan siang.",
    riwayat: [{ id: 1, status: "Tersimpan", waktu: besok(hari) + "T03:00:00Z" }],
  };
  return [penjualan];
}

export function cekStok(nota: Nota, daftar: Nota[], hari: string) {
  return nota.baris.flatMap((row) => {
    const item = barang(row.barang);
    const penjualan = daftar.filter((d) => d.nomor !== nota.nomor && d.status === "Tersimpan")
      .map((d) => ({ tanggal: d.tanggal, jumlah: angka(d.baris.find((r) => r.barang === row.barang)?.jumlah ?? "") ?? 0 }));
    const diminta = angka(row.jumlah) ?? 0;
    const tanggalUji = [...new Set([nota.tanggal, hari, ...penjualan.map((d) => d.tanggal)])].sort();
    const pertamaMinus = tanggalUji.find((tgl) => tgl >= nota.tanggal && tersedia(tgl) < diminta);
    function tersedia(tgl: string) {
      return (tgl >= hari ? item.masuk : 0) - penjualan.reduce((n, d) => n + (d.tanggal <= tgl ? d.jumlah : 0), 0);
    }
    return pertamaMinus ? [{ item, tanggal: pertamaMinus, jumlah: tersedia(pertamaMinus), diminta }] : [];
  });
}
