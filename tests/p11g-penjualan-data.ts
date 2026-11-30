import type { Baris, IdBarang, Nota } from "../apps/web/app/central-kitchen/penjualan-ke-outlet/nota";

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
