import { parseNonNegativeNumber, statusTahapLog, tahapTampilanLog } from "@ssn/domain";
import { hariIni } from "../_bersama/tanggal-ck";

export { hariIni };
const formatTanggal = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC",
});
export const tanggalID = (iso: string) => formatTanggal.format(new Date(iso + "T00:00:00Z"));

export type Rencana = { id: string; kepalaId?: string; versiId?: string; sisa?: number; pelakuVoid?: string; waktuVoid?: string; tanggal: string; produk: string; batch: number; batchVoid?: number; sisaBatch?: number; alasanVoidSisa?: string; pic: string; prioritas: string; packing?: Record<string, number>; dibuatOleh?: string; void?: boolean; alasanVoid?: string };
export type LogMasak = { tanggal: string; batch: number; hasil: number; tidakLayak?: number; foto?: string[]; terbuangId?: string; terbuangNomor?: string; pic: string; catatan: string; timbang: Record<string, number>; sebelum?: Record<string, number>; sampingan?: { barang: string; jumlah: number }[]; harga?: Record<string, number> };
export type KemasanDipacking = { id: string; jumlah: number; gagal: number; modal?: number };
export type Packing = { id?: string; qcId?: string; qcNomor?: string; tanggal: string; pic: string; baris: KemasanDipacking[]; dibuang: number; catatan: string; fotoQC?: string[] };
export type Log = {
  id: string; nomor?: string; versiId?: string; tahap?: "Dimasak" | "Dipacking" | "Selesai" | "Void"; qc?: string; lebih?: number; sisa?: number; modal?: number | null; rencanaId?: string; produk: string; masak: LogMasak; packing: Packing[];
  pencatat: string; selesai?: boolean; alasanVoid?: string; catatanSelesai?: string;
};
export function desimal(teks: string) {
  try { return parseNonNegativeNumber(teks); } catch { return undefined; }
}
export function statusLog(log?: Log) {
  return log?.tahap ?? (log ? statusTahapLog(log.packing.length, log.selesai, !!log.alasanVoid) : "Belum dicatat");
}
// Label layar; aturan bisnis tetap memakai statusLog.
export function tahapLog(log?: Log, jenis?: string) {
  return tahapTampilanLog(statusLog(log), jenis !== "Sub Produk" && !!log && log.masak.hasil > (log.masak.tidakLayak ?? 0));
}
