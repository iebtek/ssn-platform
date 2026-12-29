import { db } from "@ssn/db";
import { formatNumber } from "@ssn/domain";
import { tanggal } from "../../central-kitchen/_bersama/tanggal-ck";

export const atributAbsen = ["Topi", "Apron", "Sarung tangan", "Sepatu"] as const;
export const batasFoto = 60;
export type AtributAbsen = typeof atributAbsen[number];
export type StatusFoto = "belum" | "ok" | "ditolak";
export type BuktiAbsen = {
  id: string; jenis: "masuk" | "pulang"; waktu: string; foto: string;
  lokasi: "dalam_radius" | "luar_radius" | "gps_gagal" | "titik_belum_ada"; offline: boolean;
  status: StatusFoto;
};
export type FotoAbsen = {
  sumber: "crew" | "freelance"; subjek: string; tanggal: string; nama: string;
  outlet_id: string; outlet: string; bukti: BuktiAbsen[]; masuk: string | null; pulang: string | null;
  status: StatusFoto; atribut: AtributAbsen[]; alasan: string | null; revisi: string | null; terkunci: boolean;
};

export const idFotoAbsen = (f: FotoAbsen) => [f.sumber, f.subjek, f.tanggal].join(":");
export const labelStatusFoto: Record<StatusFoto, string> = { belum: "Menunggu HRD", ok: "Selesai · OK", ditolak: "Ditolak" };
const hariPendek = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const jamWIB = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta" });
export const labelHari = (iso: string) => hariPendek.format(tanggal(iso));
export const labelJamWIB = (iso: string | null) => iso ? jamWIB.format(new Date(iso)) : "—";
export const labelMenit = (menit: number) => formatNumber(Math.floor(menit / 60)) + " j " + formatNumber(menit % 60) + " m";
export const labelOutlet = (id: string, nama: string) => nama.startsWith(id + "-") ? nama : id + "-" + nama;

export const labelPenandaFoto = {
  luar_radius: "Luar radius", gps_gagal: "GPS gagal", titik_belum_ada: "Titik belum ada", offline: "Offline", freelance: "Freelance",
};

export function penandaFoto(row: FotoAbsen) {
  const lokasi = new Set(row.bukti.map((b) => b.lokasi));
  const label = [];
  if (lokasi.has("luar_radius")) label.push(labelPenandaFoto.luar_radius);
  if (lokasi.has("gps_gagal")) label.push(labelPenandaFoto.gps_gagal);
  if (lokasi.has("titik_belum_ada")) label.push(labelPenandaFoto.titik_belum_ada);
  if (row.bukti.some((b) => b.offline)) label.push(labelPenandaFoto.offline);
  if (row.sumber === "freelance") label.push(labelPenandaFoto.freelance);
  return label;
}

export async function bacaFotoAbsen(awal: string, akhir: string) {
  const { data, error } = await db().rpc("hrd_p48_foto", { p_awal: awal, p_akhir: akhir });
  if (error) throw new Error(error.code === "P0001" ? error.message : "Daftar foto belum bisa dimuat.");
  return data as unknown as FotoAbsen[];
}

export async function putusFotoAbsen(rows: readonly FotoAbsen[], putusan: "ok" | "tolak", alasan?: string) {
  const { data, error } = await db().rpc("hrd_p48_putus_foto", {
    p_items: rows.map(({ sumber, subjek, tanggal, revisi, bukti }) => ({
      sumber, subjek, tanggal, revisi, bukti: bukti.map(({ id }) => id),
    })),
    p_putusan: putusan, p_alasan: alasan,
  });
  if (error) throw new Error(error.code === "P0001" ? error.message : "Putusan foto belum bisa disimpan.");
  return data ?? 0;
}
