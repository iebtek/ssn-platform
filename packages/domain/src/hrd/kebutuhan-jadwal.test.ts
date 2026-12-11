import { expect, test } from "vitest";
import {
  TANGGA_AWAL, bulanAcuanJadwal, kebutuhanPadaTanggal, kebutuhanPerHari, orangDariOmzet, validasiTangga,
} from "./kebutuhan-jadwal";

test("ambang berlaku mulai nilai persis pada baris dan Rp5,9 juta tetap 8 orang", () => {
  for (const [i, { omzet, orang }] of TANGGA_AWAL.entries()) {
    expect(orangDariOmzet(omzet, TANGGA_AWAL)).toBe(orang);
    if (i) expect(orangDariOmzet(omzet - 0.01, TANGGA_AWAL)).toBe(TANGGA_AWAL[i-1].orang);
  }
  expect(orangDariOmzet(5_900_000, TANGGA_AWAL)).toBe(8);
});

test("acuan Desember untuk Januari hanya memakai hari positif yang tidak dikecualikan", () => {
  expect(bulanAcuanJadwal("2027-01")).toBe("2026-12");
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
  expect(hasil.map(({ outlet_id, hari }) => [outlet_id, hari[0].rataOmzet, hari[0].orang]))
    .toEqual([["01", 2_000_000, 4], ["02", null, null], ["03", 1_700_000, 4]]);
  expect(hasil[0].hari.slice(1).every(({ orang }) => orang === null)).toBe(true);
  const opsi = { hari: hasil[0].hari, tanggalMerah, tangga: TANGGA_AWAL, pengali: 1.3 };
  expect(kebutuhanPadaTanggal({ ...opsi, tanggal: "2027-01-04" })).toBe(5);
  expect(kebutuhanPadaTanggal({ ...opsi, tanggal: "2027-01-05" })).toBeNull();
  expect(kebutuhanPadaTanggal({ ...opsi, tanggal: "2027-01-11" })).toBe(4);
});

test("bulan kosong tidak menghasilkan orang dan validasi menolak tangga tidak berurutan", () => {
  const hasil = kebutuhanPerHari({
    bulanTarget: "2028-03", outlet: ["01"], omzet: [], abaikan: [], tanggalMerah: [], tangga: TANGGA_AWAL,
  });
  expect(hasil[0].hari).toEqual(Array.from({ length: 7 }, () => ({ rataOmzet: null, orang: null })));
  expect(validasiTangga(TANGGA_AWAL, 1.3)).toBeUndefined();
  expect(validasiTangga([{ omzet: 1, orang: 3 }], 1.3)).toBeTruthy();
  expect(validasiTangga([TANGGA_AWAL[0], TANGGA_AWAL[0]], 1.3)).toBeTruthy();
  expect(validasiTangga([TANGGA_AWAL[0], { omzet: 100, orang: 2 }], 1.3)).toBeTruthy();
  expect(validasiTangga(TANGGA_AWAL, 1.005)).toBeTruthy();
});
