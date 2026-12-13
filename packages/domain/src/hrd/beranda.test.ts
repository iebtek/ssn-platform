import { describe, expect, it } from "vitest";
import { statusAbsensiOutlet } from "./beranda.js";

const aktif = { versi: 1, anggota_jadwal: 2, terjadwal: 2, belum: 0, lokasi: 0, belum_jam_masuk: false };

describe("status absensi Outlet", () => {
  it.each([
    [{ versi: null, terjadwal: 0, anggota_jadwal: 0 }, "Belum ada jadwal"],
    [{ anggota_jadwal: 0, terjadwal: 0 }, "Belum ada jadwal"],
    [{ terjadwal: 0 }, "Semua libur"],
    [{ belum: 1, belum_jam_masuk: true }, "Belum waktunya"],
    [{ belum: 1 }, "Menunggu"],
    [{}, "Lengkap"],
  ] as const)("membedakan kondisi %o", (beda, label) => {
    expect(statusAbsensiOutlet({ ...aktif, ...beda })).toEqual({ status: label, kondisi: label });
  });

  it("mengutamakan kendala lokasi dan mempertahankan fakta semua libur", () => {
    expect(statusAbsensiOutlet({ ...aktif, terjadwal: 0, lokasi: 1 }))
      .toEqual({ status: "Perlu dicek", kondisi: "Semua libur" });
  });
});
