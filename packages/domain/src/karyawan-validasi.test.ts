import { expect, test } from "vitest";
import { labelValidasi, normalisasiHp, validasiDataKaryawan } from "./karyawan-validasi";
import { wilayah } from "./karyawan-wilayah";

const hari = "2026-12-05";
const contoh = {
  nik: "0000000000000001", telepon: "+628000000000", kode_pos: "00000", tempat_lahir: "Kota Uji.-",
  tanggal_lahir: "2009-12-05", tanggal_tercatat: "2027-01-04", alamat: "Alamat uji",
  ukuran_seragam: "XXL", provinsi: "Jawa Timur", kota: "Kabupaten Nganjuk",
  bank: "Bank Uji", nomor_rekening: "00000000",
};

test("Validasi tiap kolom dan batas tanggal", () => {
  expect(validasiDataKaryawan(contoh, hari, false)).toEqual({});
  const salah = { nik: "000", telepon: "0700000000", kode_pos: "0000", tempat_lahir: "Kota 1",
    tanggal_lahir: "2009-12-06", tanggal_tercatat: "2027-01-05", alamat: "Pendek", ukuran_seragam: "XXXL",
    provinsi: "Salah", kota: "Salah", bank: "Dompet 12", nomor_rekening: "nomor" };
  expect(validasiDataKaryawan(salah, hari, false)).toEqual(labelValidasi);
  for (const tanggal_lahir of ["1966-12-05", "2009-12-05"]) {
    expect(validasiDataKaryawan({ tanggal_lahir }, hari)).toEqual({});
  }
  for (const tanggal_lahir of ["1965-12-05", "2026-12-06", "2000-02-31"]) {
    expect(validasiDataKaryawan({ tanggal_lahir }, hari)).toHaveProperty("tanggal_lahir");
  }
  for (const telepon of ["0800000000", "0800000000000", "+62800000000", "62800000000"]) {
    expect(normalisasiHp(telepon)).toMatch(/^08/);
    expect(validasiDataKaryawan({ telepon }, hari)).toEqual({});
  }
  expect(validasiDataKaryawan({ telepon: "08000000000000" }, hari)).toHaveProperty("telepon");
});

test("Nama penyedia mengizinkan huruf Unicode dan spasi, nomor hanya angka", () => {
  expect(validasiDataKaryawan({ bank: "Dompet Émas", nomor_rekening: "00123" }, hari)).toEqual({});
  expect(validasiDataKaryawan({ bank: "Dompet\tEmas", nomor_rekening: "001-23" }, hari))
    .toEqual({ bank: labelValidasi.bank, nomor_rekening: labelValidasi.nomor_rekening });
});

test("Wilayah berjenjang dan pengajuan parsial tidak memeriksa data arsip lain", () => {
  expect(Object.keys(wilayah)).toHaveLength(38);
  expect(Object.values(wilayah).flat()).toHaveLength(514);
  expect(validasiDataKaryawan({ provinsi: "Jawa Timur", kota: "Kota Bandung" }, hari)).toEqual({ kota: labelValidasi.kota });
  expect(validasiDataKaryawan({ nama_panggilan: "Tambah" }, hari)).toEqual({});
});
