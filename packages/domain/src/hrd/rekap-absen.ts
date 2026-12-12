import { hitungJamAbsen, type JamKerjaAbsen } from "#domain/hrd/jam-absen";
import type { HariBanding } from "#domain/hrd/pengajuan";

export const labelTemuanAbsen = {
  di_luar_jadwal: "Di luar jadwal",
  luar_radius: "Luar radius",
  gps_gagal: "GPS gagal",
  jam_tidak_wajar: "Jam tidak wajar",
} as const;
export type TemuanAbsen = keyof typeof labelTemuanAbsen;

export type HariRekapAbsen = Pick<HariBanding, "tanggal" | "bagian_kosong" | "penolakan" | "banding"> & {
  masuk: string | null;
  pulang: string | null;
  jadwal: "masuk" | "libur" | null;
  perlu_dicek: boolean;
  jam: JamKerjaAbsen | null;
  izin_hari: "sakit" | "pribadi" | null;
  izin_sebagian: { masuk: string; pulang: string } | null;
  lembur: boolean;
};

export function nilaiHariAbsen(hari: HariRekapAbsen) {
  const banding = new Set(hari.banding.filter((a) => a.status === "Disetujui").map((a) => a.rincian));
  const hitungan = hari.jam && hitungJamAbsen({
    jam: hari.jam, masuk: hari.masuk, pulang: hari.pulang,
    izinSebagian: hari.izin_sebagian ?? undefined, lemburDisetujui: hari.lembur,
    banding: banding.has("lupa_absen") ? "lupa_absen" : undefined, bandingTelat: banding.has("telat"),
    periksaTertunda: hari.perlu_dicek, ditolak: hari.penolakan !== null,
  });
  const hadir = Boolean(hitungan?.hadir);
  // Penolakan di kalender sudah menyisakan keputusan yang masih berlaku dari server.
  return {
    hadir,
    telat: hadir ? hitungan?.menitTelatGaji ?? 0 : 0,
    pulangCepat: hadir && Boolean(hitungan?.pulangCepat),
    lembur: hadir && (hari.lembur || Boolean(hitungan?.menitLembur)),
    menit: hadir ? Math.round((hitungan?.jamDihitung ?? 0) * 60) : 0,
    alpa: !hadir && hari.bagian_kosong === "keduanya",
    izin: !hadir && hari.izin_hari === "pribadi",
    sakit: !hadir && hari.izin_hari === "sakit",
    libur: !hadir && hari.jadwal === "libur" && !hari.masuk && !hari.pulang && !hari.izin_hari,
    perluDicek: hari.perlu_dicek,
  };
}

export function ringkasBulanAbsen(hari: readonly HariRekapAbsen[], bulan: string, sampai: string) {
  const tanggal = new Set<string>();
  const rekap = { hadir: 0, telat: 0, menitTelat: 0, alpa: 0, izin: 0, sakit: 0, libur: 0, menit: 0, perluDicek: 0 };
  for (const baris of hari) {
    if (baris.tanggal.slice(0, 7) !== bulan || baris.tanggal > sampai || tanggal.has(baris.tanggal)) continue;
    tanggal.add(baris.tanggal);
    const nilai = nilaiHariAbsen(baris);
    rekap.hadir += Number(nilai.hadir);
    rekap.telat += Number(nilai.telat > 0);
    rekap.menitTelat += nilai.telat;
    rekap.alpa += Number(nilai.alpa);
    rekap.izin += Number(nilai.izin);
    rekap.sakit += Number(nilai.sakit);
    rekap.libur += Number(nilai.libur);
    rekap.menit += nilai.menit;
    rekap.perluDicek += Number(nilai.perluDicek);
  }
  return rekap;
}
