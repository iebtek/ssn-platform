import { komunikasi } from "./komunikasi-data";

export const namaLangkah = [
  "Lengkapi data diri", "Baca Peraturan SN", "Baca SOP", "Tanda tangan SPK",
  "Terima seragam", "Meeting onboarding", "Masuk grup WA",
];

export type Langkah = {
  langkah: number;
  mulai: string;
  selesai: string | null;
  tuntas: boolean;
  dibaca: number | null;
  total: number | null;
};

export type Onboarding = {
  id: string;
  nama: string;
  outlet: string;
  langkah: Langkah[];
};

export type OnboardingSaya = Onboarding & { jabatan: string; spk: string | null };
export type OnboardingHRD = Onboarding & { pengingat: boolean };

export const onboardingSaya = () => komunikasi<OnboardingSaya | null>("hrd_onboarding_saya");
export const daftarOnboarding = () => komunikasi<OnboardingHRD[]>("hrd_daftar_onboarding");
export const langkahBerikut = (langkah: Langkah[]) => langkah.find((item) => !item.tuntas);

export const tanggalOnboarding = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric",
});
