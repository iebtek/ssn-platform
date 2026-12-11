import { db } from "@ssn/db";
import { parseNonNegativeNumber } from "@ssn/domain";
import type { AmbangOrang, OmzetHarian } from "../../../../../packages/domain/src/hrd/kebutuhan-jadwal";

export type Outlet = { id: string; nama: string };
type Versi<Aturan> = { revisi: number; berlaku_mulai: string; aturan: Aturan };

export type DendaJadwal = {
  jenjang: { menit: number; nominal: number }[];
  lebih_dari: number;
  pengali: number;
};

export type AturanKebutuhan = {
  tangga: AmbangOrang[];
  pengali_merah: number;
  libur_berurutan: boolean;
  cek_kasir: boolean;
};

export type PengaturanJadwal = {
  hari_ini: string;
  boleh_ubah: boolean;
  outlet: Outlet[];
  bulan_omzet: string[];
  denda: Versi<DendaJadwal>;
  kebutuhan: Versi<AturanKebutuhan>;
};

export type TanggalMerah = { tanggal: string; keterangan: string; sumber: "google" | "hrd" };
export type DataBulan = {
  bulan: string;
  omzet: (OmzetHarian & { transaksi: number; diubah_pada: string })[];
  abaikan: string[];
  tanggal_merah: TanggalMerah[];
};

export type SimpanJadwal = { hari_ini: string; revisi: number } & (
  { tab: "denda"; aturan: DendaJadwal } | { tab: "kebutuhan"; aturan: AturanKebutuhan }
);

export function periksaRPC(error: { code: string; message: string } | null) {
  if (!error) return;
  throw new Error(
    error.code === "42501" ? "Pengaturan jadwal tidak tersedia untuk peranmu."
      : error.code === "P0001" ? error.message : "Pengaturan jadwal belum bisa diproses. Coba lagi.",
  );
}

export async function bacaPengaturan() {
  const hasil = await db().rpc("hrd_baca_pengaturan_jadwal");
  periksaRPC(hasil.error);
  return hasil.data as PengaturanJadwal;
}

export async function bacaBulan(bulan: string) {
  const hasil = await db().rpc("hrd_baca_bulan_jadwal", { p_bulan: bulan });
  periksaRPC(hasil.error);
  return hasil.data as DataBulan;
}

export async function simpanPengaturan(data: SimpanJadwal) {
  const hasil = await db().rpc("hrd_simpan_pengaturan_jadwal", { data });
  periksaRPC(hasil.error);
}

export function bacaAngka(teks: string, label: string, minimal: number, maksimal: number, desimal = 0) {
  const angka = teks ? parseNonNegativeNumber(teks) : undefined;
  if (angka === undefined || angka < minimal || angka > maksimal
    || Number(angka.toFixed(desimal)) !== angka) {
    throw new Error("Periksa angka untuk " + label + ".");
  }
  return angka;
}

export const angkaLokal = (nilai: number) => nilai.toLocaleString("id-ID", { maximumFractionDigits: 2 });
