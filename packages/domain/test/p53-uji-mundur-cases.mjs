import assert from "node:assert/strict";
import { test } from "node:test";
import { ujiMundurGaji } from "../src/hrd/uji-mundur-gaji.ts";
import { hariOutlet, periodeUjiGajiFiktif } from "./p53-fixture.mjs";

const periodeUji = () => periodeUjiGajiFiktif()[0];

test("P53 uji mundur: cocok untuk Outlet dan CK, termasuk saat batch yang sama diulang", () => {
  const input = periodeUjiGajiFiktif();
  const harapan = {
    lulus: true,
    periode: [
      { bulan: "2026-11-01", barisSheet: 2, barisHitung: 2, tertunda: 0, selisih: [] },
      { bulan: "2026-12-01", barisSheet: 1, barisHitung: 1, tertunda: 0, selisih: [] },
    ],
  };
  assert.deepEqual(ujiMundurGaji(input), harapan);
  assert.deepEqual(ujiMundurGaji(input), harapan);
});

test("P53 uji mundur: angka beda menggagalkan uji dan mencantumkan kolom serta agregat", () => {
  const data = periodeUji();
  data.acuan[0].komponen.tf2++;
  data.acuan[0].komponen.total++;
  const laporan = ujiMundurGaji([data]);
  assert.equal(laporan.lulus, false);
  assert.deepEqual(laporan.periode[0].selisih.map(hasil => [hasil.jenis, hasil.komponen, hasil.kolom, hasil.selisih]), [
    ["komponen", "tf2", "AH", -1], ["komponen", "total", "AI", -1],
    ["agregat", "tf2", "AH", -1], ["agregat", "total", "AI", -1],
  ]);
});

test("P53 uji mundur: deteksi hilang dan lebih meskipun total periode sama", () => {
  const data = periodeUji();
  data.acuan[0].id = "UJI-OUT-02";
  const laporan = ujiMundurGaji([data]);
  assert.equal(laporan.lulus, false);
  assert.deepEqual(laporan.periode[0].selisih, [
    { jenis: "baris_lebih", id: "UJI-OUT-01" }, { jenis: "baris_hilang", id: "UJI-OUT-02" },
  ]);
});

test("P53 uji mundur: keputusan tertunda dilaporkan tanpa menutup pemeriksaan baris lain", () => {
  const data = periodeUji();
  data.masukan[0].hari = [hariOutlet("2026-11-10", "09:45", null)];
  data.acuan[1].komponen.bonus++;
  const laporan = ujiMundurGaji([data]);
  assert.equal(laporan.lulus, false);
  assert.equal(laporan.periode[0].tertunda, 1);
  assert.deepEqual(laporan.periode[0].selisih.map(hasil => hasil.jenis), ["keputusan_tertunda", "komponen"]);
});

test("P53 uji mundur: kelompok bulan dan komponen kosong atau ID ganda ditolak", () => {
  assert.throws(() => ujiMundurGaji([]), /satu atau dua/);
  assert.throws(() => ujiMundurGaji([periodeUji(), periodeUji()]), /ganda/);
  const data = periodeUji();
  data.acuan.push(data.acuan[0]);
  assert.throws(() => ujiMundurGaji([data]), /ganda/);
  data.acuan.pop();
  delete data.acuan[0].komponen.tf2;
  assert.throws(() => ujiMundurGaji([data]), /komponen acuan/i);
});
