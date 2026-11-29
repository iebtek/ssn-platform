import { setelah } from "../_bersama/tanggal-ck";
import type { statusLog } from "../log-produksi/sesi";

// Pelengkap untuk peragaan Beranda sebelum ringkasan fase 2 membaca database.
const menu: { nama: string; batch: number; status: ReturnType<typeof statusLog> }[] = [
  { nama: "Wonton", batch: 2, status: "Dipacking" },
  { nama: "Sambal Bawang", batch: 3, status: "Selesai" },
  { nama: "Bumbu Rendang", batch: 2, status: "Belum dicatat" },
  { nama: "Bumbu Soto", batch: 1, status: "Belum dicatat" },
  { nama: "Kaldu Ayam", batch: 2, status: "Dimasak" },
  { nama: "Ayam Suwir", batch: 2, status: "Dipacking" },
];

export function rencanaContohBeranda(hari: string) {
  return menu.map(({ nama, batch, status }, i) => ({
    id: "RP-" + hari.replaceAll("-", "") + "-9" + String(i + 1).padStart(2, "0"),
    nama: "[Contoh] " + nama, batch, status,
  }));
}

export const kekuranganContohBeranda = [
  { id: "contoh-bawang-merah", nama: "[Contoh] Bawang Merah", satuan: "g", butuh: 6200, stok: 2400 },
  { id: "contoh-cabai-rawit", nama: "[Contoh] Cabai Rawit", satuan: "g", butuh: 3400, stok: 1700 },
  { id: "contoh-santan", nama: "[Contoh] Santan", satuan: "ml", butuh: 8000, stok: 5500 },
  { id: "contoh-serai", nama: "[Contoh] Serai", satuan: "g", butuh: 2400, stok: 1200 },
  { id: "contoh-jahe", nama: "[Contoh] Jahe", satuan: "g", butuh: 3100, stok: 1850 },
  { id: "contoh-daun-jeruk", nama: "[Contoh] Daun Jeruk", satuan: "g", butuh: 900, stok: 350 },
].map((b) => ({ ...b, kurang: b.butuh - b.stok }));

export function penjualanContohBeranda(hari: string) {
  return Array.from({ length: 90 }, (_, i) => ({
    tanggal: setelah(hari, i - 89),
    nilai: 1_200_000 + (i * 7 % 17) * 95_000 + (i % 7 === 5 ? 480_000 : 0),
  }));
}
