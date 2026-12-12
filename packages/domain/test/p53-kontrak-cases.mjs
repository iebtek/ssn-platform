import assert from "node:assert/strict";
import { test } from "node:test";
import { hitungGajiUntukRekap } from "../src/hrd/kontrak-gaji.ts";
import { acuanCKNormal, acuanOutletNormal, ckNormal, hariCK, hariOutlet, masukanCK, masukanOutlet, outletNormal } from "./p53-fixture.mjs";

test("kontrak P53 menjalankan fungsi domain yang sama untuk Outlet dan CK", () => {
  assert.deepEqual(hitungGajiUntukRekap(outletNormal()).komponen, acuanOutletNormal);
  assert.deepEqual(hitungGajiUntukRekap(ckNormal()).komponen, acuanCKNormal);
});

test("kontrak P53 memerlukan tarif periode dan membatasi hitungan ke Outlet dan CK", () => {
  const masukan = masukanOutlet();
  masukan.karyawan.outlet_id = "HO";
  assert.throws(() => hitungGajiUntukRekap(masukan), /menggunakan jam kerja Outlet/);
  masukan.karyawan.outlet_id = "01";
  masukan.tarif.periode = "2026-10-01";
  assert.throws(() => hitungGajiUntukRekap(masukan), /tarif umum periode/);
});

test("P53: banding lupa absen atas baris ditolak memberi satu hari penuh tanpa telat atau lembur dari jam yang ditolak", () => {
  const outlet = hariOutlet("2026-11-17", "10:06", "20:00", { status: "ditolak" });
  const ck = hariCK("2026-11-17", "08:30", "20:00", {
    status: "ditolak", izinSebagian: { masuk: "08:00", pulang: "15:00" },
  });
  for (const [masukan, hari, jamPenuh, bruto] of [
    [masukanOutlet, outlet, 12, 48000],
    [masukanCK, ck, 8, 40000],
  ]) {
    const hitung = () => hitungGajiUntukRekap(masukan({ hari: [hari] })).komponen;
    assert.equal(hitung().hadir, 0);
    hari.bandingLupaAbsen = true;
    const hasil = hitung();
    assert.equal(hasil.hadir, 1);
    assert.equal(hasil.jamReguler, jamPenuh);
    assert.equal(hasil.gajiBruto, bruto);
    assert.equal(hasil.dendaTelat, 0);
    assert.equal(hasil.menitLemburCK, 0);
  }
});

test("P53: pemanggil memasukkan jumlah menit segmen pada satu tanggal tanpa membayar jeda antarsegmen", () => {
  const pertama = hariOutlet("2026-11-01", "09:45", "11:45");
  const kedua = hariOutlet("2026-11-01", "17:00", "20:00");
  const masukan = masukanOutlet({ hari: [pertama, kedua] });
  assert.throws(() => hitungGajiUntukRekap(masukan), /gabungkan absensi/);
  masukan.hari = [{ ...pertama, durasiMajooMenit: 120 + 180 }];
  const hasil = hitungGajiUntukRekap(masukan).komponen;
  assert.equal(hasil.hadir, 1);
  assert.equal(hasil.jamReguler, 5);
  assert.equal(hasil.gajiBruto, 20000);
  assert.equal(hasil.transport, 4000);
  assert.equal(hasil.dendaTelat, 0);
});
