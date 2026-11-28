import { setelah } from "../_bersama/tanggal-ck";

export const produk = [
  { id: "kencur", nama: "[Contoh] Bumbu Kencur", jenis: "Produksi", standar: 25_000, satuan: "g", masuk: 25_875, harga: null },
  { id: "adonan", nama: "[Contoh] Adonan Wonton", jenis: "Produksi", standar: 24_000, satuan: "g", masuk: 24_000, harga: null },
  { id: "wonton", nama: "[Contoh] Wonton", jenis: "Produksi", standar: 400, satuan: "pcs", masuk: 400, harga: 1500 },
  { id: "kemasan", nama: "[Contoh] Bumbu Kencur 250 g", jenis: "Kemasan ulang", standar: null, satuan: "pack", masuk: 103, harga: 35_000 },
  { id: "kerupuk", nama: "[Contoh] Kerupuk Kemasan", jenis: "Dagang", standar: null, satuan: "pack", masuk: 80, harga: 12_000 },
] as const;

export const outlet = ["Outlet Contoh 1", "Outlet Contoh 2", "Outlet Contoh 3"] as const;

export type Barang = (typeof produk)[number];
export type Baris = { produk: Barang["id"]; jumlah: string; harga: string };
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
export const barang = (id: Baris["produk"]) => produk.find((p) => p.id === id)!;
export function angka(nilai: string) {
  const parsed = Number(nilai);
  return nilai && Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}
export const subtotal = (row: Baris) => Math.round((angka(row.jumlah) ?? 0) * (angka(row.harga) ?? 0));
export const total = (nota: Nota) => nota.baris.reduce((jumlah, row) => jumlah + subtotal(row), 0);

export function notaContoh(hari: string): Nota[] {
  const penjualan: Nota = {
    nomor: "PJ-CONTOH-001", tanggal: besok(hari), outlet: outlet[0], status: "Tersimpan",
    baris: [{ produk: "wonton", jumlah: "120", harga: "1500" }], catatan: "[Contoh] Antar bersama pesanan siang.",
    riwayat: [{ id: 1, status: "Tersimpan", waktu: besok(hari) + "T03:00:00Z" }],
  };
  return [penjualan];
}

export function cekStok(nota: Nota, daftar: Nota[], hari: string) {
  return nota.baris.flatMap((row) => {
    const item = barang(row.produk);
    const penjualan = daftar.filter((d) => d.nomor !== nota.nomor && d.status === "Tersimpan")
      .map((d) => ({ tanggal: d.tanggal, jumlah: angka(d.baris.find((r) => r.produk === row.produk)?.jumlah ?? "") ?? 0 }));
    const diminta = angka(row.jumlah) ?? 0;
    const tanggalUji = [...new Set([nota.tanggal, hari, ...penjualan.map((d) => d.tanggal)])].sort();
    const pertamaMinus = tanggalUji.find((tgl) => tgl >= nota.tanggal && tersedia(tgl) < diminta);
    function tersedia(tgl: string) {
      return (tgl >= hari ? item.masuk : 0) - penjualan.reduce((n, d) => n + (d.tanggal <= tgl ? d.jumlah : 0), 0);
    }
    return pertamaMinus ? [{ item, tanggal: pertamaMinus, jumlah: tersedia(pertamaMinus), diminta }] : [];
  });
}
