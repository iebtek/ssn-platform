import { describe, expect, it } from "vitest";
import { bagiPerOutlet, bagianAktual, maksimumRupiah, penyesuaianKosong, penyesuaianTerisi, perluCatatan, rupiahValid } from "./penyesuaian-gaji";

const anggota = (id: string, hari: number, berhakReward = true) => ({ id, hari, berhakReward });

describe("P55 · Bagi per Outlet", () => {
  it("mengalokasikan ke pecahan terbesar dan memakai urutan ID saat seri", () => {
    const hasil = bagiPerOutlet("selisih_stok", 5, [anggota("C", 2), anggota("B", 1), anggota("A", 1), anggota("D", 0)]);
    expect(hasil).toEqual([
      { id: "C", nominal: 3 }, { id: "B", nominal: 1 }, { id: "A", nominal: 1 }, { id: "D", nominal: 0 },
    ]);
    expect(bagiPerOutlet("selisih_stok", 1, [anggota("B", 1), anggota("A", 1)])).toEqual([
      { id: "B", nominal: 0 }, { id: "A", nominal: 1 },
    ]);
  });

  it("menangani tim kosong atau tanpa hari masuk", () => {
    expect(bagiPerOutlet("selisih_stok", 4000, [])).toEqual([]);
    expect(bagiPerOutlet("selisih_stok", 4000, [anggota("A", 0)])).toEqual([{ id: "A", nominal: 0 }]);
  });

  it("menyaring skema yang tidak berhak hanya untuk Reward", () => {
    const tim = [anggota("A", 1, false), anggota("B", 1)];
    expect(bagiPerOutlet("reward_checkpoint", 1000, tim)).toEqual([{ id: "B", nominal: 1000 }]);
    expect(bagiPerOutlet("selisih_stok", 1000, tim)).toEqual([
      { id: "A", nominal: 500 }, { id: "B", nominal: 500 },
    ]);
  });

  it("mempertahankan edit manual termasuk nol tanpa mengubah hitungan awal", () => {
    const bagian = bagiPerOutlet("selisih_stok", 1200, [anggota("A", 2), anggota("B", 1)]);
    expect(bagianAktual(bagian, { A: 0, B: 600 })).toEqual([{ id: "A", nominal: 0 }, { id: "B", nominal: 600 }]);
    expect(bagianAktual(bagian, {})).toEqual([{ id: "A", nominal: 800 }, { id: "B", nominal: 400 }]);
  });

  it("menjaga batas nominal dan ketepatan rupiah utuh", () => {
    expect(rupiahValid(maksimumRupiah)).toBe(true);
    expect(rupiahValid(maksimumRupiah + 1)).toBe(false);
    expect(rupiahValid(0.5)).toBe(false);
    expect(() => bagiPerOutlet("reward_checkpoint", -1, [])).toThrow(RangeError);
    expect(bagiPerOutlet("reward_checkpoint", maksimumRupiah, [anggota("A", 31)]))
      .toEqual([{ id: "A", nominal: maksimumRupiah }]);
  });

  it("mewajibkan catatan untuk Bonus dan Potongan lain", () => {
    expect(perluCatatan({ ...penyesuaianKosong, bonus: 1, catatan: "  " })).toBe(true);
    expect(perluCatatan({ ...penyesuaianKosong, potongan_lain: 1 })).toBe(true);
    expect(perluCatatan({ ...penyesuaianKosong, bonus: 1, catatan: "Alasan uji" })).toBe(false);
    expect(perluCatatan({ ...penyesuaianKosong, reward_checkpoint: 1, selisih_stok: 1 })).toBe(false);
    expect(penyesuaianTerisi({ ...penyesuaianKosong, catatan: "Alasan uji" })).toBe(true);
    expect(penyesuaianTerisi(penyesuaianKosong)).toBe(false);
  });
});
