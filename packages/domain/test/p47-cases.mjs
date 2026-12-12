import assert from "node:assert/strict";
import { test } from "node:test";
import { hitungJamAbsen, jamKerjaPadaTanggal } from "../src/hrd/jam-absen.ts";
import { aturanIzin, jamMasukSebagianSah, opsiBandingHari, pemeriksaanKompensasi, tanggalPengajuan } from "../src/hrd/pengajuan.ts";

test("P47: gabungan satu periode menghitung satu jam efektif per hari", () => {
  const versiCK = [
    { berlaku_mulai: "2026-11-17", jam_masuk: "07:00", jam_pulang: "15:00" },
    { berlaku_mulai: "1900-01-01", jam_masuk: "07:30", jam_pulang: "15:30" },
  ].map((jam) => ({ ...jam, mode_lembur: "per_jam", toleransi_telat_menit: 5, batas_pulang_cepat_menit: 0 }));
  const outlet = {
    ...versiCK[0], jam_masuk: "09:45", jam_pulang: "21:45", mode_lembur: "per_hari", batas_pulang_cepat_menit: 30,
  };
  const kasus = [
    { jam: jamKerjaPadaTanggal(versiCK, "2026-11-16"), masuk: "07:42:00.100000", pulang: "15:42" },
    { jam: jamKerjaPadaTanggal(versiCK, "2026-11-17"), masuk: "07:06", pulang: "15:45" },
    { jam: outlet, masuk: "09:46", pulang: "14:46", lemburDisetujui: true },
    { jam: outlet, masuk: "10:09", pulang: "17:46", dasarJam: "standar" },
    { jam: outlet, masuk: "10:01", pulang: "21:45", banding: "telat" },
    { jam: outlet, masuk: null, pulang: null },
    { jam: outlet, masuk: null, pulang: null, banding: "lupa_absen" },
    { jam: versiCK[0], masuk: "07:00", pulang: null, banding: "lupa_absen" },
  ].map(hitungJamAbsen);
  assert.deepEqual(kasus.map((hari) => hari.jamDihitung), [8, 8, 5, 12, 12, 0, 12, 8]);
  assert.deepEqual(kasus.map((hari) => hari.menitTelatGaji), [12, 6, 0, 24, 0, 0, 0, 0]);
  assert.equal(kasus.reduce((jumlah, hari) => jumlah + hari.hariLembur, 0), 1);
  assert.equal(kasus.reduce((jumlah, hari) => jumlah + hari.menitLembur, 0), 39);
});

test("P47: pilihan Banding mengikuti hasil server dan pengajuan M2 lain tetap memakai aturannya", () => {
  const hariIni = "2026-12-02";
  const asal = { tanggal: "2026-12-01", fase_banding: "normal", bagian_kosong: "pulang", penolakan: null, bisa_banding_telat: true };
  assert.deepEqual(opsiBandingHari({ ...asal, banding: [{ rincian: "lupa_absen", status: "Ditolak" }] }, hariIni), ["lupa_absen", "telat"]);
  assert.deepEqual(opsiBandingHari({ ...asal, bagian_kosong: null, penolakan: "ditolak_hrd", fase_banding: "tf2", banding: [] }, hariIni),
    ["penolakan_absen"]);
  assert.deepEqual(opsiBandingHari({ ...asal, fase_banding: "tidak_tersedia", banding: [] }, hariIni), []);
  assert.deepEqual(opsiBandingHari({ ...asal, tanggal: hariIni, banding: [] }, hariIni), ["telat"]);
  assert.deepEqual(tanggalPengajuan("2026-12-31", "2027-01-01"), ["2026-12-31", "2027-01-01"]);
  assert.deepEqual(tanggalPengajuan("2026-11-31"), []);
  assert.equal(jamMasukSebagianSah("09:30", "15:00"), true);
  const izin = { tanggal: "2026-12-01", hariIni: "2026-12-02", sebab: "sakit", adaBukti: false,
    sakitSebelumnya: 2, kuota: 2, batasSesudah: 1, batasMendadak: 3 };
  assert.equal(aturanIzin(izin).galat, "Bukti sakit wajib setelah kuota tanpa bukti habis.");
  assert.equal(aturanIzin({ ...izin, sebab: "pribadi" }).mendadak, true);
  const kompensasi = { jabatan: "SPV", pengaju: "a", absen: "b", outlet: "01", outletAbsen: "01",
    tanggal: izin.tanggal, hariIni: izin.hariIni };
  assert.equal(pemeriksaanKompensasi(kompensasi), null);
  assert.equal(pemeriksaanKompensasi({ ...kompensasi, absen: "a" }), "Pilih karyawan lain dari outlet yang sama.");
});
