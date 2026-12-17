import { describe, expect, it } from "vitest";
import { biayaAdminTransfer, perluTindakanTransfer, peranTransfer } from "./transfer-karyawan";

describe("Pembayaran karyawan", () => {
  it("membedakan pencatatan dan pembatalan", () => {
    expect(peranTransfer("owner")).toEqual({ baca: true, catat: true, batal: true });
    expect(peranTransfer("finance")).toEqual({ baca: true, catat: true, batal: false });
    expect(peranTransfer("manager")).toEqual({ baca: true, catat: false, batal: true });
    for (const peran of ["crew", "hrd", undefined]) {
      expect(peranTransfer(peran)).toEqual({ baca: false, catat: false, batal: false });
    }
  });
  it("hanya menerima biaya admin dalam rupiah utuh", () => {
    expect([0, 2500, -1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1].map(biayaAdminTransfer))
      .toEqual([true, true, false, false, false, false, false]);
  });
  it("menghitung pembayaran dan pemulihan yang perlu ditindak", () => {
    expect(perluTindakanTransfer(false, null)).toBe(true);
    for (const status of ["gagal", "gagal_hapus", "hapus_manual"]) expect(perluTindakanTransfer(true, status)).toBe(true);
    for (const status of [null, "tercatat", "belum_tercatat", "menghapus"]) expect(perluTindakanTransfer(true, status)).toBe(false);
  });
});
