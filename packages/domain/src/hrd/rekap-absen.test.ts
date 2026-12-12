import { describe, expect, it } from "vitest";
import { ringkasBulanAbsen, nilaiHariAbsen, type HariRekapAbsen } from "./rekap-absen";

const hari: HariRekapAbsen = {
  tanggal: "2026-12-03", masuk: "10:01", pulang: "21:45", jadwal: "masuk",
  perlu_dicek: false, bagian_kosong: null, penolakan: null, banding: [],
  jam: {
    berlaku_mulai: "2026-01-01", jam_masuk: "09:45", jam_pulang: "21:45",
    toleransi_telat_menit: 5, batas_pulang_cepat_menit: 30, mode_lembur: "per_hari",
  },
  izin_hari: null, izin_sebagian: null, lembur: false,
};

describe("rekap kalender absen HRD", () => {
  it("memakai jam P47 dan menghitung foto yang belum diperiksa bila hari sah", () => {
    expect(nilaiHariAbsen(hari)).toMatchObject({ hadir: true, telat: 16, menit: 720 });
    expect(nilaiHariAbsen({ ...hari, penolakan: "foto_ditolak" })).toMatchObject({ hadir: false, menit: 0 });
    expect(nilaiHariAbsen({ ...hari, penolakan: "ditolak_hrd" })).toMatchObject({ hadir: false, menit: 0 });
  });

  it("menahan temuan lain setelah Banding foto disetujui", () => {
    const dikoreksi: HariRekapAbsen = { ...hari, banding: [
      { id: "banding-foto", nomor: "B-1", rincian: "penolakan_absen", status: "Disetujui", tf2: false },
    ] };
    expect(nilaiHariAbsen({ ...dikoreksi, perlu_dicek: true })).toMatchObject({ hadir: false, menit: 0, perluDicek: true });
    expect(nilaiHariAbsen({ ...dikoreksi, penolakan: "ditolak_hrd" })).toMatchObject({ hadir: false, menit: 0 });
    expect(nilaiHariAbsen(dikoreksi)).toMatchObject({ hadir: true, menit: 720 });
  });

  it("menerapkan Banding jam kosong dan Telat tanpa menggandakan hari atau memasukkan masa depan", () => {
    const kosong = { ...hari, pulang: null, bagian_kosong: "pulang" as const };
    expect(nilaiHariAbsen(kosong)).toMatchObject({ hadir: false, menit: 0 });
    const keputusan: HariRekapAbsen = { ...kosong, banding: [
      { id: "banding-kosong", nomor: "B-2", rincian: "lupa_absen", status: "Disetujui", tf2: false },
      { id: "banding-telat", nomor: "B-3", rincian: "telat", status: "Disetujui", tf2: false },
    ] };
    expect(ringkasBulanAbsen([
      keputusan, keputusan, { ...hari, tanggal: "2026-12-05", perlu_dicek: true },
      { ...hari, tanggal: "2026-12-11" }, { ...hari, tanggal: "2026-11-30" },
    ], "2026-12", "2026-12-10")).toMatchObject({ hadir: 1, telat: 0, menit: 720, perluDicek: 1 });
  });

  it("membedakan alpa, izin, sakit, libur, dan jadwal belum diketahui", () => {
    const kosong = { ...hari, masuk: null, pulang: null };
    expect(ringkasBulanAbsen([
      { ...kosong, tanggal: "2026-12-01", bagian_kosong: "keduanya" },
      { ...kosong, tanggal: "2026-12-02", izin_hari: "pribadi" },
      { ...kosong, tanggal: "2026-12-03", izin_hari: "sakit" },
      { ...kosong, tanggal: "2026-12-04", jadwal: "libur" },
      { ...kosong, tanggal: "2026-12-05", jadwal: null },
    ], "2026-12", "2026-12-10")).toMatchObject({ alpa: 1, izin: 1, sakit: 1, libur: 1, hadir: 0, perluDicek: 0 });
  });
});
