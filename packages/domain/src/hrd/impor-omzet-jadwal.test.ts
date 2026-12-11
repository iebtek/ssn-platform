import { expect, test } from "vitest";
import { bacaMajooOmzet } from "./impor-omzet-jadwal";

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

test("hitung transaksi unik, gabungkan omzet harian, dan lewatkan tanggal berjalan saat simpan", () => {
  const hasil = bacaMajooOmzet(data, outlet, hariIni);
  expect(hasil.beda).toEqual({ omzet: 0, transaksi: 0 });
  expect(hasil.dilewati).toBe(1);
  expect(hasil.impor).toMatchObject({ omzet: 1200.5, transaksi: 2, outlet_id: "01" });
  expect(hasil.impor.hari).toEqual([{ tanggal: "2026-11-07", omzet: 1200.5, transaksi: 2 }]);
});

test("angka beda ditunjukkan dan file lain boleh punya nomor transaksi yang sama", () => {
  const beda = bacaMajooOmzet([["Total Transaksi", 2], ["Total Penjualan", 100], kepala,
    ["fiktif-1", "2026-11-07", "Outlet Uji Dua", 150]], outlet, hariIni);
  expect(beda.outlet_id).toBe("02");
  expect(beda.beda).toEqual({ transaksi: -1, omzet: 50 });
});

test("laporkan format, Outlet campur, tanggal rusak, dan duplikat dengan total berbeda", () => {
  expect(() => bacaMajooOmzet([["Judul"]], outlet, hariIni)).toThrow("Format Detail Penjualan");
  expect(() => bacaMajooOmzet([kepala], outlet, hariIni)).toThrow("Ringkasan");
  expect(() => bacaMajooOmzet([...data, ["fiktif-4", "2026-11-07", "02", 50]], outlet, hariIni)).toThrow("satu Outlet");
  expect(() => bacaMajooOmzet([...data, ["fiktif-4", "2026-11-31", "01", 50]], outlet, hariIni)).toThrow("Periksa tanggal");
  expect(() => bacaMajooOmzet([...data, ["fiktif-1", "2026-11-07", "01", 50]], outlet, hariIni)).toThrow("transaksi berulang berbeda");
});
