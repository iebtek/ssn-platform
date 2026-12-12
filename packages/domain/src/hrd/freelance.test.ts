import { describe, expect, it } from "vitest";
import {
  adalahDompetFreelance, aksiShiftFreelance, normalisasiRekeningFreelance, normalisasiWhatsAppFreelance, hitungBayarFreelance,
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
    expect(aksiShiftFreelance("menunggu_hrd", true)).toBe("masuk");
    expect(aksiShiftFreelance("menunggu_pembayaran", true)).toBe("masuk");
    expect(aksiShiftFreelance("sudah_dibayar", true)).toBe("masuk");
    expect(aksiShiftFreelance("ditolak_hrd", true)).toBe("masuk");
  });

  it("menggunakan menit parsial sesuai hasil Sheet yang disetujui Owner", () => {
    expect(hitungBayarFreelance(8 * 3_600 + 5 * 60)).toEqual({
      detikDibayar: 29_100, nominal: 44_500, peringatan: null,
    });
    expect(hitungBayarFreelance(8 * 3_600 + 50 * 60).nominal).toBe(48_500);
  });

  it("membulatkan ke Rp500 terdekat dengan titik tengah dibulatkan ke atas", () => {
    expect(hitungBayarFreelance(1_799).nominal).toBe(2_500);
    expect(hitungBayarFreelance(1_800).nominal).toBe(3_000);
    expect(hitungBayarFreelance(1_801).nominal).toBe(3_000);
    expect(hitungBayarFreelance(1_800).peringatan).toBe("kurang_dari_1_jam");
    expect(hitungBayarFreelance(3_600).peringatan).toBeNull();
  });

  it("membedakan jam pulang kosong, waktu tidak valid, dan durasi yang dibatasi", () => {
    expect(hitungBayarFreelance(null)).toEqual({
      detikDibayar: null, nominal: null, peringatan: "jam_pulang_kosong",
    });
    expect(() => hitungBayarFreelance(0)).toThrow(RangeError);
    expect(() => hitungBayarFreelance(-1)).toThrow(RangeError);
    expect(hitungBayarFreelance(43_200).peringatan).toBeNull();
    expect(hitungBayarFreelance(43_201)).toEqual({
      detikDibayar: 43_200, nominal: 66_000, peringatan: "lebih_dari_12_jam",
    });
  });
});

it("menyamakan awalan e-wallet tanpa menormalkan rekening bank", () => {
  const sisa = "0".repeat(9);
  expect(normalisasiRekeningFreelance("+62 8-" + sisa, true)).toBe("08" + sisa);
  expect(normalisasiRekeningFreelance("62 8." + sisa, true)).toBe("08" + sisa);
  expect(normalisasiRekeningFreelance("08" + sisa, true)).toBe("08" + sisa);
  expect(normalisasiRekeningFreelance("628" + sisa)).toBe("628" + sisa);
});

it("mengenali ejaan penyedia e-wallet dengan spasi dan tanda hubung", () => {
  expect(adalahDompetFreelance(" GO-pay ")).toBe(true);
  expect(adalahDompetFreelance("Shopee Pay")).toBe(true);
  expect(adalahDompetFreelance("Link Aja")).toBe(true);
  expect(adalahDompetFreelance("Bank Contoh")).toBe(false);
});
