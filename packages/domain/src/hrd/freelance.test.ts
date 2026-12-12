import { describe, expect, it } from "vitest";
import {
  aksiShiftFreelance, normalisasiRekeningFreelance, normalisasiWhatsAppFreelance, simulasiBayarFreelance,
} from "./freelance";

describe("Freelance", () => {
  it("menyamakan format WhatsApp nasional dan internasional pada data fiktif", () => {
    const bagianUji = "0".repeat(7);
    const bentukLokal = "08" + bagianUji;
    expect(normalisasiWhatsAppFreelance(bentukLokal)).toBe(bentukLokal);
    expect(normalisasiWhatsAppFreelance("+62 8-" + bagianUji)).toBe(bentukLokal);
    expect(normalisasiWhatsAppFreelance("62 8." + bagianUji)).toBe(bentukLokal);
    expect(normalisasiWhatsAppFreelance("08+8" + bagianUji)).toBeNull();
    expect(normalisasiWhatsAppFreelance("08" + "0".repeat(6))).toBeNull();
  });

  it("menyamakan format rekening tanpa membuang nol di depan", () => {
    const digitUji = "0".repeat(5);
    expect(normalisasiRekeningFreelance("00-0.0 0")).toBe(digitUji);
    expect(normalisasiRekeningFreelance(digitUji)).toBe(digitUji);
    expect(normalisasiRekeningFreelance("+00-0.0 0")).toBeNull();
    expect(normalisasiRekeningFreelance("0".repeat(21))).toBeNull();
  });

  it("membatasi masuk dan pulang menurut status dan Outlet kerja", () => {
    expect(aksiShiftFreelance(null, false)).toBe("masuk");
    expect(aksiShiftFreelance("berjalan", true)).toBe("pulang");
    expect(aksiShiftFreelance("berjalan", false)).toBeNull();
    expect(aksiShiftFreelance("menunggu_hrd", true)).toBeNull();
    expect(aksiShiftFreelance("menunggu_pembayaran", true)).toBeNull();
    expect(aksiShiftFreelance("sudah_dibayar", true)).toBeNull();
    expect(aksiShiftFreelance("ditolak_hrd", true)).toBeNull();
  });

  it("menggunakan menit parsial sesuai hasil simulasi Sheet", () => {
    expect(simulasiBayarFreelance(8 * 3_600 + 5 * 60)).toEqual({
      detikDibayar: 29_100, nominal: 44_500, peringatan: null,
    });
    expect(simulasiBayarFreelance(8 * 3_600 + 50 * 60).nominal).toBe(48_500);
  });

  it("membulatkan ke Rp500 terdekat dengan titik tengah dibulatkan ke atas", () => {
    expect(simulasiBayarFreelance(1_799).nominal).toBe(2_500);
    expect(simulasiBayarFreelance(1_800).nominal).toBe(3_000);
    expect(simulasiBayarFreelance(1_801).nominal).toBe(3_000);
    expect(simulasiBayarFreelance(1_800).peringatan).toBe("kurang_dari_1_jam");
    expect(simulasiBayarFreelance(3_600).peringatan).toBeNull();
  });

  it("membedakan jam pulang kosong, waktu tidak valid, dan durasi yang dibatasi", () => {
    expect(simulasiBayarFreelance(null)).toEqual({
      detikDibayar: null, nominal: null, peringatan: "jam_pulang_kosong",
    });
    expect(() => simulasiBayarFreelance(0)).toThrow(RangeError);
    expect(() => simulasiBayarFreelance(-1)).toThrow(RangeError);
    expect(simulasiBayarFreelance(43_200).peringatan).toBeNull();
    expect(simulasiBayarFreelance(43_201)).toEqual({
      detikDibayar: 43_200, nominal: 66_000, peringatan: "lebih_dari_12_jam",
    });
  });
});
