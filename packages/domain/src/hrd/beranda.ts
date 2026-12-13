export type AbsensiOutletHari = {
  versi: number | null;
  anggota_jadwal: number;
  terjadwal: number;
  belum: number;
  lokasi: number;
  belum_jam_masuk: boolean;
};

export function statusAbsensiOutlet(data: AbsensiOutletHari) {
  const kondisi = !data.versi || data.anggota_jadwal === 0 ? "Belum ada jadwal"
    : data.terjadwal === 0 ? "Semua libur"
    : data.belum_jam_masuk ? "Belum waktunya"
    : data.belum > 0 ? "Menunggu" : "Lengkap";
  return { status: data.lokasi > 0 ? "Perlu dicek" : kondisi, kondisi };
}
