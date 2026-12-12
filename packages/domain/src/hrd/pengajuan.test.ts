import { describe, expect, it } from "vitest";
import { aturanIzin, opsiBandingHari, jamMasukSebagianSah, pemeriksaanKompensasi, tanggalPengajuan } from "./pengajuan";

describe("Pengajuan M2", () => {
  const izin = { tanggal: "2026-12-10", hariIni: "2026-12-11", sebab: "sakit" as const,
    adaBukti: false, sakitSebelumnya: 1, kuota: 2, batasSesudah: 1, batasMendadak: 3 };
  it("memecah rentang lintas bulan dan menolak tanggal kalender yang salah", () => {
    expect(tanggalPengajuan("2026-11-30", "2026-12-02")).toEqual(["2026-11-30", "2026-12-01", "2026-12-02"]);
    expect(tanggalPengajuan("2026-02-30")).toEqual([]);
    expect(tanggalPengajuan("2026-12-03", "2026-12-02")).toEqual([]);
  });
  it("menerima sakit H+1, menolak H+2, meminta foto mulai hari ketiga", () => {
    expect(aturanIzin(izin)).toMatchObject({ urutan: 2, galat: null });
    expect(aturanIzin({ ...izin, hariIni: "2026-12-12" }).galat).toBeTruthy();
    expect(aturanIzin({ ...izin, sakitSebelumnya: 2 }).galat).toBeTruthy();
    expect(aturanIzin({ ...izin, sakitSebelumnya: 2, adaBukti: true }).galat).toBeNull();
    expect(aturanIzin({ ...izin, sakitSebelumnya: 0 }).galat).toBeNull();
  });
  it("memberi penanda mendadak dan tetap menerapkan batas H+1", () => {
    expect(aturanIzin({ ...izin, sebab: "pribadi", hariIni: "2026-12-09" })).toMatchObject({ mendadak: true, selisih: 1, galat: null });
    expect(aturanIzin({ ...izin, sebab: "pribadi", hariIni: "2026-12-07" })).toMatchObject({ mendadak: false });
    expect(aturanIzin({ ...izin, sebab: "pribadi", hariIni: "2026-12-12" }).galat).toBeTruthy();
  });
  it("memeriksa urutan jam izin Masuk sebagian", () => {
    expect(jamMasukSebagianSah("12:00", "15:30")).toBe(true);
    expect(jamMasukSebagianSah("15:30", "12:00")).toBe(false);
    expect(jamMasukSebagianSah("12:00", "24:00")).toBe(false);
  });
  it("memilih Banding dari status server dan mencegah pengajuan kedua yang masih aktif", () => {
    const hari = {
      tanggal: "2026-11-01", fase_banding: "normal", batas_banding: "2026-12-02T16:59:00Z",
      bagian_kosong: "pulang", penolakan: null, bisa_banding_telat: true, banding: [],
    } as const;
    const hariIni = "2026-11-02";
    expect(opsiBandingHari({ ...hari, banding: [] }, hariIni)).toEqual(["lupa_absen", "telat"]);
    expect(opsiBandingHari({ ...hari, banding: [] }, hari.tanggal)).toEqual(["telat"]);
    expect(opsiBandingHari({ ...hari, banding: [], bisa_banding_telat: false }, hari.tanggal)).toEqual([]);
    expect(opsiBandingHari({
      ...hari, banding: [{ id: "uji", nomor: "BD-uji", rincian: "lupa_absen", status: "Menunggu HRD", tf2: false }],
    }, hariIni)).toEqual(["telat"]);
    expect(opsiBandingHari({
      ...hari, fase_banding: "tf2", bagian_kosong: null, penolakan: "foto_ditolak", banding: [],
    }, hariIni)).toEqual(["penolakan_absen"]);
  });
  it("membatasi kompensasi ke SPV atau wakil, orang lain di outlet yang sama, dan tanggal lampau", () => {
    const data = { jabatan: "SPV", pengaju: "a", outlet: "01", absen: "b", outletAbsen: "01", tanggal: "2026-12-10", hariIni: "2026-12-11" };
    expect(pemeriksaanKompensasi(data)).toBeNull();
    expect(pemeriksaanKompensasi({ ...data, jabatan: "Wakil SPV" })).toBeNull();
    expect(pemeriksaanKompensasi({ ...data, jabatan: "Staff" })).toBeTruthy();
    expect(pemeriksaanKompensasi({ ...data, absen: "a" })).toBeTruthy();
    expect(pemeriksaanKompensasi({ ...data, outletAbsen: "02" })).toBeTruthy();
    expect(pemeriksaanKompensasi({ ...data, tanggal: "2026-12-12" })).toBeTruthy();
  });
});
