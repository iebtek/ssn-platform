import assert from "node:assert/strict";
import { bacaMajooOmzet } from "../src/hrd/impor-omzet-jadwal.ts";
import {
  TANGGA_AWAL, bulanAcuanJadwal, kebutuhanPadaTanggal, kebutuhanPerHari, orangDariOmzet, validasiTangga,
} from "../src/hrd/kebutuhan-jadwal.ts";

export function registerJadwalCases(test) {
  test("P50 · ambang berlaku tepat di batas dan Rp5,9 juta tetap 8 orang", () => {
    for (const [i, { omzet, orang }] of TANGGA_AWAL.entries()) {
      assert.equal(orangDariOmzet(omzet, TANGGA_AWAL), orang);
      if (i) assert.equal(orangDariOmzet(omzet - 0.01, TANGGA_AWAL), TANGGA_AWAL[i-1].orang);
    }
    assert.equal(orangDariOmzet(5_900_000, TANGGA_AWAL), 8);
    assert.equal(orangDariOmzet(-1, TANGGA_AWAL), null);
  });

  test("P50 · acuan Desember untuk Januari hanya memakai hari positif yang tidak dikecualikan", () => {
    assert.equal(bulanAcuanJadwal("2027-01"), "2026-12");
    const tanggalMerah = ["2026-12-28", "2027-01-04", "2027-01-05"];
    const hasil = kebutuhanPerHari({
      bulanTarget: "2027-01",
      outlet: ["00", "HO", "01", "02", "03"],
      omzet: [
        { outlet_id: "01", tanggal: "2026-11-30", omzet: 9_500_000 },
        { outlet_id: "01", tanggal: "2026-12-07", omzet: 2_000_000 },
        { outlet_id: "01", tanggal: "2026-12-14", omzet: 0 },
        { outlet_id: "01", tanggal: "2026-12-21", omzet: 9_500_000 },
        { outlet_id: "02", tanggal: "2026-12-21", omzet: 9_500_000 },
        { outlet_id: "01", tanggal: "2026-12-28", omzet: 9_500_000 },
        { outlet_id: "01", tanggal: "2027-01-04", omzet: 9_500_000 },
        { outlet_id: "00", tanggal: "2026-12-07", omzet: 9_500_000 },
        { outlet_id: "03", tanggal: "2026-12-07", omzet: 1_690_000 },
        { outlet_id: "03", tanggal: "2026-12-14", omzet: 1_710_000 },
      ],
      abaikan: ["2026-12-21"], tanggalMerah, tangga: TANGGA_AWAL,
    });
    assert.deepEqual(hasil.map(({ outlet_id, hari }) => [outlet_id, hari[0].rataOmzet, hari[0].orang]),
      [["01", 2_000_000, 4], ["02", null, null], ["03", 1_700_000, 4]]);
    assert.ok(hasil[0].hari.slice(1).every(({ orang }) => orang === null));
    const opsi = { hari: hasil[0].hari, tanggalMerah, tangga: TANGGA_AWAL, pengali: 1.3 };
    assert.equal(kebutuhanPadaTanggal({ ...opsi, tanggal: "2027-01-04" }), 5);
    assert.equal(kebutuhanPadaTanggal({ ...opsi, tanggal: "2027-01-05" }), null);
    assert.equal(kebutuhanPadaTanggal({ ...opsi, tanggal: "2027-01-11" }), 4);
  });

  test("P50 · bulan kosong tidak menghasilkan orang dan tangga memeriksa urutan serta batas", () => {
    const hasil = kebutuhanPerHari({
      bulanTarget: "2028-03", outlet: ["01"], omzet: [], abaikan: [], tanggalMerah: [], tangga: TANGGA_AWAL,
    });
    assert.deepEqual(hasil[0].hari, Array.from({ length: 7 }, () => ({ rataOmzet: null, orang: null })));
    assert.equal(validasiTangga(TANGGA_AWAL, 1.3), undefined);
    assert.ok(validasiTangga([{ omzet: 1, orang: 3 }], 1.3));
    assert.ok(validasiTangga([TANGGA_AWAL[0], TANGGA_AWAL[0]], 1.3));
    assert.ok(validasiTangga([TANGGA_AWAL[0], { omzet: 100, orang: 2 }], 1.3));
    assert.ok(validasiTangga(TANGGA_AWAL, 1.005));
    assert.match(validasiTangga(Array.from({ length: 11 }, (_, omzet) => ({ omzet, orang: 3 })), 1.3), /10 baris/);
  });

  const outlet = [{ id: "01", nama: "Outlet Uji" }, { id: "02", nama: "Outlet Uji Dua" }];
  const kepala = ["No Transaksi", "Waktu Bayar", "Outlet", "Total Penjualan (Rp)"];
  const hariIni = "2026-12-01";
  const data = [
    ["Total Transaksi", 3], ["Total Penjualan", "Rp1.450,50"], kepala,
    ["fiktif-1", "7-11-2026 16:00:00", "Outlet Uji", "Rp1.234,50"],
    ["fiktif-1", "7-11-2026 16:00:00", "01", 1234.50],
    ["fiktif-2", 46333.4, "01 - Outlet Uji", -34],
    ["fiktif-3", hariIni, "01", 250],
  ];

  test("P50 · hitung transaksi unik, gabungkan omzet harian, dan lewati hari ini saat simpan", () => {
    const hasil = bacaMajooOmzet(data, outlet, hariIni);
    assert.deepEqual(hasil.beda, { omzet: 0, transaksi: 0 });
    assert.equal(hasil.dilewati, 1);
    assert.deepEqual(hasil.impor, { omzet: 1200.5, transaksi: 2, outlet_id: "01",
      hari: [{ tanggal: "2026-11-07", omzet: 1200.5, transaksi: 2 }],
    });
  });

  test("BUG-19 · ringkasan Majoo di kolom K–L cocok dengan transaksi", () => {
    const ringkasan = data.slice(0, 2).map((baris) => [...Array(10).fill(null), ...baris]);
    const hasil = bacaMajooOmzet([...ringkasan, ...data.slice(2)], outlet, hariIni);

    assert.deepEqual(hasil.ringkasan, { omzet: 1450.5, transaksi: 3 });
    assert.deepEqual(hasil.beda, { omzet: 0, transaksi: 0 });
    assert.deepEqual(hasil.impor.hari, [{ tanggal: "2026-11-07", omzet: 1200.5, transaksi: 2 }]);
  });

  test("P50 · selisih terlihat dan nomor transaksi dapat sama di Outlet lain", () => {
    const beda = bacaMajooOmzet([["Total Transaksi", 2], ["Total Penjualan", 100], kepala,
      ["fiktif-1", "2026-11-07", "Outlet Uji Dua", 150]], outlet, hariIni);
    assert.equal(beda.outlet_id, "02");
    assert.deepEqual(beda.beda, { transaksi: -1, omzet: 50 });
    const excelMac = bacaMajooOmzet([["Total Transaksi", 1], ["Total Penjualan", "1,234.50"], kepala,
      ["fiktif-1", 44871.4, "01", "1,234.50"]], outlet, hariIni, true);
    assert.deepEqual(excelMac.impor.hari, [{ tanggal: "2026-11-07", omzet: 1234.5, transaksi: 1 }]);
  });

  test("P50 · format, Outlet campur, tanggal rusak, dan duplikat berbeda ditolak", () => {
    assert.throws(() => bacaMajooOmzet([["Judul"]], outlet, hariIni), /Format Detail Penjualan/);
    assert.throws(() => bacaMajooOmzet([kepala], outlet, hariIni), /Ringkasan/);
    assert.throws(() => bacaMajooOmzet([...data, ["fiktif-4", "2026-11-07", "02", 50]], outlet, hariIni), /satu Outlet/);
    assert.throws(() => bacaMajooOmzet([...data, ["fiktif-4", "2026-11-31", "01", 50]], outlet, hariIni), /Periksa tanggal/);
    assert.throws(() => bacaMajooOmzet([...data, ["fiktif-1", "2026-11-07", "01", 50]], outlet, hariIni), /transaksi berulang berbeda/);
    assert.throws(() => bacaMajooOmzet(data.slice(0, 3).concat([[]]), outlet, hariIni), /Tidak ada transaksi/);
    assert.throws(() => bacaMajooOmzet([...data, ["fiktif-4", "2026-11-07", "01", 1e13]], outlet, hariIni), /terlalu besar/);
  });
}
