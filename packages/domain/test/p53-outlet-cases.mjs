import assert from "node:assert/strict";
import { test } from "node:test";
import { hitungGajiOutlet } from "../src/hrd/rumus-gaji.ts";
import { acuanOutletNormal, hariOutlet, masukanOutlet, outletNormal } from "./p53-fixture.mjs";

test("P53 Outlet: gaji normal cocok per komponen dengan angka pembanding Sheet", () => {
  assert.deepEqual(hitungGajiOutlet(outletNormal()).komponen, acuanOutletNormal);
});

test("P53 Outlet: 20 menit masih ringan, 21 menit berat, dan denda ganda setelah kejadian kelima", () => {
  for (const jumlah of [5, 6]) {
    const hari = Array.from({ length: jumlah }, (_, i) =>
      hariOutlet(`2026-11-0${i + 1}`, i === 0 ? "10:06" : "10:05", "21:45", {
        bandingLupaAbsen: i === 5,
      }));
    const masukan = masukanOutlet({ hari });
    masukan.penyesuaian.tanggalAtribut = hari.map(baris => baris.tanggal);
    const hasil = hitungGajiOutlet(masukan).komponen;
    assert.equal(hasil.kejadianTelat, jumlah);
    assert.equal(hasil.dendaTelat, jumlah === 5 ? 45000 : 100000);
    assert.equal(hasil.dendaAtribut, jumlah === 5 ? 25000 : 60000);
    if (jumlah === 6) {
      hari[5].bandingTelat = true;
      const disetujui = hitungGajiOutlet(masukan).komponen;
      assert.equal(disetujui.kejadianTelat, 5);
      assert.equal(disetujui.dendaTelat, 45000);
      assert.equal(disetujui.hadir, 6);
    }
  }
});

test("P53 Outlet: banding tanpa absen memberi satu hari, banding Telat menghapus denda", () => {
  const masukan = masukanOutlet({ hari: [
    hariOutlet("2026-11-01", null, null, { bandingLupaAbsen: true }),
    hariOutlet("2026-11-02", "10:06", "21:45", { bandingTelat: true }),
  ] });
  const hasil = hitungGajiOutlet(masukan).komponen;
  assert.equal(hasil.hadir, 2);
  assert.equal(hasil.jamReguler, 24);
  assert.equal(hasil.dendaTelat, 0);
  masukan.hari.push(masukan.hari[0]);
  assert.throws(() => hitungGajiOutlet(masukan), /gabungkan absensi/);
});

test("P53 Outlet: standar memakai jam maksimal, sedangkan aktual membulatkan bruto ke rupiah", () => {
  const masukan = masukanOutlet({ hari: [hariOutlet("2026-11-01", "09:45", "18:46")] });
  assert.equal(hitungGajiOutlet(masukan).komponen.gajiBruto, 36067);
  masukan.parameter.dasarJam = "standar";
  assert.equal(hitungGajiOutlet(masukan).komponen.gajiBruto, 48000);
});

test("P53 Outlet: tarif khusus Rp0 berbeda dari kosong dan label tunjangan ikut hasil", () => {
  const masukan = outletNormal();
  masukan.karyawan.jabatan = "SPV";
  assert.equal(hitungGajiOutlet(masukan).komponen.tunjanganJabatan, 250000);
  Object.assign(masukan.tarif.per_karyawan["UJI-OUT-01"], {
    tarif_jam_khusus: 0, tunjangan_khusus: 0, label_tunjangan: "Koordinator uji",
  });
  const hasil = hitungGajiOutlet(masukan);
  assert.equal(hasil.komponen.gajiBruto, 0);
  assert.equal(hasil.komponen.tunjanganJabatan, 0);
  assert.equal(hasil.labelTunjangan, "Koordinator uji");
  masukan.tarif.umum = null;
  assert.throws(() => hitungGajiOutlet(masukan), /tarif umum/);
});

test("P53 Outlet: probation dan empat tingkat keluar membagi gaji sesuai skema yang diberikan", () => {
  const masukan = masukanOutlet({ hari: [hariOutlet("2026-11-01"), hariOutlet("2026-11-02")] });
  masukan.karyawan.tanggalKeluar = "2026-11-01";
  const skema = [
    ["probation", 33600, 28400, 14400], ["resign_baik_baik", 48000, 14000, 0],
    ["dikeluarkan", 0, 24000, 24000], ["resign_mendadak_tanpa_hak", 0, 0, 0],
    ["resign_mendadak_sampai_sebulan", 0, 24000, 24000], ["resign_mendadak_lebih_sebulan", 0, 36000, 36000],
  ];
  for (const [jenis, tf1, tf2, sisa] of skema) {
    masukan.karyawan.skema = jenis;
    const hasil = hitungGajiOutlet(masukan).komponen;
    assert.equal(hasil.hadir, 1);
    assert.equal(hasil.tf1, tf1, jenis);
    assert.equal(hasil.tf2, tf2, jenis);
    assert.equal(hasil.sisaGajiPokok, sisa, jenis);
  }
});

test("P53 Outlet: tanpa absensi dan TF 2 minus tidak dibulatkan menjadi nol", () => {
  const masukan = masukanOutlet();
  masukan.penyesuaian.potonganLain = 1500;
  const hasil = hitungGajiOutlet(masukan).komponen;
  assert.equal(hasil.hadir, 0);
  assert.equal(hasil.tf1, 0);
  assert.equal(hasil.tf2, -1500);
  assert.equal(hasil.total, -1500);
});

test("Keputusan 137: Outlet tanpa jam pulang baru dihitung setelah banding lupa absen disetujui", () => {
  const hari = hariOutlet("2026-11-01", "09:45", null, { lemburDisetujui: true });
  const masukan = masukanOutlet({ hari: [hari] });
  const hasil = hitungGajiOutlet(masukan).komponen;
  for (const komponen of ["hadir", "jamReguler", "gajiBruto", "hariLembur", "transport", "makan", "tf1", "tf2", "total"]) {
    assert.equal(hasil[komponen], 0, komponen);
  }

  hari.bandingLupaAbsen = true;
  const disetujui = hitungGajiOutlet(masukan).komponen;
  assert.equal(disetujui.hadir, 1);
  assert.equal(disetujui.jamReguler, 12);
  assert.equal(disetujui.gajiBruto, 48000);
});

test("P53 Outlet: shift 21.00–07.00 dibayar 10 jam ketika durasi Majoo menyatakan 600 menit", () => {
  const hari = hariOutlet("2026-11-30", "21:00", "07:00");
  const hitung = () => hitungGajiOutlet(masukanOutlet({ hari: [hari] })).komponen;
  assert.equal(hitung().hadir, 0);
  hari.durasiMajooMenit = 600;
  const hasil = hitung();
  assert.equal(hasil.hadir, 1);
  assert.equal(hasil.jamReguler, 10);
  assert.equal(hasil.gajiBruto, 40000);
  assert.equal(hasil.dendaTelat, 0);
  hari.status = "menunggu";
  assert.equal(hitung().hadir, 0);
});

test("P53 Outlet: hari sah dengan durasi di bawah 60 menit mengikuti pengganti jam maksimal Sheet", () => {
  const jamDibayar = (pulang) => hitungGajiOutlet(masukanOutlet({
    hari: [hariOutlet("2026-11-01", "09:45", pulang)],
  })).komponen.jamReguler;
  assert.equal(jamDibayar("10:44"), 12);
  assert.equal(jamDibayar("10:45"), 1);
  assert.equal(jamDibayar(null), 0);
});
