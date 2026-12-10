export const labelJenisPengajuan = { izin: "Perizinan", banding: "Banding", kompensasi: "Kompensasi" } as const;
export type JenisPengajuan = keyof typeof labelJenisPengajuan;

export const rincianPengajuan = {
  tidak_masuk: "Tidak masuk",
  masuk_sebagian: "Masuk sebagian",
  lembur: "Lembur",
  lupa_absen: "Tidak absen / lupa absen",
  telat: "Telat",
  tidak_hadir: "1 orang tidak masuk",
} as const;

const hariMs = 86_400_000;
function hari(tanggal: string) {
  const waktu = /^\d{4}-\d{2}-\d{2}$/.test(tanggal) ? Date.parse(tanggal + "T00:00:00Z") : NaN;
  return Number.isFinite(waktu) && new Date(waktu).toISOString().slice(0, 10) === tanggal ? waktu : NaN;
}

export function tanggalPengajuan(tanggal: string, sampai = tanggal) {
  const awal = hari(tanggal), akhir = hari(sampai);
  if (!Number.isFinite(awal) || !Number.isFinite(akhir) || akhir < awal) return [];
  return Array.from({ length: (akhir - awal) / hariMs + 1 }, (_, i) =>
    new Date(awal + i * hariMs).toISOString().slice(0, 10));
}

export function aturanIzin({
  tanggal, hariIni, sebab, adaBukti, sakitSebelumnya, kuota, batasSesudah, batasMendadak,
}: {
  tanggal: string; hariIni: string; sebab: "sakit" | "pribadi"; adaBukti: boolean;
  sakitSebelumnya: number; kuota: number; batasSesudah: number; batasMendadak: number;
}) {
  const selisih = (hari(tanggal) - hari(hariIni)) / hariMs;
  if (!Number.isFinite(selisih)) return { galat: "Tanggal izin tidak valid." };
  if (selisih < -batasSesudah) return { galat: "Tanggal izin melewati batas kirim." };
  if (sebab === "sakit") {
    const urutan = sakitSebelumnya + 1;
    return { urutan, galat: urutan > kuota && !adaBukti ? "Bukti sakit wajib setelah kuota tanpa bukti habis." : null };
  }
  return { mendadak: selisih < batasMendadak, selisih, galat: null };
}

export function jamMasukSebagianSah(masuk: string, pulang: string) {
  const jam = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  return jam.test(masuk) && jam.test(pulang) && pulang > masuk;
}

export function bandingTerlambat(dikirim: Date, tenggat: string | null) {
  return tenggat !== null && dikirim.getTime() > Date.parse(tenggat);
}

export function pemeriksaanKompensasi({
  jabatan, pengaju, outlet, absen, outletAbsen, tanggal, hariIni,
}: { jabatan: string; pengaju: string; outlet: string; absen: string; outletAbsen: string; tanggal: string; hariIni: string }) {
  if (jabatan !== "SPV" && jabatan !== "Wakil SPV") return "Kompensasi hanya untuk SPV atau Wakil SPV.";
  if (!absen || pengaju === absen || outlet !== outletAbsen) return "Pilih karyawan lain dari outlet yang sama.";
  if (!Number.isFinite(hari(tanggal)) || tanggal > hariIni) return "Tanggal kompensasi tidak boleh di masa depan.";
  return null;
}
