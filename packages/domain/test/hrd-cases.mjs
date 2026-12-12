import assert from "node:assert/strict";
import { test } from "node:test";
import {
  bolehAbsenkan, kebutuhanAbsen, lokasiAbsen, perluAlasanCepat, waktuKejadianAbsen,
} from "../src/hrd/absensi.ts";
import { nominalLemburGaji, tarifGajiBerlaku, tarifKaryawanKosong } from "../src/hrd/tarif-gaji.ts";

test("absen masuk tetap terbuka saat pengumuman belum dibaca, tetapi absen pengganti harus lengkap", () => {
  const crew = { aktif: true, outlet_id: "01" };
  assert.equal(bolehAbsenkan(crew, { ...crew }), true);
  assert.equal(bolehAbsenkan({ ...crew, aktif: false }, crew), false);
  assert.equal(bolehAbsenkan(crew, { ...crew, outlet_id: "02" }), false);

  const tanpaTitik = lokasiAbsen(0, null);
  assert.equal(tanpaTitik, "titik_belum_ada");
  assert.equal(lokasiAbsen(null, 100), "gps_gagal");
  assert.equal(lokasiAbsen(100, 100), "dalam_radius");
  assert.equal(lokasiAbsen(101, 100), "luar_radius");

  const masuk = {
    jenis: "masuk", masuk: false, pulang: false, lokasi: tanpaTitik,
    cepat: false, foto: false, wakil: true, pengumuman: true,
    alasanLokasi: "   ", alasanWakil: "   ", sebabCepat: "", alasanCepat: "",
  };
  assert.deepEqual(kebutuhanAbsen(masuk), {
    urutan: false, tertahan: false, foto: true, lokasi: true, wakil: true, cepat: false,
  });
  const lengkap = { ...masuk, foto: true, alasanLokasi: "Titik outlet kosong", alasanWakil: "Perangkat rusak" };
  assert.deepEqual(kebutuhanAbsen(lengkap), {
    urutan: false, tertahan: false, foto: false, lokasi: false, wakil: false, cepat: false,
  });
  const pulang = { ...lengkap, jenis: "pulang", masuk: true, cepat: true, sebabCepat: "Izin", alasanCepat: "  ya " };
  assert.deepEqual(kebutuhanAbsen(pulang), {
    urutan: false, tertahan: true, foto: false, lokasi: false, wakil: false, cepat: true,
  });
  assert.deepEqual(kebutuhanAbsen({ ...pulang, pulang: true, pengumuman: false, alasanCepat: "Uji" }), {
    urutan: true, tertahan: false, foto: false, lokasi: false, wakil: false, cepat: false,
  });
});

test("absen menolak waktu offline kosong, kedaluwarsa, atau tidak berhingga", () => {
  const server = Date.parse("2026-12-12T09:00:00Z");
  const batas = server - 3 * 86_400_000;
  assert.equal(waktuKejadianAbsen(server, false, 0), server);
  assert.equal(waktuKejadianAbsen(server, true, 0), null);
  assert.equal(waktuKejadianAbsen(server, true, Infinity), null);
  assert.equal(waktuKejadianAbsen(server, true, batas - 1), null);
  assert.equal(waktuKejadianAbsen(server, true, batas), batas);
  assert.equal(waktuKejadianAbsen(server, true, server + 1), server);

  assert.equal(perluAlasanCepat("pulang", "14:29", "15:00", 30), true);
  assert.equal(perluAlasanCepat("pulang", "14:30", "15:00", 30), false);
  assert.equal(perluAlasanCepat("pulang", "14:29", "", 30), false);
  assert.equal(perluAlasanCepat("masuk", "14:29", "15:00", 30), false);
});

test("tarif pribadi nol mengalahkan tarif outlet dan lembur menit hanya berlaku di CK", () => {
  const umum = {
    outlet: { tarif_jam: 4000, transport_harian: 4200, uang_makan_harian: 10000, lembur_harian: 10100,
      tunjangan_spv: 250000, tunjangan_wakil_spv: 150000, denda_atribut: 5000 },
    ck: { tarif_jam: 5000, transport_harian: 7500, lembur_jam: 6560 },
  };
  const karyawan = { outlet_id: "01", jabatan: "Wakil SPV" };
  const pribadi = { ...tarifKaryawanKosong, tunjangan_khusus: 0, label_tunjangan: "Penyesuaian uji",
    tarif_jam_khusus: 0, loyalitas: 40000, setor_tunai_tetap: 30000 };
  const outlet = tarifGajiBerlaku(umum, pribadi, karyawan);
  assert.deepEqual(outlet, {
    tarif_jam: 0, transport_harian: 4200, uang_makan_harian: 10000, tunjangan_jabatan: 0,
    label_tunjangan: "Penyesuaian uji", loyalitas: 40000, setor_tunai: 30000,
    denda_atribut: 5000, lembur_harian: 10100, lembur_jam_ck: null,
  });
  assert.equal(tarifGajiBerlaku(umum, tarifKaryawanKosong, karyawan).tunjangan_jabatan, 150000);
  assert.equal(nominalLemburGaji(outlet, 2, 17), 20200);

  const ck = tarifGajiBerlaku(umum, { ...tarifKaryawanKosong, label_tunjangan: "Penyesuaian uji" }, { ...karyawan, outlet_id: "00" });
  assert.deepEqual(ck, {
    tarif_jam: 5000, transport_harian: 7500, uang_makan_harian: null, tunjangan_jabatan: 0,
    label_tunjangan: null, loyalitas: 0, setor_tunai: 0, denda_atribut: null,
    lembur_harian: 10100, lembur_jam_ck: 6560,
  });
  assert.equal(nominalLemburGaji(ck, 2, 17), 22059);
});
