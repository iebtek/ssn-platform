export const jenisResign = [
  { value: "baik-baik", label: "Resign baik-baik" },
  { value: "mendadak", label: "Resign mendadak" },
  { value: "dikeluarkan", label: "Dikeluarkan" },
] as const;

export type JenisResign = (typeof jenisResign)[number]["value"];

export function pratinjauResign(jenis: JenisResign, bergabung?: string | null, keluar?: string) {
  const awal = new Date(bergabung ? bergabung + "T00:00:00Z" : NaN);
  const akhir = new Date(keluar ? keluar + "T00:00:00Z" : NaN);
  const hari = (akhir.getTime() - awal.getTime()) / 86400000;
  const persentase = () => {
    if (jenis === "baik-baik") return 100;
    if (jenis === "dikeluarkan") return 50;
    if (!Number.isFinite(hari) || hari < 0) return null;
    if (hari < 7) return 0;
    const tahun = awal.getUTCFullYear(), bulan = awal.getUTCMonth();
    const hariAkhirBulan = new Date(Date.UTC(tahun, bulan + 2, 0)).getUTCDate();
    const batas = Date.UTC(tahun, bulan + 1, Math.min(awal.getUTCDate(), hariAkhirBulan));
    return akhir.getTime() <= batas ? 50 : 75;
  };
  return { persen: persentase(), hari: Number.isFinite(hari) && hari >= 0 ? hari : null,
    transfer1Normal: jenis === "baik-baik", tunjanganNormal: jenis === "baik-baik" };
}
