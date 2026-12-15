import { db } from "@ssn/db";
import { cekGalatKantorPusat } from "../akses-absensi";
import { hitungJamAbsen, type JamKerjaAbsen } from "../../../../../packages/domain/src/hrd/jam-absen";
import type { HariBanding } from "../../../../../packages/domain/src/hrd/pengajuan";

export type BarisAbsen = HariBanding & {
  masuk: string | null;
  pulang: string | null;
  jadwal: "masuk" | "libur" | null;
  perlu_dicek: boolean;
  jam: JamKerjaAbsen | null;
  atribut: string[];
  izin_hari: "sakit" | "pribadi" | null;
  izin_sebagian: { masuk: string; pulang: string } | null;
  sebab_cepat: "Sakit" | "Izin" | null;
  lembur: boolean;
};

export type KalenderAbsen = { bulan: string; hari_ini: string; pilihan_bulan: string[]; baris: BarisAbsen[] };

export async function riwayatAbsen(bulan?: string, periksaHO = false) {
  const { data, error } = await db().rpc("hrd_riwayat_absen", bulan ? { bulan } : {});
  await cekGalatKantorPusat(error, periksaHO);
  if (error) throw new Error(error.code === "P0001" ? error.message : "Riwayat absen belum bisa dimuat.");
  return data as KalenderAbsen;
}

export function angkaHari(baris: BarisAbsen) {
  const disetujui = (rincian: HariBanding["banding"][number]["rincian"]) =>
    baris.banding.some((a) => a.status === "Disetujui" && a.rincian === rincian);
  const bandingTelat = disetujui("telat");
  const lupa = disetujui("lupa_absen");
  const penolakan = disetujui("penolakan_absen");
  const hitungan = baris.jam && hitungJamAbsen({
    jam: baris.jam, masuk: baris.masuk, pulang: baris.pulang,
    izinSebagian: baris.izin_sebagian ?? undefined, lemburDisetujui: baris.lembur,
    banding: lupa ? "lupa_absen" : penolakan ? "penolakan" : undefined, bandingTelat,
    periksaTertunda: baris.perlu_dicek && !baris.penolakan, ditolak: !!baris.penolakan && !penolakan,
  });
  return { hitungan, bandingTelat, penolakan };
}
