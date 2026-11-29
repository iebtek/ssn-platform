import { bolehDijual, mutasiPenjualan, saldoPenjualan, subtotalPenjualan, totalPenjualan } from "@ssn/domain";

export const katalogJual = [
  { id: "minyak-150", nama: "[Contoh] Minyak Bawang Botol 150 ml", induk: "Minyak Bawang", varian: "Botol 150 ml", jenis: "Produk", kategori: "Bumbu", satuan: "botol", masuk: 10, modal: 9600, harga: 18000 },
  { id: "minyak-250", nama: "[Contoh] Minyak Bawang Botol 250 ml", induk: "Minyak Bawang", varian: "Botol 250 ml", jenis: "Produk", kategori: "Bumbu", satuan: "botol", masuk: 6, modal: 14500, harga: 28000 },
  { id: "minyak-refill", nama: "[Contoh] Minyak Bawang Refill 250 g", induk: "Minyak Bawang", varian: "Refill 250 g", jenis: "Produk", kategori: "Bumbu", satuan: "pouch", masuk: 6, modal: 12000, harga: 24000 },
  { id: "kencur-150", nama: "[Contoh] Bumbu Kencur Botol 150 ml", induk: "Bumbu Kencur", varian: "Botol 150 ml", jenis: "Produk", kategori: "Bumbu", satuan: "botol", masuk: 24, modal: 7800, harga: 22000 },
  { id: "kemasan-kencur", nama: "[Contoh] Bumbu Kencur Plastik Vakum 250 g", induk: "Bumbu Kencur", varian: "Plastik Vakum 250 g", jenis: "Produk", kategori: "Bumbu", satuan: "pcs", masuk: 100, modal: 8900, harga: 35000 },
  { id: "wonton-pack", nama: "[Contoh] Wonton Plastik isi 10 pcs", induk: "Wonton", varian: "Plastik isi 10 pcs", jenis: "Produk", kategori: "Frozen", satuan: "pack", masuk: 20, modal: 16200, harga: 15000 },
  { id: "kerupuk", nama: "[Contoh] Kerupuk Kemasan", jenis: "Bahan Baku", bisaDijual: true, kategori: "Dagang", satuan: "pcs", masuk: 80, modal: 8500, harga: 12000 },
  { id: "cup-sablon", nama: "[Contoh] Cup Sablon 16 oz", jenis: "Bahan Baku", bisaDijual: true, kategori: "Dagang", satuan: "pcs", masuk: 30, modal: 650, harga: null },
] as const;

const pembeliContoh = ["Outlet Contoh 1", "Outlet Contoh 2", "Outlet Contoh 3", "Pembeli Umum Contoh"] as const;

export type Barang = (typeof katalogJual)[number];
export type IdBarang = Barang["id"];

export const jenisBarang = ["Produk", "Bahan Baku"];
export const kategoriBarang = [...new Set(katalogJual.map((b) => b.kategori))];
export const barangJual = (barang: Barang) => ({
  jenis: barang.jenis,
  kemasanJual: "varian" in barang,
  bisaDijual: "bisaDijual" in barang && barang.bisaDijual,
});
const katalogLayak = katalogJual.filter((b) => bolehDijual(barangJual(b)));
const produk = katalogLayak.filter((b) => b.jenis === "Produk");
const grupJual = [
  ...[...new Set(produk.map((b) => b.induk))].sort((a, b) => a.localeCompare(b, "id")).map((id) => {
    const barang = produk.filter((b) => b.induk === id);
    return { id, kategori: barang[0].kategori, barang };
  }),
  { id: "Bahan Baku", kategori: null, barang: katalogLayak.filter((b) => b.jenis === "Bahan Baku") },
];

export function kelompokJual(cari: string, jenis: string[], kategori: string[]) {
  const kueri = cari.trim().toLocaleLowerCase("id");
  return grupJual.flatMap((g) => {
    const barang = g.barang.filter((b) => (!jenis.length || jenis.includes(b.jenis)) &&
      (!kategori.length || kategori.includes(b.kategori)) && b.nama.toLocaleLowerCase("id").includes(kueri));
    return barang.length ? [{ ...g, jumlah: g.barang.length, barang }] : [];
  });
}
export type Baris = { barang: IdBarang; jumlah: string; harga: string; hargaAwal?: string; hargaDiubah?: boolean };
export type Nota = {
  nomor: string;
  tanggal: string;
  pembeli: string;
  pembeliId?: string;
  pencatat: string;
  status: "Draf" | "Final" | "Void";
  baris: Baris[];
  catatan: string;
  riwayat: { id: number; status: string; waktu: string; catatan?: string }[];
};

export const barang = (id: IdBarang) => katalogJual.find((p) => p.id === id)!;
export function angka(nilai: string) {
  const parsed = Number(nilai);
  return /^\d+(\.\d{0,3})?$/.test(nilai) && Number.isFinite(parsed) ? parsed : undefined;
}
export const subtotal = (row: Baris) => Number(subtotalPenjualan(angka(row.jumlah) ?? null, angka(row.harga) ?? null));
export const total = (nota: Nota) => Number(totalPenjualan(nota.baris.map((r) => ({
  jumlah: angka(r.jumlah) ?? null, harga: angka(r.harga) ?? null,
}))));
export const hargaManual = (r: Baris) => r.hargaDiubah ?? (r.harga !== "" && r.harga !== r.hargaAwal);

function baris(barang: IdBarang, jumlah: number, harga: number, hargaAwal = harga): Baris {
  return { barang, jumlah: String(jumlah), harga: String(harga), hargaAwal: String(hargaAwal), hargaDiubah: harga !== hargaAwal };
}
function nota(nomor: string, tanggal: string, pembeli: string, status: Nota["status"], baris: Baris[], catatan = ""): Nota {
  return { nomor, tanggal, pembeli, pencatat: "Inventory", status, baris, catatan,
    riwayat: [{ id: 1, status, waktu: tanggal + "T03:00:00Z" }] };
}
export const notaContoh = [
  nota("PJ-20261129-003", "2026-11-29", pembeliContoh[1], "Draf", [
    baris("minyak-150", 15, 19000), baris("wonton-pack", 5, 15000), baris("kerupuk", 10, 10200, 12000),
  ], "Kirim sore"),
  nota("PJ-20261129-002", "2026-11-29", pembeliContoh[0], "Final", [
    baris("minyak-150", 10, 18000), baris("minyak-250", 5, 28000), baris("wonton-pack", 15, 15000), baris("kerupuk", 5, 14000),
  ]),
  nota("PJ-20261128-001", "2026-11-28", pembeliContoh[2], "Void", [
    baris("minyak-250", 6, 28000), baris("minyak-refill", 3, 24000),
  ]),
];

function pergerakan(nota: Nota, item: IdBarang) {
  if (nota.status === "Draf") return [];
  const baris = nota.baris.filter((r) => r.barang === item).map((r) => ({ id: r.barang, jumlah: angka(r.jumlah) ?? 0 }));
  const keluar = mutasiPenjualan("Final", nota.tanggal, baris).mutasi;
  return nota.status === "Void" ? [...keluar, ...mutasiPenjualan("Void", nota.tanggal, baris).mutasi] : keluar;
}

export function stokTersedia(item: IdBarang, daftar: Nota[], kecuali?: string) {
  // Stok contoh merupakan saldo setelah nota Final bawaan.
  const balikAwal = notaContoh.flatMap((d) => pergerakan(d, item)).map((r) => -r.delta);
  const aktual = daftar.filter((d) => d.nomor !== kecuali).flatMap((d) => pergerakan(d, item)).map((r) => r.delta);
  return saldoPenjualan(barang(item).masuk, [...balikAwal, ...aktual]);
}

export function cekStok(nota: Nota, daftar: Nota[]) {
  const baris = nota.baris.map((r) => ({ id: r.barang, jumlah: angka(r.jumlah) ?? 0 }));
  const saldo = Object.fromEntries(baris.map(({ id }) => [id, stokTersedia(id, daftar, nota.nomor)]));
  return mutasiPenjualan("Final", nota.tanggal, baris, saldo).peringatan.map(({ id, ...nilai }) => ({ item: barang(id), ...nilai }));
}
