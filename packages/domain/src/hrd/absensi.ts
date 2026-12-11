import { hariTahanLogistik, jamKeMenit } from "#domain/logistik";

export type JenisAbsen = "masuk" | "pulang";
export type AlasanCepat = "Sakit" | "Izin";
export type StatusLokasi = "dalam_radius" | "luar_radius" | "gps_gagal" | "titik_belum_ada";

export function aksiAbsen(masuk: boolean, pulang: boolean): JenisAbsen | null {
  if (pulang) return null;
  return masuk ? "pulang" : "masuk";
}

export function bolehAbsenkan(pelaku: { outlet_id: string; aktif: boolean }, subjek: typeof pelaku) {
  return pelaku.aktif && subjek.aktif && pelaku.outlet_id === subjek.outlet_id;
}

export function lokasiAbsen(jarak: number | null, radius: number | null): StatusLokasi {
  if (radius === null) return "titik_belum_ada";
  if (jarak === null) return "gps_gagal";
  return jarak > radius + 0.0000001 ? "luar_radius" : "dalam_radius";
}

export function perluAlasanCepat(jenis: JenisAbsen, pukul: string, akhir: string, batas: number) {
  const sekarang = jamKeMenit(pukul);
  const normal = jamKeMenit(akhir);
  return jenis === "pulang" && sekarang !== null && normal !== null && sekarang < normal - batas;
}

export function kebutuhanAbsen({
  jenis, masuk, pulang, lokasi, cepat, foto, wakil, pengumuman, alasanLokasi, alasanWakil, sebabCepat, alasanCepat,
}: {
  jenis: JenisAbsen; masuk: boolean; pulang: boolean; lokasi: StatusLokasi;
  cepat: boolean; foto: boolean; wakil: boolean; pengumuman: boolean;
  alasanLokasi: string; alasanWakil: string; sebabCepat: AlasanCepat | ""; alasanCepat: string;
}) {
  return {
    urutan: aksiAbsen(masuk, pulang) !== jenis,
    tertahan: jenis === "pulang" && pengumuman,
    foto: !foto,
    lokasi: lokasi !== "dalam_radius" && !alasanLokasi.trim(),
    wakil: wakil && !alasanWakil.trim(),
    cepat: cepat && (!sebabCepat || (sebabCepat === "Izin" && alasanCepat.trim().length < 3)),
  };
}

export function waktuKejadianAbsen(server: number, offline: boolean, perangkat: number) {
  if (!offline) return server;
  if (!Number.isFinite(perangkat) || perangkat <= 0 || server - perangkat > hariTahanLogistik) return null;
  return Math.min(server, perangkat);
}
