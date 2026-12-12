import {
  hitungGajiCK, hitungGajiOutlet, type HasilGajiBulanan, type MasukanGajiBulanan,
} from "#domain/hrd/rumus-gaji";

export type {
  KomponenGajiBulanan, HasilGajiBulanan, MasukanGajiBulanan, HariGaji, SkemaGaji,
} from "#domain/hrd/rumus-gaji";

/** Jalankan di proses server setelah peran diperiksa dan data efektif dipilih. */
export function hitungGajiUntukRekap(masukan: MasukanGajiBulanan): HasilGajiBulanan {
  return masukan.karyawan.outlet_id === "00" ? hitungGajiCK(masukan) : hitungGajiOutlet(masukan);
}
