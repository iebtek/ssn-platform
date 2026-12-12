import { jamKeMenit } from "#domain/logistik";

export type JamKerjaAbsen = {
  berlaku_mulai: string;
  jam_masuk: string;
  jam_pulang: string;
  toleransi_telat_menit: number;
  batas_pulang_cepat_menit: number;
  mode_lembur: "per_hari" | "per_jam";
};

type HitunganAbsen = {
  jam: JamKerjaAbsen;
  masuk: string | null;
  pulang: string | null;
  durasiOutletMenit?: number;
  izinSebagian?: { masuk: string; pulang: string };
  lemburDisetujui?: boolean;
  banding?: "lupa_absen" | "telat" | "penolakan" | null;
  bandingTelat?: boolean;
  periksaTertunda?: boolean;
  ditolak?: boolean;
  ambangTelatBerat?: number;
  batasJam?: number;
  ambangBulatJam?: number;
  dasarJam?: "aktual" | "standar";
};

export function jamKerjaPadaTanggal<T extends JamKerjaAbsen>(versi: readonly T[], tanggal: string) {
  return versi.reduce<T | null>((terpilih, aturan) =>
    aturan.berlaku_mulai <= tanggal && (!terpilih || aturan.berlaku_mulai > terpilih.berlaku_mulai)
      ? aturan : terpilih, null);
}

function detik(jam: string | null) {
  if (!jam) return null;
  const bagian = /^(\d{2}:\d{2})(?::([0-5]\d(?:\.\d+)?))?$/.exec(jam);
  const menit = bagian ? jamKeMenit(bagian[1]) : null;
  return menit === null ? null : menit * 60 + Number(bagian?.[2] ?? 0);
}

export function hitungJamAbsen({
  jam, masuk, pulang, durasiOutletMenit, izinSebagian, lemburDisetujui = false, banding, bandingTelat = banding === "telat",
  periksaTertunda = false, ditolak = false, ambangTelatBerat = 20,
  batasJam = 12, ambangBulatJam = 11.5, dasarJam = "aktual",
}: HitunganAbsen) {
  const awal = detik(masuk);
  const akhir = detik(pulang);
  const awalNormal = detik(izinSebagian?.masuk ?? jam.jam_masuk);
  const akhirNormal = detik(jam.jam_pulang);
  const akhirUntukStatus = detik(izinSebagian?.pulang ?? jam.jam_pulang);
  let aktual = awal !== null && akhir !== null && akhir > awal ? akhir - awal : null;
  if (jam.mode_lembur === "per_hari" && awal !== null && akhir !== null
    && durasiOutletMenit !== undefined && durasiOutletMenit > 0 && Number.isFinite(durasiOutletMenit)) {
    aktual = durasiOutletMenit * 60;
  }
  const telatTampilan = awal === null || awalNormal === null ? 0 : Math.max(0, Math.round((awal - awalNormal) / 60));
  const pulangCepat = akhir !== null && akhirUntukStatus !== null
    && Math.floor(akhir / 60) < Math.floor(akhirUntukStatus / 60) - jam.batas_pulang_cepat_menit;
  const koreksiKosong = banding === "lupa_absen";
  const hadir = (!periksaTertunda && (!ditolak || banding === "penolakan") && (aktual !== null || koreksiKosong));
  const telatGaji = hadir && !koreksiKosong && !bandingTelat && telatTampilan > jam.toleransi_telat_menit
    ? telatTampilan : 0;
  const hasil = {
    hadir,
    menitAktual: aktual === null ? null : Math.floor(aktual / 60),
    menitTelat: telatTampilan > jam.toleransi_telat_menit ? telatTampilan : 0,
    menitTelatGaji: telatGaji,
    telatBerat: telatGaji > ambangTelatBerat,
    pulangCepat,
    jamDihitung: 0,
    hariLembur: 0,
    menitLembur: 0,
  };
  if (!hadir || awalNormal === null || akhirNormal === null || akhirNormal <= awalNormal) return hasil;

  if (jam.mode_lembur === "per_hari") {
    const jamAktual = (hasil.menitAktual ?? 0) / 60;
    const pakaiStandar = koreksiKosong || (dasarJam === "standar" && !izinSebagian && !lemburDisetujui);
    hasil.jamDihitung = pakaiStandar || jamAktual >= ambangBulatJam ? batasJam : Math.min(jamAktual, batasJam);
    hasil.hariLembur = Number(lemburDisetujui);
    return hasil;
  }

  const reguler = (akhirNormal - awalNormal) / 3600;
  if (koreksiKosong || awal === null || akhir === null) {
    hasil.jamDihitung = Math.min(reguler, batasJam);
    return hasil;
  }
  const awalLembur = akhirNormal + Math.max(0, awal - awalNormal);
  const jamReguler = Math.max(0, Math.min(akhir, awalLembur) - Math.max(awal, awalNormal)) / 3600;
  hasil.jamDihitung = Math.round(Math.min(batasJam, jamReguler) * 10000) / 10000;
  // CK menghitung lembur dari jam pulang efektif pada Sheet, termasuk hari tanpa pengajuan lembur.
  hasil.menitLembur = Math.max(0, Math.min(Math.round((akhir - awalLembur) / 60), Math.round((batasJam - reguler) * 60)));
  return hasil;
}
