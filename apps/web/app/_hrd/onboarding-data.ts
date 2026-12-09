import { komunikasi } from "./komunikasi-data";

export const namaLangkah = [
  "Lengkapi data diri", "Baca Peraturan", "Baca SOP", "Tanda tangan SPK",
  "Terima seragam", "Meeting onboarding", "Masuk grup WA",
];

export type Langkah = {
  langkah: number;
  mulai: string;
  selesai: string | null;
  tuntas: boolean;
  dibaca: number | null;
  total: number | null;
  nama_kategori?: string | null;
  bacaan_berikutnya?: { id: string; judul: string } | null;
};

export const tanggalOnboarding = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric",
});

export const labelKelompok = {
  team_outlet: "Team Outlet",
  central_kitchen: "Central Kitchen",
  head_office: "Head Office",
};
export type Kelompok = keyof typeof labelKelompok;
export type YangDitunggu = "lewat_5_hari" | "menunggu_hrd" | "menunggu_karyawan";
export type RingkasanOnboarding = {
  berjalan: { id: string; nama: string; outlet_id: string; outlet: string; kelompok: Kelompok;
    mulai: string; jumlah: number; total?: number; yang_ditunggu: YangDitunggu }[];
  kelompok_tanpa_sop: Kelompok[];
  bacaan_kosong?: { kelompok: Kelompok; langkah: number; nama_kategori: string | null }[];
};
export type DetailOnboarding = {
  mulai: string; jumlah: number; selesai: string | null;
  langkah: Langkah[]; spk: string | null; kelompok: Kelompok;
};
export type PerluPengganti = {
  id: string; nama: string; outlet_id: string; outlet_nama: string; tanggal_keluar: string;
  status: "Segera keluar" | "Sudah keluar";
};
export const ringkasanOnboarding = () => komunikasi<RingkasanOnboarding>("hrd_ringkasan_onboarding");
export const detailOnboarding = (id: string) => komunikasi<DetailOnboarding | null>("hrd_detail_onboarding", { id });
export const perluPengganti = (outlet_id?: string) => komunikasi<PerluPengganti[]>("hrd_perlu_pengganti", { outlet_id });


export type OnboardingSaya = { nama: string; outlet: string; jabatan: string; judul_spk?: string | null; langkah: Langkah[] };
export const onboardingSaya = () => komunikasi<OnboardingSaya | null>("hrd_onboarding_saya");

export function catatanBacaan(kosong: NonNullable<RingkasanOnboarding["bacaan_kosong"]>[number]) {
  const nama = kosong.nama_kategori ?? (kosong.langkah === 2 ? "Peraturan" : "SOP");
  return "Belum ada " + nama + ' "Ikut onboarding" untuk ' + labelKelompok[kosong.kelompok] +
    (kosong.nama_kategori ? "" : " · belum ada kategori bertanda");
}
