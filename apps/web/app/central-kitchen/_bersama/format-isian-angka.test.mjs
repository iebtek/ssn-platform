import assert from "node:assert/strict";
import { test } from "node:test";
import { formatIsianAngka } from "./format-isian-angka.ts";

test("mengelompokkan ulang digit setelah penghapusan atau penyisipan", () => {
  assert.deepEqual(formatIsianAngka("1.00", 4), { nilai: "100", tampil: "100", posisi: 3 });
  assert.deepEqual(formatIsianAngka("15.345", 2), { nilai: "15.345", tampil: "15.345", posisi: 2 });
  assert.deepEqual(formatIsianAngka("1234.567", 4), { nilai: "1.234.567", tampil: "1.234.567", posisi: 5 });
});

test("titik dibentuk ulang dan kursor melewati titik sesuai arah hapus", () => {
  assert.deepEqual(formatIsianAngka("1000", 1), { nilai: "1.000", tampil: "1.000", posisi: 1 });
  assert.deepEqual(formatIsianAngka("1000", 1, { maju: true }), { nilai: "1.000", tampil: "1.000", posisi: 2 });
});

test("koma, presisi, mata uang, dan digit besar tetap terjaga", () => {
  assert.deepEqual(formatIsianAngka("Rp1.000,20", 9, { uang: true, desimal: 2 }),
    { nilai: "1.000,20", tampil: "Rp1.000,20", posisi: 9 });
  assert.equal(formatIsianAngka(",", 1)?.nilai, "0,");
  assert.equal(formatIsianAngka("1,234", 5, { desimal: 2 }), undefined);
  assert.equal(formatIsianAngka("9007199254740993", 16)?.nilai, "9.007.199.254.740.993");
  assert.deepEqual(formatIsianAngka("", 0, { uang: true }), { nilai: "", tampil: "", posisi: 0 });
});

test("huruf, spasi, dan simbol ditolak bahkan pada isian uang", () => {
  for (const teks of ["abc", "12a", " 12", "12 ", "1 2", "12\n", "12%", "Rp 12", "Rp12a"]) {
    assert.equal(formatIsianAngka(teks, teks.length, { uang: true }), undefined, teks);
  }
  assert.equal(formatIsianAngka("Rp12", 4), undefined);
  assert.equal(formatIsianAngka("Rp12", 4, { uang: true })?.tampil, "Rp12");
});

test("minus hanya boleh masuk lewat opsi, dan bilangan bulat tidak menerima koma", () => {
  for (const teks of ["-12", "−12", "-", "12-"]) {
    assert.equal(formatIsianAngka(teks, teks.length), undefined, teks);
  }
  assert.equal(formatIsianAngka("-12,5", 5, { bolehNegatif: true })?.tampil, "−12,5");
  assert.equal(formatIsianAngka("−Rp12", 5, { bolehNegatif: true, uang: true })?.tampil, "−Rp12");
  assert.equal(formatIsianAngka("12-", 3, { bolehNegatif: true }), undefined);
  for (const teks of [",", "12,", "12,5"]) {
    assert.equal(formatIsianAngka(teks, teks.length, { desimal: 0 }), undefined, teks);
  }
  assert.equal(formatIsianAngka("25000", 5, { desimal: 0 })?.tampil, "25.000");
});
