import { describe, expect, test } from "vitest";
import { bolehTutupGaji, kelayakanGaji, langkahGaji, periodeGaji, skemaGajiPeriode, statusGaji } from "./periode-gaji";

const desember = periodeGaji("2026-12-01");
const warga = { outlet_id: "01", tampil_di_web: true, wajib_absen: true,
  tanggal_tercatat: "2026-11-01", tanggal_keluar: null, absenSahTerakhir: null };

describe("P54 · periode gaji", () => {
  test("memakai bulan kalender dan tenggat WIB, termasuk lintas tahun", () => {
    expect(desember).toMatchObject({
      akhir: "2026-12-31", berikutnya: "2027-01-01", tf1: "2027-01-05", tf2: "2027-01-15",
      batasBanding: "2027-01-02T23:59:00+07:00", anjuranTutup: "2027-01-16",
    });
    expect(periodeGaji("2028-02-01").akhir).toBe("2028-02-29");
    for (const keliru of ["2026-01", "2026-02-20", "2026-99-01", "0000-01-01", "9999-12-01"]) {
      expect(() => periodeGaji(keliru)).toThrow();
    }
    const akhirBanding = new Date("2027-01-02T16:59:59Z");
    const lewatBanding = new Date("2027-01-02T17:00:00Z");
    expect(langkahGaji(desember, akhirBanding, false, false, false)).toBe(0);
    expect(langkahGaji(desember, lewatBanding, false, false, false)).toBe(1);
    expect(langkahGaji(desember, lewatBanding, false, true, false)).toBe(2);
    expect(langkahGaji(desember, lewatBanding, false, true, true)).toBe(3);
    expect(langkahGaji(desember, lewatBanding, true, false, false)).toBe(4);
  });

  test("penutupan manual mengizinkan tiga peran tepat setelah batas banding WIB", () => {
    const batas = new Date(desember.bandingDitutup);
    const sebelum = new Date(batas.getTime() - 1);
    for (const peran of ["owner", "manager", "hrd"]) {
      expect(bolehTutupGaji(peran, desember, sebelum, false)).toBe(false);
      expect(bolehTutupGaji(peran, desember, batas, false)).toBe(true);
    }
    expect(bolehTutupGaji("finance", desember, batas, false)).toBe(false);
    expect(bolehTutupGaji("owner", desember, sebelum, false)).toBe(false);
    expect(bolehTutupGaji("owner", desember, batas, true)).toBe(false);
  });

  test("kelayakan lama dan cakupan Tidak tampil keputusan 64", () => {
    const akhir = "2026-12-20";
    expect(kelayakanGaji(warga, desember, akhir)).toEqual({ masukRekap: false, tidakTampil: true });
    expect(kelayakanGaji(warga, desember, null)).toEqual({ masukRekap: true, tidakTampil: false });
    expect(kelayakanGaji({ ...warga, wajib_absen: false }, desember, akhir)).toEqual({ masukRekap: true, tidakTampil: false });
    expect(kelayakanGaji({ ...warga, tanggal_tercatat: "2026-12-23" }, desember, akhir)).toEqual({ masukRekap: false, tidakTampil: false });
    expect(kelayakanGaji({ ...warga, tanggal_keluar: "2026-11-30" }, desember, null)).toEqual({ masukRekap: false, tidakTampil: false });
    const hadir = { ...warga, tampil_di_web: false, absenSahTerakhir: akhir };
    expect(kelayakanGaji(hadir, desember, akhir)).toEqual({ masukRekap: true, tidakTampil: false });
    expect(kelayakanGaji({ ...hadir, outlet_id: "HO" }, desember, akhir)).toEqual({ masukRekap: false, tidakTampil: false });
  });

  test("status menunggu didahulukan dan sumber belum ada ditandai", () => {
    const dibayar = { status: "dibayar" } as const;
    expect(statusGaji(null, null)).toBe("belum_tersedia");
    expect(statusGaji({ status: "belum_dibayar" }, null)).toBe("belum_dibayar");
    expect(statusGaji(dibayar, null)).toBe("tf1");
    expect(statusGaji(dibayar, { status: "menunggu", sebab: "Perlu diperiksa" })).toBe("menunggu");
    expect(statusGaji(dibayar, dibayar)).toBe("lengkap");
  });

  test("skema mengikuti bulan kalender dan data resign yang tercatat", () => {
    const biasa = { tanggal_tercatat: "2026-01-31", tanggal_keluar: null, jenis_resign: null, skema_manual: null };
    expect(skemaGajiPeriode(biasa, "2026-03-31")).toBe("probation");
    expect(skemaGajiPeriode(biasa, "2026-04-30")).toBe("normal");
    expect(skemaGajiPeriode({ ...biasa, tanggal_keluar: "2026-02-28", jenis_resign: "mendadak" }, "2026-02-28"))
      .toBe("resign_mendadak_sampai_sebulan");
    expect(skemaGajiPeriode({ ...biasa, skema_manual: "Resign mendadak ≤1 bulan (50%)" }, "2026-02-28"))
      .toBe("resign_mendadak_sampai_sebulan");
    expect(skemaGajiPeriode({ ...biasa, tanggal_keluar: "2026-02-01" }, "2026-02-28")).toBeNull();
  });
});
