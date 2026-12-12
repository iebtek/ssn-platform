import { normalisasiHp } from "#domain/karyawan-validasi";

export const tarifFreelancePerJam = 5_500;
export const kelipatanBayarFreelance = 500;
export const maksJamFreelance = 12;

const detikPerJam = 3_600;

export type StatusFreelance =
  | "berjalan"
  | "menunggu_hrd"
  | "menunggu_pembayaran"
  | "sudah_dibayar"
  | "ditolak_hrd";

export function normalisasiWhatsAppFreelance(nomor: string): string | null {
  const lokal = normalisasiHp(nomor.replace(/[\s.-]/g, ""));
  return /^08[0-9]{7,12}$/.test(lokal) ? lokal : null;
}

export const penyediaDompetFreelance = ["DANA", "OVO", "GoPay", "ShopeePay", "LinkAja"] as const;

export function adalahDompetFreelance(nama: string) {
  const baku = nama.toLowerCase().replace(/[\s-]+/g, "");
  return penyediaDompetFreelance.some((penyedia) => penyedia.toLowerCase() === baku);
}

export function normalisasiRekeningFreelance(nomor: string, dompet = false): string | null {
  const rapi = nomor.replace(/[\s.-]/g, "");
  const digit = dompet && /^\+?628[0-9]{7,12}$/.test(rapi) ? normalisasiHp(rapi) : rapi;
  return /^[0-9]{5,20}$/.test(digit) ? digit : null;
}

export function aksiShiftFreelance(status: StatusFreelance | null, diOutletKerja: boolean) {
  if (status === "berjalan") return diOutletKerja ? "pulang" : null;
  return "masuk";
}

/** Padanan rumus J, K, dan peringatan durasi R untuk durasi aktual dalam detik utuh. */
export function hitungBayarFreelance(detikAktual: number | null) {
  if (detikAktual === null) {
    return { detikDibayar: null, nominal: null, peringatan: "jam_pulang_kosong" } as const;
  }
  if (!Number.isSafeInteger(detikAktual) || detikAktual <= 0) {
    throw new RangeError("Durasi freelance harus positif dalam detik utuh.");
  }

  const batasDetik = maksJamFreelance * detikPerJam;
  const detikDibayar = Math.min(detikAktual, batasDetik);
  const nominal = Math.round(
    detikDibayar * tarifFreelancePerJam / (detikPerJam * kelipatanBayarFreelance),
  ) * kelipatanBayarFreelance;
  const peringatan = detikAktual > batasDetik
    ? "lebih_dari_12_jam"
    : detikAktual < detikPerJam ? "kurang_dari_1_jam" : null;

  return { detikDibayar, nominal, peringatan };
}
