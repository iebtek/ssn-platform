import { describe, expect, it } from "vitest";
import { hitungJamAbsen, jamKerjaPadaTanggal, type JamKerjaAbsen } from "./jam-absen";

const outlet = {
  berlaku_mulai: "1900-01-01", jam_masuk: "09:45", jam_pulang: "21:45",
  toleransi_telat_menit: 5, batas_pulang_cepat_menit: 30, mode_lembur: "per_hari",
} satisfies JamKerjaAbsen;
const ckLama = {
  ...outlet, jam_masuk: "07:30", jam_pulang: "15:30", batas_pulang_cepat_menit: 0, mode_lembur: "per_jam",
} satisfies JamKerjaAbsen;
const ck = { ...ckLama, berlaku_mulai: "2026-11-17", jam_masuk: "07:00", jam_pulang: "15:00" };
const hitung = (masuk: string | null, pulang: string | null) => hitungJamAbsen({ jam: outlet, masuk, pulang });

describe("jam absensi", () => {
  it.each([["09:50", 0, false], ["09:51", 6, false], ["10:05", 20, false], ["10:06", 21, true]])(
    "memisahkan toleransi dan ambang telat berat untuk %s", (masuk, menit, berat) => {
      expect(hitung(masuk, "21:45")).toMatchObject({ menitTelat: menit, menitTelatGaji: menit, telatBerat: berat });
    },
  );

  it("memisahkan telat aktual dari dasar hitung setelah Banding Telat disetujui", () => {
    expect(hitungJamAbsen({ jam: outlet, masuk: "10:06", pulang: "21:45", banding: "telat" }))
      .toMatchObject({ menitTelat: 21, menitTelatGaji: 0, telatBerat: false });
    expect(hitungJamAbsen({ jam: outlet, masuk: "10:06", pulang: "21:45", ambangTelatBerat: 22 }).telatBerat).toBe(false);
  });

  it("membulatkan jam Outlet, menjaga durasi aktual, dan membatasi jam dibayar", () => {
    expect(hitung("09:45", "21:15")).toMatchObject({ menitAktual: 690, jamDihitung: 12, pulangCepat: false });
    expect(hitung("09:45", "21:14")).toMatchObject({ menitAktual: 689, jamDihitung: 689 / 60, pulangCepat: true });
    expect(hitung("09:00", "22:00")).toMatchObject({ menitAktual: 780, jamDihitung: 12 });
    expect(hitungJamAbsen({ jam: outlet, masuk: "10:00", pulang: "18:00", dasarJam: "standar" }).jamDihitung).toBe(12);
  });

  it("membayar nol bila jam kosong atau menunggu periksa, dan menghitung Banding lupa absen sekali", () => {
    expect(hitung("10:10", null)).toMatchObject({ hadir: false, menitAktual: null, menitTelatGaji: 0, jamDihitung: 0 });
    expect(hitung(null, "21:45").jamDihitung).toBe(0);
    expect(hitung("12:00", "11:00").jamDihitung).toBe(0);
    expect(hitungJamAbsen({ jam: outlet, masuk: null, pulang: null, banding: "lupa_absen" }))
      .toMatchObject({ hadir: true, menitAktual: null, jamDihitung: 12 });
    expect(hitungJamAbsen({ jam: ck, masuk: "07:00", pulang: null, banding: "lupa_absen" }).jamDihitung).toBe(8);
    expect(hitungJamAbsen({ jam: ck, masuk: "07:00", pulang: "15:00", periksaTertunda: true }).jamDihitung).toBe(0);
    expect(hitungJamAbsen({ jam: ck, masuk: "07:00", pulang: "15:00", ditolak: true }).jamDihitung).toBe(0);
    expect(hitungJamAbsen({ jam: ck, masuk: "07:00", pulang: "15:00", ditolak: true, banding: "penolakan" }).jamDihitung).toBe(8);
  });

  it("mempertahankan denda telat berat ketika banding lupa absen menutup jam pulang yang kosong", () => {
    expect(hitungJamAbsen({ jam: outlet, masuk: "10:06", pulang: null, banding: "lupa_absen" }))
      .toMatchObject({ hadir: true, jamDihitung: 12, menitTelat: 21, menitTelatGaji: 21, telatBerat: true });
  });

  it("menghitung nol menit telat ketika jam masuk kosong dan banding lupa absen disetujui", () => {
    expect(hitungJamAbsen({ jam: outlet, masuk: null, pulang: "21:45", banding: "lupa_absen" }))
      .toMatchObject({ hadir: true, jamDihitung: 12, menitTelat: 0, menitTelatGaji: 0, telatBerat: false });
  });

  it("menghapus dasar denda ketika banding Telat juga disetujui", () => {
    expect(hitungJamAbsen({
      jam: outlet, masuk: "10:06", pulang: null, banding: "lupa_absen", bandingTelat: true,
    })).toMatchObject({ hadir: true, jamDihitung: 12, menitTelat: 21, menitTelatGaji: 0, telatBerat: false });
  });

  it("memakai izin Masuk sebagian dan mencatat lembur Outlet sekali per hari", () => {
    expect(hitungJamAbsen({
      jam: outlet, masuk: "11:00", pulang: "20:00", izinSebagian: { masuk: "11:00", pulang: "20:00" },
      lemburDisetujui: true, dasarJam: "standar",
    })).toMatchObject({ menitTelat: 0, hariLembur: 1, pulangCepat: false, jamDihitung: 9 });
    expect(hitung("09:45", "22:30").hariLembur).toBe(0);
  });

  it("menilai pulang awal sesuai izin tanpa memulai lembur CK sebelum jam normal", () => {
    expect(hitungJamAbsen({
      jam: ck, masuk: "08:00", pulang: "14:00", izinSebagian: { masuk: "08:00", pulang: "13:00" },
    })).toMatchObject({ jamDihitung: 6, menitLembur: 0, pulangCepat: false });
  });

  it("memakai versi efektif CK, menguji batas 0, dan menghitung lembur setelah tambahan telat", () => {
    expect(jamKerjaPadaTanggal([ck, ckLama], "2026-11-16")).toBe(ckLama);
    expect(jamKerjaPadaTanggal([ckLama, ck], "2026-11-17")).toBe(ck);
    expect(jamKerjaPadaTanggal([ck], "2026-11-16")).toBeNull();
    expect(hitungJamAbsen({ jam: ckLama, masuk: "07:16", pulang: "15:30" })).toMatchObject({ jamDihitung: 8, menitLembur: 0 });
    expect(hitungJamAbsen({ jam: ck, masuk: "07:16", pulang: "15:30" })).toMatchObject({ jamDihitung: 8, menitLembur: 14 });
    expect(hitungJamAbsen({ jam: ck, masuk: "07:00", pulang: "14:59" }).pulangCepat).toBe(true);
    expect(hitungJamAbsen({ jam: ck, masuk: "07:00", pulang: "15:00" }).pulangCepat).toBe(false);
    expect(hitungJamAbsen({ jam: ck, masuk: "06:50", pulang: "20:00" })).toMatchObject({ jamDihitung: 8, menitLembur: 240 });
  });
});
