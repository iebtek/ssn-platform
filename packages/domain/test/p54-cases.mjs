import assert from "node:assert/strict";
import { test } from "node:test";
import { bolehTutupGaji, kelayakanGaji, langkahGaji, periodeGaji, skemaGajiPeriode, statusGaji } from "../src/hrd/periode-gaji.ts";
import { batasiRincian, siapkanRekapGaji, tampilkanRekap } from "../src/hrd/rekap-gaji.ts";
import { jamOutlet, masukanCK, masukanOutlet } from "./p53-fixture.mjs";

const bulan = "2026-11-01";
const r = periodeGaji(bulan);
const jamCK = masukanCK().jamKerja.find((j) => j.jam_masuk === "07:00");
const calon = { id: "P54-UJI", nama: "Crew Uji", outlet: "Outlet Uji", outlet_id: "01", jabatan: "Staff",
  tanggal_tercatat: "2026-01-01", tanggal_keluar: null, wajib_absen: true, tampil_di_web: true,
  jenis_resign: null, skema_manual: null, hari: [], penyesuaian: masukanOutlet().penyesuaian };
const tanggal42 = "2026-11-17";
const sumber = {
  tarif: masukanOutlet().tarif, denda: masukanOutlet().dendaTelat,
  temuan: { perluDicek: 1, fotoBelum: 0, bandingMenunggu: 0, izinMenunggu: 0 },
};
const efektif = (tanggal, tambahan = {}) => ({
  tanggal, jam: jamOutlet, masuk: "10:22", pulang: "20:00", penolakan: null, banding: [], perlu_dicek: false,
  durasi: null, atribut: [], izin_hari: null, izin_sebagian: null, lembur: false, bagian_kosong: null,
  ...tambahan,
});

test("P54: batas kalender dan izin peran mengikuti tanggal WIB", () => {
  assert.throws(() => periodeGaji("2026-11"));
  assert.equal(r.akhir, "2026-11-30");
  assert.equal(r.batasBanding, "2026-12-02T23:59:00+07:00");
  assert.equal(langkahGaji(r, new Date(r.batasBanding), false, true, true), 0);
  for (const [tf1, tf2, akhir] of [[false, false, 1], [true, false, 2], [true, true, 3]]) {
    assert.equal(langkahGaji(r, new Date(r.bandingDitutup), false, tf1, tf2), akhir);
  }
  assert.equal(langkahGaji(r, new Date(r.bandingDitutup), true, false, false), 4);
  assert.equal(bolehTutupGaji("finance", r, new Date(r.bandingDitutup), false), false);
  assert.equal(bolehTutupGaji("manager", r, new Date(r.bandingDitutup), false), true);
  assert.equal(bolehTutupGaji("owner", r, new Date(r.bandingDitutup), true), false);
  const tahap = (status) => ({ status });
  assert.equal(statusGaji(tahap("dibayar"), tahap("dibayar")), "lengkap");
  assert.equal(statusGaji(tahap("dibayar"), tahap("menunggu")), "menunggu");
  assert.equal(statusGaji(tahap("dibayar"), null), "tf1");
  assert.equal(statusGaji(tahap("belum_dibayar"), null), "belum_dibayar");
  assert.equal(statusGaji(null, null), "belum_tersedia");
});

test("P54: karyawan Tampil nonwajib dan karyawan belum mulai dikecualikan dari perubahan otomatis", () => {
  const cek = (tambahan, terakhir) => kelayakanGaji({ ...calon, absenSahTerakhir: null, ...tambahan }, r, terakhir);
  assert.deepEqual(cek({}, null), { masukRekap: true, tidakTampil: false });
  assert.deepEqual(cek({}, tanggal42), { masukRekap: false, tidakTampil: true });
  assert.deepEqual(cek({ wajib_absen: false }, tanggal42), { masukRekap: true, tidakTampil: false });
  assert.deepEqual(cek({ tampil_di_web: false, absenSahTerakhir: tanggal42 }, tanggal42), { masukRekap: true, tidakTampil: false });
  for (const k of [{ tanggal_tercatat: "2026-11-18" }, { outlet_id: "HO" }, { tanggal_keluar: "2026-10-31" }]) {
    assert.deepEqual(cek(k, tanggal42), { masukRekap: false, tidakTampil: false });
  }
});

test("P54: skema periode memakai tanggal dan skema manual dari sumber karyawan", () => {
  const cek = (tambahan) => skemaGajiPeriode({ ...calon, ...tambahan }, r.akhir);
  assert.equal(cek({ tanggal_tercatat: "2026-09-01" }), "probation");
  assert.equal(cek({ jenis_resign: "baik-baik" }), "resign_baik_baik");
  assert.equal(cek({ jenis_resign: "dikeluarkan" }), "dikeluarkan");
  assert.equal(cek({ jenis_resign: "mendadak" }), null);
  assert.equal(cek({ tanggal_keluar: "2026-11-30" }), null);
  for (const [teks, skema] of [
    ["Normal", "normal"], ["Resign baik-baik", "resign_baik_baik"], ["Dikeluarkan (50%)", "dikeluarkan"],
    ["Resign mendadak (0%)", "resign_mendadak_tanpa_hak"], ["Resign mendadak (50%)", "resign_mendadak_sampai_sebulan"],
    ["Resign mendadak (75%)", "resign_mendadak_lebih_sebulan"], ["Skema uji", null],
  ]) assert.equal(cek({ skema_manual: teks }), skema);
  for (const [mulai, skema] of [["2026-11-27", "resign_mendadak_tanpa_hak"],
    ["2026-10-31", "resign_mendadak_sampai_sebulan"], ["2026-10-29", "resign_mendadak_lebih_sebulan"]]) {
    assert.equal(cek({ tanggal_tercatat: mulai, tanggal_keluar: r.akhir, jenis_resign: "mendadak" }), skema);
  }
});

test("P54: absen perlu dicek tidak dibayar, 137 dan 138 memakai P53", () => {
  const outlet = { ...calon, hari: [
    efektif(tanggal42, { atribut: ["Topi", "Apron"] }),
    efektif("2026-11-18", { perlu_dicek: true, atribut: ["Topi"] }),
    efektif("2026-11-19", { pulang: null, bagian_kosong: "pulang" }),
  ] };
  const ck = { ...calon, id: "P54-CK", outlet_id: "00", hari: [
    efektif(tanggal42, { jam: jamCK, masuk: "07:00", pulang: "15:30", banding: [{ status: "Disetujui", rincian: "lupa_absen" }] }),
  ] };
  const snapshot = siapkanRekapGaji(bulan, { ...sumber, orang: [outlet, ck, { ...calon, id: "P54-idle" }] });
  assert.equal(snapshot.temuan.absenKosong, 1);
  assert.deepEqual(snapshot.tidakTampil, ["P54-idle"]);
  const [hasilOutlet, hasilCK] = snapshot.orang.map((o) => o.hasil.komponen);
  assert.equal(hasilOutlet.hadir, 1);
  assert.equal(hasilOutlet.kejadianAtribut, 2);
  assert.equal(hasilCK.jamReguler, 8);
  assert.equal(hasilCK.menitLemburCK, 30);

  const overlay = { tf1Beku: { [calon.id]: 100 }, bayar: [], slip: {}, seblak: null };
  const aktif = tampilkanRekap(snapshot, overlay, null, "tanda");
  assert.equal(aktif.orang[0].nominal.tf1, 100);
  assert.equal(aktif.orang[0].nominal.tf2, hasilOutlet.tf2);
  assert.equal(tampilkanRekap(snapshot, overlay, "waktu tutup", null).orang[0].nominal.tf1, hasilOutlet.tf1);
  assert.equal(batasiRincian(aktif, "manager").orang[0].hasil, null);
  assert.equal(batasiRincian(aktif, "finance").orang[0].nominal.tf1, 100);
});

test("P54: skema atau tarif yang belum tersedia tidak menjadi nominal rekaan", () => {
  const k = { ...calon, wajib_absen: false };
  const hasil = siapkanRekapGaji(bulan, { ...sumber, tarif: { ...sumber.tarif, umum: null },
    orang: [k, { ...k, id: "P54-skema", skema_manual: "uji" }] });
  assert.deepEqual(hasil.orang.map((o) => o.hasil), [null, null]);
  assert.match(hasil.orang[0].alasan, /Tarif/);
  assert.match(hasil.orang[1].alasan, /Skema/);
});

test("P54: hanya koreksi banding TF 2 menambah selisih TF 1 yang sudah beku", () => {
  const outlet = { ...calon, hari: [
    efektif(tanggal42, { masuk: "09:45", pulang: "21:45" }),
    efektif("2026-11-22", { masuk: "09:45", pulang: "21:45", koreksi_tf2: true }),
  ] };
  const snapshot = siapkanRekapGaji(bulan, { ...sumber, orang: [outlet] });
  const data = tampilkanRekap(snapshot, { tf1Beku: { [calon.id]: 100 }, bayar: [], slip: {}, seblak: null }, null, "tanda");
  assert.equal(data.orang[0].koreksiTf2, 48000);
  assert.equal(data.orang[0].nominal.tf2, snapshot.orang[0].hasil.komponen.tf2 + 48000);
  assert.equal(data.orang[0].nominal.total, data.orang[0].nominal.tf2 + 100);
});

test("P54: shift Outlet 20.00–06.00 yang disahkan masuk rekap dan atribut terhitung", () => {
  const malam = { ...calon, hari: [efektif(tanggal42, {
    masuk: "20:00", pulang: "06:00", durasi: 600, atribut: ["Topi"],
  })] };
  const siang = { ...calon, id: "P54-siang", hari: [efektif(tanggal42)] };
  const hasil = siapkanRekapGaji(bulan, { ...sumber, orang: [malam, siang] });
  assert.deepEqual(hasil.tidakTampil, []);
  assert.equal(hasil.orang.length, 2);
  const komponen = hasil.orang.find((o) => o.id === malam.id).hasil.komponen;
  assert.equal(komponen.hadir, 1);
  assert.equal(komponen.jamReguler, 10);
  assert.equal(komponen.kejadianAtribut, 1);
  assert.equal(komponen.kejadianTelat, 0);
});

test("P54: penerima resmi dan TF 1 beku bertahan tanpa menciptakan tagihan baru", () => {
  const sah = { ...calon, hari: [efektif(tanggal42)] };
  const dikoreksi = ["bayar1", "beku", "bayar2", "menunggu", "belum"].map((id) => ({
    ...calon, id, tampil_di_web: false, hari: [efektif(tanggal42, { penolakan: "foto_ditolak" })],
  }));
  const overlay = {
    tf1Beku: { beku: 12000 }, slip: {}, seblak: null,
    bayar: [
      { karyawan_id: "bayar1", tahap: 1, status: "dibayar", nominal: 10000 },
      { karyawan_id: "bayar2", tahap: 2, status: "dibayar", nominal: 7000 },
      { karyawan_id: "menunggu", tahap: 2, status: "menunggu" },
      { karyawan_id: "belum", tahap: 1, status: "belum_dibayar", nominal: 8000 },
    ],
  };
  const snapshot = siapkanRekapGaji(bulan, { ...sumber, orang: [sah, ...dikoreksi] }, overlay);
  const aktif = tampilkanRekap(snapshot, overlay, null, "tanda");
  const nominal = (id) => aktif.orang.find((o) => o.id === id).nominal;
  assert.equal(aktif.orang.length, 6);
  assert.deepEqual(nominal("bayar1"), { tf1: 10000, tf2: null, total: null });
  assert.deepEqual(nominal("beku"), { tf1: 12000, tf2: null, total: null });
  assert.deepEqual(nominal("bayar2"), { tf1: null, tf2: 7000, total: null });
  assert.deepEqual(nominal("menunggu"), { tf1: null, tf2: null, total: null });
  assert.deepEqual(nominal("belum"), { tf1: 8000, tf2: null, total: null });
  assert.equal(statusGaji(null, overlay.bayar[1]), "tf2");
  assert.ok(aktif.orang.filter((o) => o.riwayatTransfer).every((o) => o.hasil === null));
  const arsip = tampilkanRekap({ ...snapshot, orang: aktif.orang }, { ...overlay, tf1Beku: { beku: 9 } }, "ditutup", null);
  assert.deepEqual(arsip.orang.find((o) => o.id === "beku").nominal, nominal("beku"));
});

test("P54: absen bulan lebih baru mengeluarkan Crew dari calon Tidak tampil", () => {
  const sah = { ...calon, hari: [efektif(tanggal42)] };
  const nonaktif = { ...calon, id: "P54-idle" };
  const sudahMasuk = { ...calon, id: "P54-masuk-baru", absen_lebih_baru: true };
  const hasil = siapkanRekapGaji(bulan, { ...sumber, orang: [sah, nonaktif, sudahMasuk] });
  assert.deepEqual(hasil.tidakTampil, ["P54-idle"]);
});

test("P54: pembayaran resmi setelah tutup tersedia terpisah dari snapshot dan slip", () => {
  const k = { ...calon, hasil: null, alasan: null, terlambat: [], riwayatTransfer: true,
    nominalTercatat: { tf1: 12000, tf2: null, total: null } };
  const snapshot = { bulan, orang: [k], temuan: { ...sumber.temuan, absenKosong: 0 }, tidakTampil: [] };
  const slip = { versi: 1, terbit_pada: "2026-12-10", isi: { ...k, nominalTercatat: { tf1: 12000, tf2: 5000, total: 17000 } } };
  const overlay = {
    bayar: [{ karyawan_id: k.id, tahap: 2, status: "dibayar", nominal: 7500 }],
    tf1Beku: { [k.id]: 12000 }, slip: { [k.id]: slip }, seblak: null,
  };
  const data = tampilkanRekap(snapshot, overlay, "ditutup", null);
  assert.deepEqual(data.orang[0].nominal, { tf1: 12000, tf2: null, total: null });
  assert.equal(data.bayar[0].nominal, 7500);
  assert.deepEqual(data.slip[k.id].isi.nominalTercatat, { tf1: 12000, tf2: 5000, total: 17000 });
  for (const peran of ["owner", "hrd", "finance"]) assert.equal(batasiRincian(data, peran).bayar[0].nominal, 7500);
  const manager = batasiRincian(data, "manager");
  assert.equal(manager.bayar[0].status, "dibayar");
  assert.equal(manager.bayar[0].nominal, undefined);
  assert.deepEqual(manager.slip[k.id], slip);
});
