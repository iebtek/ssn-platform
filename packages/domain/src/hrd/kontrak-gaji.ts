import {
  hitungGajiCK, hitungGajiOutlet, type HasilGajiBulanan, type MasukanGajiBulanan,
} from "./rumus-gaji.ts";

export type {
  KomponenGajiBulanan, HasilGajiBulanan, MasukanGajiBulanan, HariGaji, SkemaGaji,
} from "./rumus-gaji.ts";

/** Jalankan di proses server setelah peran diperiksa dan data efektif dipilih. */
export function hitungGajiUntukRekap(masukan: MasukanGajiBulanan): HasilGajiBulanan {
  return masukan.karyawan.outlet_id === "00" ? hitungGajiCK(masukan) : hitungGajiOutlet(masukan);
}
