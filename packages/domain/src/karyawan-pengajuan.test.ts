import { expect, test } from "vitest";
import { cekPengajuanKaryawan, diriPengajuan, fotoPengajuan, kerjaPengajuan, rekeningPengajuan } from "./karyawan-pengajuan";

const langkah = [kerjaPengajuan, diriPengajuan, rekeningPengajuan, fotoPengajuan] as const;
const lengkap = Object.fromEntries(langkah.flat().map((k) => [k, k.startsWith("foto") ? true : "Contoh"]));

for (const jenis of ["bank", "e-wallet"]) {
  test("Daftar baru wajib di semua langkah untuk " + jenis, () => {
    const data: Record<string, unknown> = { ...lengkap, jenis_rekening: jenis };
    langkah.forEach((kolom, tahap) => {
      expect(cekPengajuanKaryawan(data, tahap)).toEqual([]);
      for (const kunci of kolom) {
        const kurang = { ...data };
        delete kurang[kunci];
        expect(cekPengajuanKaryawan(kurang, tahap)).toEqual([kunci]);
        expect(cekPengajuanKaryawan({ ...data, [kunci]: " \t " }, tahap)).toEqual([kunci]);
      }
    });
  });
}
test("Perubahan parsial tetap boleh, pengosongan dan perpindahan rekening tidak lengkap ditolak", () => {
  expect(cekPengajuanKaryawan({ nama_panggilan: "Uji" }, "perubahan")).toEqual([]);
  expect(cekPengajuanKaryawan({ nik: "", foto: false }, "perubahan")).toEqual(["nik","foto"]);
  expect(cekPengajuanKaryawan({ jenis_rekening: "e-wallet" }, "perubahan")).toEqual(["bank","nomor_rekening","nama_pemilik_rekening"]);
  expect(cekPengajuanKaryawan({ ...lengkap, jenis_rekening: "lain" }, 2)).toEqual(["jenis_rekening"]);
});
