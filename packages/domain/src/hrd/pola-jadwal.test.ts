import { describe, expect, it } from "vitest";
import type { AnggotaJadwal } from "./jadwal";
import { CONTOH_POLA, pakaiPolaJadwal } from "./pola-jadwal";

const orang = (nama: string, jabatan: string): AnggotaJadwal => ({
  id: nama, nama, jabatan, outlet_asal: "01", jenis_kelamin: null, tampil: true, pola: "1111111",
});

describe("Template_Pola P49", () => {
  it("memuat tujuh ukuran dari Spec, dengan jumlah orang dan pola tujuh hari yang benar", () => {
    expect(Object.keys(CONTOH_POLA)).toEqual(["3", "4", "5", "6", "7", "8", "9"]);
    expect(Object.entries(CONTOH_POLA).every(([n, baris]) => baris.length === Number(n)
      && baris.every(([, pola]) => /^[01]{7}$/.test(pola)))).toBe(true);
    expect(CONTOH_POLA[3]).toEqual([["SPV", "0011111"], ["Wakil SPV", "1110011"], ["Kasir", "1101111"]]);
    expect(CONTOH_POLA[9].at(-1)).toEqual(["Crew", "1110011"]);
  });

  it("mencocokkan jabatan, mengurutkan Crew berdasarkan nama, dan mempertahankan posisi roster", () => {
    const anggota = [orang("Zeta", "Staff"), orang("Delta", "SPV"), orang("Alfa", "Kasir"), orang("Beta", "Staff")];
    const hasil = pakaiPolaJadwal(anggota, CONTOH_POLA[7]);
    expect(hasil.map(({ id }) => id)).toEqual(anggota.map(({ id }) => id));
    expect(hasil.map(({ pola }) => pola)).toEqual(["1100111", "0011111", "1111001", "0111011"]);
    expect(pakaiPolaJadwal([orang("Kasir Uji", "Kasir"), orang("Staff Uji", "Staff")], CONTOH_POLA[3])
      .map(({ pola }) => pola)).toEqual(["1101111", "1111111"]);
  });
});
