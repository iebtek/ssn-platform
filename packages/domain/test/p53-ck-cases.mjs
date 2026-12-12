import assert from "node:assert/strict";
import { test } from "node:test";
import { hitungGajiCK } from "../src/hrd/rumus-gaji.ts";
import { acuanCKNormal, ckNormal, hariCK, masukanCK } from "./p53-fixture.mjs";

test("P53 CK: riwayat jam, tarif khusus, tunjangan tetap dan pembulatan cocok per komponen", () => {
  const hasil = hitungGajiCK(ckNormal());
  assert.deepEqual(hasil.komponen, acuanCKNormal);
  assert.equal(hasil.labelTunjangan, "Koordinator CK Uji");
});

test("P53 CK: tanggal berlaku menggeser awal lembur, sementara jam reguler dan lembur punya batas", () => {
  const kasus = [
    ["2026-11-16", "07:16", "15:30", 8, 0],
    ["2026-11-17", "07:16", "15:30", 8, 14],
    ["2026-11-18", "06:50", "22:00", 8, 240],
  ];
  for (const [tanggal, masuk, pulang, jamReguler, menitLembur] of kasus) {
    const hasil = hitungGajiCK(masukanCK({ hari: [hariCK(tanggal, masuk, pulang)] })).komponen;
    assert.equal(hasil.jamReguler, jamReguler);
    assert.equal(hasil.menitLemburCK, menitLembur);
  }
});

test("P53 CK: banding lupa absen tanpa catatan hadir menambah satu hari, dengan reguler CK saja", () => {
  const hasil = hitungGajiCK(masukanCK({ hari: [
    hariCK("2026-11-16", null, null, { bandingLupaAbsen: true }),
  ] })).komponen;
  assert.equal(hasil.hadir, 1);
  assert.equal(hasil.jamReguler, 8);
  assert.equal(hasil.menitLemburCK, 0);
  assert.equal(hasil.gajiBruto, 40000);
});

test("Keputusan 138: CK dengan banding lupa absen yang disetujui tetap membayar lembur dari jam lengkap", () => {
  const kasus = [
    ["2026-11-16", "07:30", "16:00", 30, 3250, 0],
    ["2026-11-17", "07:00", "15:30", 30, 3250, 0],
    ["2026-11-17", "07:16", "15:30", 14, 1517, 5000],
    ["2026-11-18", "07:00", "22:00", 240, 26000, 0],
  ];
  for (const [tanggal, masuk, pulang, menitLembur, tunjanganLembur, dendaTelat] of kasus) {
    const hari = hariCK(tanggal, masuk, pulang, { bandingLupaAbsen: true });
    const hasil = hitungGajiCK(masukanCK({ hari: [hari] })).komponen;
    assert.equal(hasil.hadir, 1);
    assert.equal(hasil.jamReguler, 8);
    assert.equal(hasil.menitLemburCK, menitLembur);
    assert.equal(hasil.tunjanganLembur, tunjanganLembur);
    assert.equal(hasil.dendaTelat, dendaTelat);
    assert.equal(hasil.tf1, 40000 - dendaTelat);
    assert.equal(hasil.tf2, 7500 + tunjanganLembur);
  }
});

test("P53 CK: masuk tanpa pulang hanya dihitung setelah banding lupa absen disetujui", () => {
  const hari = hariCK("2026-11-17", "07:00", null);
  const hitung = () => hitungGajiCK(masukanCK({ hari: [hari] })).komponen;
  const tanpaBanding = hitung();
  assert.equal(tanpaBanding.hadir, 0);
  assert.equal(tanpaBanding.jamReguler, 0);
  assert.equal(tanpaBanding.total, 0);
  hari.bandingLupaAbsen = true;
  const disetujui = hitung();
  assert.equal(disetujui.hadir, 1);
  assert.equal(disetujui.jamReguler, 8);
  assert.equal(disetujui.menitLemburCK, 0);
});
