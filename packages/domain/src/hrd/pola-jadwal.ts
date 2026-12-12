import type { AnggotaJadwal } from "./jadwal";

type PeranPola = "SPV" | "Wakil SPV" | "Kasir" | "Crew";
type ContohPola = readonly [PeranPola, string];

// Template_Pola dari Spec Jadwal SN-Sistem, kolom Senin sampai Minggu.
export const CONTOH_POLA: Record<number, readonly ContohPola[]> = {
  3: [
    ["SPV", "0011111"],
    ["Wakil SPV", "1110011"],
    ["Kasir", "1101111"],
  ],
  4: [
    ["SPV", "1111010"],
    ["Wakil SPV", "1011111"],
    ["Kasir", "1100111"],
    ["Crew", "0111101"],
  ],
  5: [
    ["SPV", "1110011"],
    ["Wakil SPV", "0011111"],
    ["Kasir", "1100111"],
    ["Crew", "0011111"],
    ["Crew", "1101011"],
  ],
  6: [
    ["SPV", "0011111"],
    ["Wakil SPV", "1100111"],
    ["Kasir", "1111001"],
    ["Crew", "0111110"],
    ["Crew", "1110011"],
    ["Crew", "1001111"],
  ],
  7: [
    ["SPV", "0011111"],
    ["Wakil SPV", "1100111"],
    ["Crew", "1111001"],
    ["Crew", "0111011"],
    ["Crew", "1100111"],
    ["Crew", "1001111"],
    ["Crew", "1010111"],
  ],
  8: [
    ["SPV", "0011111"],
    ["Wakil SPV", "1100111"],
    ["Crew", "1111001"],
    ["Crew", "0111110"],
    ["Crew", "1100111"],
    ["Crew", "1001111"],
    ["Crew", "0011111"],
    ["Crew", "1111001"],
  ],
  9: [
    ["SPV", "0011111"],
    ["Wakil SPV", "1100111"],
    ["Crew", "1111001"],
    ["Crew", "0111110"],
    ["Crew", "1100111"],
    ["Crew", "1001111"],
    ["Crew", "0011111"],
    ["Crew", "1111001"],
    ["Crew", "1110011"],
  ],
};

export function pakaiPolaJadwal(anggota: readonly AnggotaJadwal[], contoh: readonly ContohPola[]) {
  const jabatanKhusus = new Set(contoh.filter(([peran]) => peran !== "Crew").map(([peran]) => peran));
  const tersisa = [...contoh];
  const urutNama = anggota.map((orang, i) => ({ orang, i })).sort((a, b) =>
    a.orang.nama.localeCompare(b.orang.nama, "id") || a.i - b.i);
  const hasil = [...anggota];
  for (const { orang, i } of urutNama) {
    const jabatan = orang.jabatan as PeranPola;
    const peranPola = jabatanKhusus.has(jabatan) || jabatan === "SPV" || jabatan === "Wakil SPV" ? jabatan : "Crew";
    const posisi = tersisa.findIndex(([peran]) => peran === peranPola);
    if (posisi < 0) continue;
    const [[, pola]] = tersisa.splice(posisi, 1);
    hasil[i] = { ...orang, pola };
  }
  return hasil;
}
