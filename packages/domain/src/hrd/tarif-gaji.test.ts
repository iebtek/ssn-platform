import { describe, expect, it } from "vitest";
import { nominalLemburGaji, tarifGajiBerlaku, tarifKaryawanKosong, type TarifUmumGaji } from "./tarif-gaji";

const umum: TarifUmumGaji = {
  outlet: { tarif_jam: 4100, transport_harian: 4200, uang_makan_harian: 10200, lembur_harian: 10400,
    tunjangan_spv: 252000, tunjangan_wakil_spv: 152000, denda_atribut: 5200 },
  ck: { tarif_jam: 5100, transport_harian: 7600, lembur_jam: 6502 },
};

describe("tarif gaji yang berlaku", () => {
  it.each([["SPV", 252000], ["Wakil SPV", 152000], ["Staff", 0]])(
    "memakai nominal standar jabatan %s untuk Team Outlet", (jabatan, nominal) => {
      const tarif = tarifGajiBerlaku(umum, tarifKaryawanKosong, { outlet_id: "01", jabatan });
      expect(tarif).toMatchObject({
        tarif_jam: 4100, transport_harian: 4200, uang_makan_harian: 10200,
        denda_atribut: 5200, tunjangan_jabatan: nominal, label_tunjangan: null,
        loyalitas: 0, setor_tunai: 0, lembur_jam_ck: null,
      });
      expect(nominalLemburGaji(tarif, 2, 15)).toBe(20800);
    },
  );

  it("membedakan override Rp0 dari kolom yang dikosongkan", () => {
    const orang = { outlet_id: "02", jabatan: "SPV" };
    const nol = tarifGajiBerlaku(umum, { ...tarifKaryawanKosong, tarif_jam_khusus: 0, tunjangan_khusus: 0 }, orang);
    const kosong = tarifGajiBerlaku(umum, tarifKaryawanKosong, orang);
    expect([nol.tarif_jam, nol.tunjangan_jabatan]).toEqual([0, 0]);
    expect([kosong.tarif_jam, kosong.tunjangan_jabatan]).toEqual([4100, 252000]);
  });

  it.each([["SPV", 252000], ["Wakil SPV", 152000]])(
    "membawa label bebas %s saat tunjangan memakai standar", (jabatan, nominal) => {
      const profil = { outlet_id: "01", jabatan };
      const khusus = { ...tarifKaryawanKosong, label_tunjangan: "Pimpinan uji" };
      const tarif = tarifGajiBerlaku(umum, khusus, profil);
      expect(tarif).toMatchObject({ tunjangan_jabatan: nominal, label_tunjangan: "Pimpinan uji" });
      const overrideNol = tarifGajiBerlaku(umum, { ...khusus, tunjangan_khusus: 0 }, profil);
      expect(overrideNol).toMatchObject({ tunjangan_jabatan: 0, label_tunjangan: "Pimpinan uji" });
    },
  );

  it("membawa label bebas CK serta mengecualikan tarif standar yang tidak berlaku", () => {
    const orang = { outlet_id: "00", jabatan: "SPV" };
    const tarif = tarifGajiBerlaku(umum, {
      tunjangan_khusus: 147000, label_tunjangan: "Koordinator uji", loyalitas: 42000,
      setor_tunai_tetap: 32000, tarif_jam_khusus: 4750,
    }, orang);
    expect(tarif).toMatchObject({
      tunjangan_jabatan: 147000, label_tunjangan: "Koordinator uji", loyalitas: 42000, setor_tunai: 32000,
      tarif_jam: 4750, transport_harian: 7600, uang_makan_harian: null, denda_atribut: null,
    });
    const kosong = tarifGajiBerlaku(umum, { ...tarifKaryawanKosong, label_tunjangan: "Koordinator uji" }, orang);
    expect(kosong).toMatchObject({ tarif_jam: 5100, tunjangan_jabatan: 0, label_tunjangan: null });
  });

  it("menjumlahkan lembur harian yang disetujui dan rupiah dari menit CK seperti kolom Z", () => {
    const tarif = tarifGajiBerlaku(umum, tarifKaryawanKosong, { outlet_id: "00", jabatan: "Staff" });
    expect(nominalLemburGaji(tarif, 1, 15)).toBe(12026);
    expect(nominalLemburGaji(tarif, 0, 16)).toBe(1734);
    expect(nominalLemburGaji(tarif, 1, 0)).toBe(10400);
  });
});
