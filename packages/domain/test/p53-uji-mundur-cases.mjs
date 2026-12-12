import assert from "node:assert/strict";
import { test } from "node:test";
import { ujiMundurGaji } from "../src/hrd/uji-mundur-gaji.ts";
import { hariCK, hariOutlet, masukanCK, masukanOutlet, periodeUjiGajiFiktif } from "./p53-fixture.mjs";

const periodeUji = () => periodeUjiGajiFiktif()[0];

test("P53 uji mundur: cocok untuk Outlet dan CK, termasuk saat batch yang sama diulang", () => {
  const input = periodeUjiGajiFiktif();
  const harapan = {
    lulus: true,
    periode: [
      { bulan: "2026-11-01", barisSheet: 2, barisHitung: 2, selisih: [] },
      { bulan: "2026-12-01", barisSheet: 1, barisHitung: 1, selisih: [] },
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

test("Keputusan 137: selisih historis Outlet tanpa jam pulang tetap dilaporkan per orang dan agregat", () => {
  const data = periodeUji();
  data.masukan[0] = masukanOutlet({ hari: [
    hariOutlet("2026-11-10", "09:45", null),
    hariOutlet("2026-11-11"),
  ] });
  // Sheet lama menghitung baris tanpa pulang dan hari lengkap, masing-masing 12 jam.
  data.acuan[0].komponen = {
    ...data.acuan[0].komponen,
    hadir: 2, jamReguler: 24, hariLembur: 0, gajiBruto: 96000,
    kejadianTelat: 0, dendaTelat: 0, kejadianAtribut: 0, dendaAtribut: 0, totalDenda: 0,
    gajiPokokBersih: 96000, tf1: 96000, transport: 8000, makan: 20000, tunjanganLembur: 0,
    setorTunai: 0, rewardCheckpoint: 0, loyalitas: 0, bonus: 0, selisihStok: 0, potonganLain: 0,
    tf2: 28000, total: 124000,
  };
  const laporan = ujiMundurGaji([data]);
  assert.equal(laporan.lulus, false);
  assert.equal(laporan.periode[0].barisHitung, 2);
  const selisih = laporan.periode[0].selisih;
  assert.ok(selisih.every(hasil => hasil.jenis === "agregat" || hasil.id === "UJI-OUT-01"));
  for (const [komponen, kolom, sheet, hitung] of [
    ["hadir", "J", 2, 1], ["jamReguler", "K", 24, 12],
    ["tf1", "U", 96000, 48000], ["tf2", "AH", 28000, 14000], ["total", "AI", 124000, 62000],
  ]) {
    const beda = hitung - sheet;
    assert.deepEqual(selisih.find(hasil => hasil.jenis === "komponen" && hasil.komponen === komponen), {
      jenis: "komponen", id: "UJI-OUT-01", komponen, kolom, sheet, hitung, selisih: beda,
    });
    assert.equal(selisih.find(hasil => hasil.jenis === "agregat" && hasil.komponen === komponen)?.selisih, beda);
  }
});

test("Keputusan 138: uji mundur CK cocok dengan Sheet untuk 8 jam reguler dan 30 menit lembur", () => {
  const data = periodeUji();
  data.masukan = [masukanCK({ hari: [hariCK("2026-11-17", "07:00", "15:30", { bandingLupaAbsen: true })] })];
  data.acuan = [{
    id: "UJI-CK-01",
    komponen: {
      hadir: 1, jamReguler: 8, hariLembur: 0, menitLemburCK: 30,
      gajiBruto: 40000, kejadianTelat: 0, dendaTelat: 0, kejadianAtribut: 0, dendaAtribut: 0,
      totalDenda: 0, gajiPokokBersih: 40000, fraksiTf1: 1, tf1: 40000, berhakTunjangan: 1,
      transport: 7500, makan: 0, tunjanganJabatan: 0, tunjanganLembur: 3250, setorTunai: 0,
      rewardCheckpoint: 0, loyalitas: 0, bonus: 0, sisaGajiPokok: 0, selisihStok: 0, potonganLain: 0,
      tf2: 10750, total: 50750,
    },
  }];
  assert.deepEqual(ujiMundurGaji([data]), {
    lulus: true, periode: [{ bulan: data.bulan, barisSheet: 1, barisHitung: 1, selisih: [] }],
  });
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

test("P53: status Menunggu ditahan di aplikasi dan terlihat sebagai selisih jika Sheet menghitungnya", () => {
  const data = periodeUji();
  data.masukan[0].hari.push(hariOutlet("2026-11-05", "09:45", "21:45", { status: "menunggu" }));
  // K memberi 1 untuk catatan ini. V, transport dan makan bertambah seperti satu hari penuh di Sheet.
  const sheet = data.acuan[0].komponen;
  for (const [komponen, tambahan] of [
    ["hadir", 1], ["jamReguler", 12], ["gajiBruto", 48000], ["gajiPokokBersih", 48000],
    ["tf1", 48000], ["transport", 4000], ["makan", 10000], ["tf2", 14000], ["total", 62000],
  ]) sheet[komponen] += tambahan;

  const laporan = ujiMundurGaji([data]);
  assert.equal(laporan.lulus, false);
  const selisih = laporan.periode[0].selisih;
  assert.deepEqual(selisih.find(hasil => hasil.jenis === "komponen" && hasil.komponen === "hadir"), {
    jenis: "komponen", id: "UJI-OUT-01", komponen: "hadir", kolom: "J", sheet: 5, hitung: 4, selisih: -1,
  });
  assert.equal(selisih.find(hasil => hasil.jenis === "agregat" && hasil.komponen === "total")?.selisih, -62000);
});
