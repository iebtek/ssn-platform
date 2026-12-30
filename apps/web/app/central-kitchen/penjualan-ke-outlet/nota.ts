import { mutasiPenjualan, subtotalPenjualan, totalPenjualan } from "@ssn/domain";

type DasarBarang = { id: string; nama: string; sku: string; kategori: string; satuan: string;
  masuk: number; modal: number | null; harga: number | null };
export type Barang = DasarBarang & (
  { jenis: "Produk"; induk: string; varian: string; grupId?: string }
  | { jenis: "Bahan Baku"; bisaDijual: true }
);
export type IdBarang = Barang["id"];

export const jenisBarang = ["Produk", "Bahan Baku"];
export const kategoriBarang = (katalog: readonly Barang[]) => [...new Set(katalog.map((b) => b.kategori))];

export function kelompokJual(cari: string, jenis: string[], kategori: string[], katalog: readonly Barang[]) {
  type Kelompok = { id: string; nama: string; kategori: string | null; produk: boolean; barang: Barang[] };
  const kelompok = new Map<string, Kelompok>();
  for (const b of katalog) {
    const produk = b.jenis === "Produk";
    const id = produk ? b.grupId ?? b.induk : "Bahan Baku";
    let grup = kelompok.get(id);
    if (!grup) {
      grup = { id, nama: produk ? b.induk : id, kategori: produk ? b.kategori : null, produk, barang: [] };
      kelompok.set(id, grup);
    }
    grup.barang.push(b);
  }
  const kueri = cari.trim().toLocaleLowerCase("id");
  return [...kelompok.values()].flatMap((g) => {
    const barang = g.barang.filter((b) => (!jenis.length || jenis.includes(b.jenis)) &&
      (!kategori.length || kategori.includes(b.kategori)) && b.nama.toLocaleLowerCase("id").includes(kueri));
    return barang.length ? [{ ...g, jumlah: g.barang.length, barang }] : [];
  });
}
export type Baris = { barang: IdBarang; jumlah: string; harga: string; hargaAwal?: string; hargaDiubah?: boolean; snapshot?: Barang };
export type Nota = {
  id?: string;
  telepon?: string;
  nomor: string;
  tanggal: string;
  pembeli: string;
  pembeliId?: string;
  pencatat: string;
  status: "Draf" | "Final" | "Void";
  baris: Baris[];
  catatan: string;
  riwayat: { id: number; status: string; waktu: string; catatan?: string }[];
  diantar?: boolean;
  // Tanggal antar pilihan manual; kosong berarti otomatis mengikuti rute.
  ambilKapan?: string;
  // Tugas Logistik yang sudah dibuat saat Final.
  antar?: { outlet: string; tanggal: string };
};

export const barangBaris = (baris: Baris, katalog: readonly Barang[] = []): Barang => {
  const hidup = katalog.find((b) => b.id === baris.barang);
  const snapshot = baris.snapshot ?? hidup;
  return { ...snapshot!, masuk: hidup?.masuk ?? snapshot!.masuk };
};
export function angka(nilai: string) {
  const parsed = Number(nilai);
  return /^\d+(\.\d{0,3})?$/.test(nilai) && Number.isFinite(parsed) ? parsed : undefined;
}
export const subtotal = (row: Baris) => Number(subtotalPenjualan(angka(row.jumlah) ?? null, angka(row.harga) ?? null));
export const total = (nota: Nota) => Number(totalPenjualan(nota.baris.map((r) => ({
  jumlah: angka(r.jumlah) ?? null, harga: angka(r.harga) ?? null,
}))));
export const hargaManual = (r: Baris) => r.hargaDiubah ?? (r.harga !== "" && r.harga !== r.hargaAwal);

export function cekStok(nota: Nota, katalog: readonly Barang[]) {
  const barangNota = new Map(nota.baris.map((r) => [r.barang, barangBaris(r, katalog)]));
  const baris = nota.baris.map((r) => ({ id: r.barang, jumlah: angka(r.jumlah) ?? 0 }));
  const saldo = Object.fromEntries([...barangNota].map(([id, b]) => [id, b.masuk]));
  return mutasiPenjualan("Final", nota.tanggal, baris, saldo).peringatan.map(({ id, ...nilai }) => ({ item: barangNota.get(id)!, ...nilai }));
}
