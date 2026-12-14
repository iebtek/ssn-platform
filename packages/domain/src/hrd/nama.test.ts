import { describe, expect, it } from "vitest";
import { formatNamaOrang } from "./nama";

describe("formatNamaOrang", () => {
  it("merapikan spasi dan mengkapitalkan awal kata", () => {
    expect(formatNamaOrang("  M. BUDI   SETIAWAN ")).toBe("M. Budi Setiawan");
  });

  it("menganggap tanda hubung dan titik sebagai pemisah", () => {
    expect(formatNamaOrang("SITI-NUR. AINI")).toBe("Siti-Nur. Aini");
  });

  it("tidak memisahkan nama setelah apostrof", () => {
    expect(formatNamaOrang("MA'RUF")).toBe("Ma'ruf");
  });
});
