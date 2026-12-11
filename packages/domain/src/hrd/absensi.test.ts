import { describe, expect, it } from "vitest";
import { aksiAbsen, bolehAbsenkan, kebutuhanAbsen, lokasiAbsen, perluAlasanCepat, waktuKejadianAbsen } from "./absensi";

describe("Absen masuk dan pulang", () => {
  it("hanya mengizinkan satu pasang absen dan subjek aktif di Outlet yang sama, termasuk CK", () => {
    expect(aksiAbsen(false, false)).toBe("masuk");
    expect(aksiAbsen(true, false)).toBe("pulang");
    expect(aksiAbsen(true, true)).toBeNull();
    const ck = { outlet_id: "00", aktif: true };
    expect(bolehAbsenkan(ck, { ...ck })).toBe(true);
    expect(bolehAbsenkan(ck, { ...ck, outlet_id: "01" })).toBe(false);
    expect(bolehAbsenkan(ck, { ...ck, aktif: false })).toBe(false);
  });

  it("menerima tepat 100 meter dan meminta alasan ketika GPS atau titik Outlet tidak tersedia", () => {
    expect(lokasiAbsen(100, 100)).toBe("dalam_radius");
    expect(lokasiAbsen(100.01, 100)).toBe("luar_radius");
    expect(lokasiAbsen(null, 100)).toBe("gps_gagal");
    expect(lokasiAbsen(null, null)).toBe("titik_belum_ada");
  });

  it("menerima tepat di batas 30 menit dan 0 menit di CK", () => {
    expect(perluAlasanCepat("pulang", "21:45", "22:15", 30)).toBe(false);
    expect(perluAlasanCepat("pulang", "21:44", "22:15", 30)).toBe(true);
    expect(perluAlasanCepat("pulang", "15:00", "15:00", 0)).toBe(false);
    expect(perluAlasanCepat("pulang", "14:59", "15:00", 0)).toBe(true);
    expect(perluAlasanCepat("masuk", "07:00", "15:00", 0)).toBe(false);
  });

  it("mewajibkan foto, alasan lokasi, alasan wakil, dan alasan Izin serta menahan pulang", () => {
    const isian = {
      jenis: "pulang", masuk: false, pulang: false, lokasi: "luar_radius", cepat: true, foto: false,
      wakil: true, pengumuman: true, alasanLokasi: "  ", alasanWakil: "", sebabCepat: "Izin", alasanCepat: "",
    } as const;
    expect(kebutuhanAbsen(isian)).toEqual({
      urutan: true, tertahan: true, foto: true, lokasi: true, wakil: true, cepat: true,
    });
    expect(kebutuhanAbsen({
      ...isian, masuk: true, foto: true, pengumuman: false, alasanLokasi: "Di luar",
      alasanWakil: "Perangkat rusak", sebabCepat: "Sakit",
    })).toEqual({ urutan: false, tertahan: false, foto: false, lokasi: false, wakil: false, cepat: false });
    expect(kebutuhanAbsen({ ...isian, alasanCepat: "Acara" }).cepat).toBe(false);
  });

  it("memakai jam server saat online dan membatasi waktu offline tanpa menggeser ke masa depan", () => {
    const server = Date.parse("2026-12-11T08:00:00Z");
    const tigaHari = 259_200_000;
    expect(waktuKejadianAbsen(server, false, server - 50)).toBe(server);
    expect(waktuKejadianAbsen(server, true, server - tigaHari)).toBe(server - tigaHari);
    expect(waktuKejadianAbsen(server, true, server - tigaHari - 1)).toBeNull();
    expect(waktuKejadianAbsen(server, true, server + 60_000)).toBe(server);
    expect(waktuKejadianAbsen(server, true, NaN)).toBeNull();
  });
});
