import assert from "node:assert/strict";
import { test } from "node:test";
import { bolehTutupGaji, kelayakanGaji, langkahGaji, periodeGaji, skemaGajiPeriode, statusGaji } from "../src/hrd/periode-gaji.ts";
import { batasiRincian, bekukanRekapGaji, siapkanRekapGaji, tampilkanRekap, tarifAtributDariSlip } from "../src/hrd/rekap-gaji.ts";
import { bekukanPayslip } from "../src/hrd/payslip.ts";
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
  assert.equal(hasilOutlet.kejadianAtribut, 0);
  assert.equal(hasilCK.jamReguler, 8);
  assert.equal(hasilCK.menitLemburCK, 30);

  const overlay = { tf1Beku: { [calon.id]: 100 }, bayar: [], slip: {}, seblak: null };
  const aktif = tampilkanRekap(snapshot, overlay, null, "tanda");
  assert.equal(aktif.orang[0].nominal.tf1, 100);
  assert.equal(aktif.orang[0].nominal.tf2, hasilOutlet.tf2);
  const arsip = bekukanRekapGaji(snapshot, overlay.tf1Beku);
  assert.equal(tampilkanRekap(arsip, overlay, "waktu tutup", null).orang[0].nominal.tf1, 100);
  assert.equal(batasiRincian(aktif, "manager").orang[0].hasil, null);
  assert.equal(batasiRincian(aktif, "finance").orang[0].nominal.tf1, 100);
});

test("P58-B: keterangan slip hanya menambah data; denda resmi tetap dari komponen", () => {
  const hari = [...[1, 2, 3, 4, 5].map((i) => efektif("2026-11-0" + i, { masuk: "09:56" })),
    efektif(tanggal42), efektif("2026-11-18", { banding: [{ status: "Disetujui", rincian: "telat" }] })];
  const overlay = { tf1Beku: {}, bayar: [], slip: {}, seblak: null };
  const orang = { ...calon, hari, penyesuaian: { ...calon.penyesuaian, bonus: 100000 } };
  const rekap = (tambahan) => tampilkanRekap(siapkanRekapGaji(bulan, { ...sumber,
    orang: [{ ...orang, penyesuaian: { ...orang.penyesuaian, ...tambahan } }] }), overlay, null, "t");
  const keterangan = { catatan: "Catatan uji", selisihDibagi: true };
  const data = rekap(keterangan);
  const [{ hasil, rincianSlip }] = data.orang;
  assert.deepEqual(hasil, rekap({}).orang[0].hasil);
  assert.deepEqual({ catatan: rincianSlip.catatan, selisihDibagi: rincianSlip.selisihDibagi }, keterangan);
  assert.deepEqual(rincianSlip.jamKerja, ["09.45–21.45"]);
  assert.deepEqual(rincianSlip.aturanTelat, { lebihDari: 5, pengali: 2 });
  assert.deepEqual(rincianSlip.telat.map((t) => [t.masuk, t.denda, t.dibatalkan]),
    [...Array(5).fill(["09.56", 5000, false]), ["10.22", 25000, false], ["10.22", 0, true]]);
  assert.equal(rincianSlip.telat.at(-1).menit, rincianSlip.telat.at(-2).menit);
  assert.equal(hasil.komponen.dendaTelat, 100000);
  assert.deepEqual(bekukanPayslip(data.orang[0]).rincianSlip, rincianSlip);
  assert.equal(batasiRincian(data, "manager").orang[0].rincianSlip, undefined);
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

test("P88: pembanding Banding memakai tarif resmi lama dan ambang ganda", () => {
  const outlet = { ...calon, hari: ["17", "18", "19"].map((tanggal, i) => efektif("2026-11-" + tanggal, {
    masuk: "09:45", pulang: "21:45", atribut_lama: ["Topi", "Apron"], koreksi_tf2: i === 2,
  })) };
  const susun = (tarif, mode, lama, orang = outlet) => siapkanRekapGaji(bulan, {
    ...sumber, orang: [orang], tarif: { ...sumber.tarif, umum: { ...sumber.tarif.umum,
      outlet: { ...sumber.tarif.umum.outlet, denda_atribut: tarif } } },
  }, undefined, mode, lama).orang[0];
  const tersimpan = susun(5000, "pembanding-slip-lama");
  const aktif = susun(7000, "aktif");
  const tarifLama = tarifAtributDariSlip({ isi: tersimpan });
  assert.equal(tersimpan.hasil.komponen.dendaAtribut, 60000);
  assert.equal(aktif.koreksiTf2, 48000);
  assert.equal(tersimpan.koreksiTf2, 8000);
  assert.equal(susun(7000, "pembanding-slip-lama").koreksiTf2, -8000);
  const tarifHistoris = new Map([[outlet.id, tarifLama]]);
  assert.equal(susun(7000, "pembanding-slip-lama", tarifHistoris).koreksiTf2, 8000);
  const hariTambahan = { ...outlet, hari: [...outlet.hari, efektif("2026-11-20", { masuk: "09:45", pulang: "21:45" })] };
  const pembandingHariBaru = susun(7000, "pembanding-slip-lama", tarifHistoris, hariTambahan);
  assert.equal(pembandingHariBaru.koreksiTf2, tersimpan.koreksiTf2);
  assert.equal(pembandingHariBaru.hasil.komponen.dendaAtribut, tersimpan.hasil.komponen.dendaAtribut);
  assert.equal(pembandingHariBaru.hasil.komponen.hadir, tersimpan.hasil.komponen.hadir + 1);
  assert.equal(pembandingHariBaru.hasil.komponen.gajiBruto - tersimpan.hasil.komponen.gajiBruto, 48000);
  assert.equal(tarifAtributDariSlip({ isi: { hasil: { komponen: { kejadianAtribut: 6, dendaAtribut: 60001 } } } }), undefined);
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
  assert.equal(komponen.kejadianAtribut, 0);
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
  assert.deepEqual(nominal("beku"), { tf1: 12000, tf2: null, total: null });
  for (const id of ["bayar1", "bayar2", "menunggu", "belum"]) assert.equal(nominal(id), null);
  assert.equal(statusGaji(null, overlay.bayar[1]), "tf2");
  assert.ok(aktif.orang.filter((o) => o.riwayatTransfer).every((o) => o.hasil === null));
  const arsip = bekukanRekapGaji(snapshot, overlay.tf1Beku);
  const baru = { ...overlay, tf1Beku: { beku: 9 }, bayar: overlay.bayar.map((t) => t.karyawan_id === "menunggu"
    ? { ...t, status: "dibayar", nominal: 86754 } : t) };
  for (const [data, terbaru] of [[aktif, overlay], [tampilkanRekap(arsip, baru, "ditutup", null), baru]]) {
    assert.deepEqual(data.orang.map((o) => o.nominal), aktif.orang.map((o) => o.nominal));
    assert.equal(data.orang.find((o) => o.id === "menunggu").riwayatTransfer, true);
    assert.equal(batasiRincian(data, "finance").bayar[2].nominal, terbaru.bayar[2].nominal);
    const manager = batasiRincian(data, "manager");
    assert.equal(manager.bayar[2].status, terbaru.bayar[2].status);
    assert.ok(manager.bayar.every((t) => t.nominal === undefined));
  }
});

test("P54: absen bulan lebih baru mengeluarkan Crew dari calon Tidak tampil", () => {
  const sah = { ...calon, hari: [efektif(tanggal42)] };
  const nonaktif = { ...calon, id: "P54-idle" };
  const sudahMasuk = { ...calon, id: "P54-masuk-baru", absen_lebih_baru: true };
  const hasil = siapkanRekapGaji(bulan, { ...sumber, orang: [sah, nonaktif, sudahMasuk] });
  assert.deepEqual(hasil.tidakTampil, ["P54-idle"]);
});

test("P54: nominal resmi berbeda dari hitungan aktif dan arsip, serta slip terbit tetap utuh", () => {
  const k = { ...calon, hari: [
    efektif(tanggal42, { masuk: "09:45", pulang: "21:45" }),
    efektif("2026-11-22", { masuk: "09:45", pulang: "21:45", koreksi_tf2: true }),
  ] };
  const overlay = {
    bayar: [
      { karyawan_id: k.id, tahap: 1, status: "dibayar", nominal: 123456 },
      { karyawan_id: k.id, tahap: 2, status: "menunggu", nominal: 234567 },
    ],
    tf1Beku: { [k.id]: 72000 }, slip: {}, seblak: null,
  };
  const snapshot = siapkanRekapGaji(bulan, { ...sumber, orang: [k] }, overlay);
  const baris = snapshot.orang[0];
  const tf2 = baris.hasil.komponen.tf2 + 48000;
  const hitung = { tf1: 72000, tf2, total: 72000 + tf2 };
  const arsip = bekukanRekapGaji(snapshot, overlay.tf1Beku);
  assert.deepEqual(arsip.orang[0].nominalHitung, hitung);
  assert.doesNotMatch(JSON.stringify(arsip), /nominalTercatat|123456|234567/);

  const slip = { versi: 1, terbit_pada: "2026-12-10", isi: {
    ...baris, nominalTercatat: { tf1: 72000, tf2: 5000, total: 77000 },
  } };
  const terbaru = { ...overlay, tf1Beku: { [k.id]: 70000 }, slip: { [k.id]: slip },
    bayar: [overlay.bayar[0], { ...overlay.bayar[1], status: "dibayar", nominal: 345678 }],
  };
  const aktif = tampilkanRekap(snapshot, overlay, null, "tanda");
  const tutup = tampilkanRekap(arsip, terbaru, "ditutup", null);
  for (const [data, resmi] of [[aktif, overlay.bayar], [tutup, terbaru.bayar]]) {
    for (const peran of ["owner", "hrd", "finance", "manager"]) {
      const sajian = batasiRincian(data, peran);
      assert.deepEqual(sajian.orang[0].nominal, hitung);
      assert.deepEqual(sajian.orang[0].nominalTercatat, hitung);
      assert.equal(sajian.orang[0].tf1Dibekukan, true);
      assert.deepEqual(sajian.bayar.map((t) => t.status), resmi.map((t) => t.status));
      if (peran === "manager") {
        assert.equal(sajian.orang[0].hasil, null);
        assert.equal(sajian.orang[0].bolehRinci, false);
        assert.doesNotMatch(JSON.stringify(sajian), /123456|234567|345678/);
      } else {
        assert.deepEqual(sajian.bayar.map((t) => t.nominal), resmi.map((t) => t.nominal));
      }
    }
  }
  assert.deepEqual(batasiRincian(tutup, "manager").slip[k.id], slip);
});

test("P54: arsip lama membaca komponen tersimpan ketika angka rekap lama mungkin tercampur", () => {
  const k = { ...calon, hari: [efektif(tanggal42)] };
  const snapshot = siapkanRekapGaji(bulan, { ...sumber, orang: [k] });
  const { tf1, tf2 } = snapshot.orang[0].hasil.komponen;
  snapshot.orang[0].nominalTercatat = { tf1: 123456, tf2: 234567, total: 358023 };
  const overlay = { bayar: [], tf1Beku: { [k.id]: 345678 }, slip: {}, seblak: null };
  const arsip = tampilkanRekap(snapshot, overlay, "ditutup", null);
  assert.deepEqual(arsip.orang[0].nominal, { tf1, tf2, total: tf1 + tf2 });
  assert.doesNotMatch(JSON.stringify(arsip.orang), /123456|234567|345678/);
});

test("P88: atribut lama dan ambang ganda tidak masuk TF 2 terbuka, Banding dipulihkan sekali", () => {
  const atribut = ["Topi", "Apron", "Sepatu"];
  const orang = { ...calon, skema_manual: "Normal", hari: [
    efektif("2026-11-17", { atribut_lama: atribut }),
    efektif("2026-11-18", { atribut_lama: atribut }),
    efektif("2026-11-22", { masuk: "09:45", pulang: "21:45", koreksi_tf2: true }),
  ] };
  const data = { ...sumber, orang: [orang] };
  const overlay = { tf1Beku: { [calon.id]: 50000 }, bayar: [], slip: {}, seblak: null };
  const lama = siapkanRekapGaji(bulan, data, overlay, "pembanding-slip-lama");
  const aktif = siapkanRekapGaji(bulan, data, overlay);
  const pembanding = tampilkanRekap(lama, overlay, null, "uji").orang[0];
  const baru = tampilkanRekap(aktif, overlay, null, "uji").orang[0];
  assert.equal(pembanding.hasil.komponen.dendaAtribut, 60000);
  assert.equal(baru.hasil.komponen.dendaAtribut, 0);
  assert.ok(baru.hasil.komponen.dendaTelat > 0);
  assert.equal(baru.hasil.komponen.dendaTelat, pembanding.hasil.komponen.dendaTelat);
  assert.equal(baru.nominal.tf1, 50000);
  assert.equal(baru.koreksiTf2, pembanding.koreksiTf2);
  assert.equal(baru.nominal.tf2, baru.hasil.komponen.tf2 + baru.koreksiTf2);
  assert.equal(baru.nominal.tf2, pembanding.nominal.tf2);
  const snapshot = bekukanRekapGaji(lama, overlay.tf1Beku);
  assert.deepEqual(tampilkanRekap(snapshot, overlay, "ditutup", null).orang[0].hasil, pembanding.hasil);
});
