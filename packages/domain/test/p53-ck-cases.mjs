import assert from "node:assert/strict";
import { test } from "node:test";
import { hitungJamAbsen } from "../src/hrd/jam-absen.ts";
import { hitungGajiCK, KasusGajiTertunda } from "../src/hrd/rumus-gaji.ts";
import { acuanCKNormal, ckNormal, hariCK, jamCKBaru, masukanCK } from "./p53-fixture.mjs";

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

test("P53 pembanding CK terpisah: banding lupa absen dengan jam lengkap membedakan lembur Sheet dan P47", () => {
  const hari = hariCK("2026-11-17", "07:00", "15:30", { bandingLupaAbsen: true });
  // Pada Sheet, V tetap 8 jam dan AN tetap menghitung 30 menit setelah pukul 15:00.
  const sheet = { jamReguler: 8, menitLemburCK: 30 };
  const p47 = hitungJamAbsen({ jam: jamCKBaru, masuk: hari.masuk, pulang: hari.pulang, banding: "lupa_absen" });
  assert.deepEqual({ jamReguler: p47.jamDihitung, menitLemburCK: p47.menitLembur }, { jamReguler: 8, menitLemburCK: 0 });
  assert.notDeepEqual(sheet, { jamReguler: p47.jamDihitung, menitLemburCK: p47.menitLembur });
  assert.throws(() => hitungGajiCK(masukanCK({ hari: [hari] })), error =>
    error instanceof KasusGajiTertunda && error.kasus === "ck_lembur_banding");
});
