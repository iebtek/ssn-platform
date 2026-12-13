import { db } from "@ssn/db";
import type { AnggotaJadwal, JadwalLintasOutlet, KaryawanJadwal, VersiJadwal } from "../../../../../packages/domain/src/hrd/jadwal";
import { bacaBulan, type PengaturanJadwal } from "../pengaturan-jadwal/data";

export type JamJadwal = { jam_masuk: string; jam_pulang: string };
export type OutletJadwal = { id: string; nama: string };
export type DataJadwal = {
  hari_ini: string;
  paling_cepat: string;
  boleh_ubah: boolean;
  outlet_id: string | null;
  outlet: OutletJadwal[];
  versi: VersiJadwal | null;
  versi_berikutnya: string | null;
  versi_berikutnya_id: number | null;
  revisi: number | null;
  jam: JamJadwal | null;
  anggota: AnggotaJadwal[];
  calon: KaryawanJadwal[];
};
export type KirimanJadwal = {
  outlet_id: string;
  berlaku_mulai: string;
  alasan: string;
  revisi: number | null;
  anggota: Pick<AnggotaJadwal, "id" | "pola">[];
};

export function periksaRPCJadwal(error: { code: string; message: string } | null) {
  if (error) throw new Error(error.code === "42501" ? "Jadwal tidak tersedia untuk peranmu."
    : error.code === "P0001" ? error.message : "Jadwal belum bisa diproses. Coba lagi.");
}

export async function bacaJadwal(outlet?: string, tanggal?: string) {
  const hasil = await db().rpc("hrd_jadwal_pengelola", { p_outlet: outlet, p_tanggal: tanggal });
  periksaRPCJadwal(hasil.error);
  return hasil.data as DataJadwal;
}

export async function simpanJadwal(data: KirimanJadwal) {
  const hasil = await db().rpc("hrd_jadwal_simpan", { data });
  periksaRPCJadwal(hasil.error);
}

export async function batalkanJadwal(outlet: string, versi: number, revisi: number, alasan: string) {
  const hasil = await db().rpc("hrd_p86_jadwal_batal", { p_outlet: outlet, p_versi: versi, p_revisi: revisi, p_alasan: alasan });
  periksaRPCJadwal(hasil.error);
}

export async function bacaAturanDraf(tanggal: string) {
  const hasil = await db().rpc("hrd_baca_pengaturan_jadwal", { p_tanggal: tanggal });
  periksaRPCJadwal(hasil.error);
  const aturan = (hasil.data as PengaturanJadwal | null)?.kebutuhan?.aturan;
  if (!aturan) throw new Error("Aturan kebutuhan jadwal belum tersedia.");
  return aturan;
}

export async function bacaLintasOutlet(outlet: string, tanggal: string) {
  const hasil = await db().rpc("hrd_jadwal_lintas", { p_outlet: outlet, p_mulai: tanggal });
  periksaRPCJadwal(hasil.error);
  if (!Array.isArray(hasil.data)) throw new Error("Pemeriksaan lintas Outlet belum tersedia.");
  return hasil.data as JadwalLintasOutlet[];
}

export async function bacaOmzetDraf(bulan: readonly string[]) {
  const hasil = await Promise.allSettled(bulan.map(bacaBulan));
  return hasil.map((baris, indeks) => ({
    bulan: bulan[indeks], data: baris.status === "fulfilled" ? baris.value : null,
  }));
}

export function tanggalJadwal(tanggal: string) {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" })
    .format(new Date(tanggal + "T00:00:00Z"));
}

export function jamJadwal(jam: JamJadwal) {
  return [jam.jam_masuk, jam.jam_pulang].map((nilai) => nilai.slice(0, 5).replace(":", ".")).join("–");
}
