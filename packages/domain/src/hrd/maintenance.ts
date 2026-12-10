export const tingkatMaintenance = ["Ringan", "Sedang", "Berat", "Di luar kategori"] as const;
export const pelaksanaMaintenance = ["Sendiri", "Vendor"] as const;
export type TingkatMaintenance = typeof tingkatMaintenance[number];
export type PelaksanaMaintenance = typeof pelaksanaMaintenance[number];
export type KoreksiMaintenance = "Selesai" | "Belum selesai" | "Dikecualikan";
export type StatusMaintenance = "Perlu validasi" | "Belum dikerjakan" | "Ditangani" |
  "Perlu verifikasi" | "Belum sesuai" | "Terverifikasi" | KoreksiMaintenance;

export type TarifMaintenance = Record<Exclude<TingkatMaintenance, "Di luar kategori">, Record<PelaksanaMaintenance, number>>;

export function nominalMaintenance(tingkat: TingkatMaintenance, pelaksana: PelaksanaMaintenance, tarif: TarifMaintenance,
  manual: number | null, catatan: string) {
  if (manual !== null) {
    return Number.isSafeInteger(manual) && manual >= 0 && catatan.trim() ? manual : null;
  }
  return tingkat === "Di luar kategori" ? null : tarif[tingkat][pelaksana];
}

export type FaktaMaintenance = {
  validasi: "Valid" | "Tidak valid" | "Dobel" | null;
  koreksi: KoreksiMaintenance | null;
  mulai: string | null;
  selesai: string | null;
  verifikasi: "Sesuai" | "Belum sesuai" | null;
  jatuh_tempo: string | null;
  nominal: number | null;
};

export function statusMaintenance(r: FaktaMaintenance): StatusMaintenance {
  if (r.koreksi) return r.koreksi;
  if (!r.validasi) return "Perlu validasi";
  if (r.validasi !== "Valid") return "Dikecualikan";
  if (r.verifikasi === "Sesuai") return "Terverifikasi";
  if (r.verifikasi === "Belum sesuai") return "Belum sesuai";
  if (r.selesai) return "Perlu verifikasi";
  return r.mulai ? "Ditangani" : "Belum dikerjakan";
}

export function selesaiMaintenance(r: FaktaMaintenance) {
  const status = statusMaintenance(r);
  return status === "Terverifikasi" || status === "Selesai";
}

export function lewatSlaMaintenance(r: FaktaMaintenance, sekarang: number) {
  if (!r.jatuh_tempo || statusMaintenance(r) === "Dikecualikan") return false;
  if (selesaiMaintenance(r) && !r.selesai) return false;
  const akhir = r.selesai && statusMaintenance(r) !== "Belum sesuai" && statusMaintenance(r) !== "Belum selesai"
    ? Date.parse(r.selesai) : sekarang;
  return akhir > Date.parse(r.jatuh_tempo);
}

export function tunjanganMaintenance(r: FaktaMaintenance) {
  return selesaiMaintenance(r) && r.selesai && r.jatuh_tempo &&
    Date.parse(r.selesai) <= Date.parse(r.jatuh_tempo) ? r.nominal ?? 0 : 0;
}

export function bulanSlaMaintenance(jatuhTempo: string) {
  return new Date(Date.parse(jatuhTempo) + 7 * 3_600_000).toISOString().slice(0, 7);
}

export function rekapMaintenance(rows: readonly FaktaMaintenance[], bulan: string, bulanKini: string,
  maksPokok: number, pembulatan: number) {
  const dinilai = rows.filter((r) => r.validasi === "Valid" && r.nominal !== null && r.jatuh_tempo &&
    statusMaintenance(r) !== "Dikecualikan" && bulanSlaMaintenance(r.jatuh_tempo) === bulan);
  const selesai = dinilai.filter(selesaiMaintenance).length;
  const menunggu = dinilai.filter((r) => statusMaintenance(r) === "Perlu verifikasi").length;
  const skor = dinilai.length ? selesai / dinilai.length : null;
  return {
    dinilai: dinilai.length, selesai, menunggu, skor,
    status: menunggu ? "Menunggu verifikasi" : !dinilai.length ? "Tidak ada laporan"
      : bulan >= bulanKini ? "Berjalan" : "Menunggu final",
    pokok: skor === null ? 0 : Math.round(skor * maksPokok / pembulatan) * pembulatan,
    tunjangan: dinilai.reduce((jumlah, r) => jumlah + tunjanganMaintenance(r), 0),
  };
}
