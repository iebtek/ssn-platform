import assert from "node:assert/strict";
import { test } from "node:test";
import { hitungGajiUntukRekap } from "../src/hrd/kontrak-gaji.ts";
import { acuanCKNormal, acuanOutletNormal, ckNormal, masukanOutlet, outletNormal } from "./p53-fixture.mjs";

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
