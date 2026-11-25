import { describe, expect, it } from "vitest";
import { formatNumber, formatRupiah, invoiceSubtotal, parseNonNegativeNumber } from "./format";

describe("format angka Indonesia", () => {
  it("memisahkan ribuan dengan titik dan pecahan dengan koma", () => {
    expect(formatNumber(1250.5)).toBe("1.250,5");
    expect(formatNumber(0)).toBe("0");
  });

  it("merapatkan awalan rupiah dan menaruh tanda minus di depan", () => {
    expect(formatRupiah(177776)).toBe("Rp177.776");
    expect(formatRupiah(-1250)).toBe("−Rp1.250");
    expect(formatRupiah(0)).toBe("Rp0");
  });
});

describe("isian angka Indonesia", () => {
  it("menerima angka mentah atau dengan pemisah yang tepat", () => {
    expect(parseNonNegativeNumber("1.250,5")).toBe(1250.5);
    expect(parseNonNegativeNumber("1250")).toBe(1250);
    expect(parseNonNegativeNumber("0")).toBe(0);
  });

  it("menolak angka negatif, kosong, atau pemisah yang salah", () => {
    expect(parseNonNegativeNumber("-2")).toBeUndefined();
    expect(parseNonNegativeNumber("")).toBeUndefined();
    expect(parseNonNegativeNumber("1.2")).toBeUndefined();
    expect(parseNonNegativeNumber("99999999999999999")).toBeUndefined();
  });
});

describe("subtotal faktur contoh", () => {
  it("menghitung subtotal rupiah bulat dari jumlah dan harga", () => {
    expect(invoiceSubtotal("12,5", "61.000")).toBe(762500);
    expect(invoiceSubtotal("1,5", "1.001")).toBe(1502);
    expect(invoiceSubtotal("", "1.000")).toBe(0);
  });
});
