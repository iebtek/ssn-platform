import { expect, test } from "vitest";
import { bulanSlaMaintenance, lewatSlaMaintenance, nominalMaintenance, rekapMaintenance, statusMaintenance, tunjanganMaintenance,
  type FaktaMaintenance } from "./maintenance";

const tarif = { Ringan: { Sendiri: 25000, Vendor: 10000 }, Sedang: { Sendiri: 50000, Vendor: 25000 },
  Berat: { Sendiri: 100000, Vendor: 50000 } };
const baru: FaktaMaintenance = { validasi: null, koreksi: null, mulai: null, selesai: null, verifikasi: null, jatuh_tempo: null, nominal: null };
const siap: FaktaMaintenance = { ...baru, validasi: "Valid", nominal: 50000, jatuh_tempo: "2026-12-31T16:00:00Z" };

test("nominal per tingkat, pelaksana, dan catatan manual", () => {
  for (const tingkat of ["Ringan", "Sedang", "Berat"] as const) {
    for (const pelaksana of ["Sendiri", "Vendor"] as const)
      expect(nominalMaintenance(tingkat, pelaksana, tarif, null, "")).toBe(tarif[tingkat][pelaksana]);
  }
  expect(nominalMaintenance("Di luar kategori", "Vendor", tarif, null, "Ada alasan")).toBeNull();
  expect(nominalMaintenance("Ringan", "Vendor", tarif, 0, " ")).toBeNull();
  expect(nominalMaintenance("Di luar kategori", "Vendor", tarif, 0, "Koreksi uji")).toBe(0);
});

test("status alur, koreksi, dan SLA", () => {
  const selesai = { ...siap, mulai: "2026-12-31T15:00:00Z", selesai: siap.jatuh_tempo };
  expect([baru, siap, { ...selesai, selesai: null }, selesai,
    { ...selesai, verifikasi: "Belum sesuai" as const }, { ...selesai, verifikasi: "Sesuai" as const },
    { ...selesai, koreksi: "Belum selesai" as const }, { ...baru, validasi: "Dobel" as const }].map(statusMaintenance))
    .toEqual(["Perlu validasi", "Belum dikerjakan", "Ditangani", "Perlu verifikasi", "Belum sesuai", "Terverifikasi", "Belum selesai", "Dikecualikan"]);
  expect(lewatSlaMaintenance(selesai, Date.parse("2027-01-01"))).toBe(false);
  expect(lewatSlaMaintenance(siap, Date.parse("2027-01-01"))).toBe(true);
  expect(lewatSlaMaintenance({ ...selesai, koreksi: "Belum selesai" }, Date.parse("2027-01-01"))).toBe(true);
  expect(tunjanganMaintenance({ ...selesai, verifikasi: "Sesuai" })).toBe(50000);
  expect(tunjanganMaintenance({ ...siap, koreksi: "Selesai" })).toBe(0);
});

test("selesai lintas bulan dihitung kembali di bulan SLA, tanpa tunjangan atau hitung ganda", () => {
  const telat = { ...siap, selesai: "2027-01-02T00:00:00Z", verifikasi: "Sesuai" as const };
  expect(bulanSlaMaintenance("2026-12-31T18:00:00Z")).toBe("2027-01");
  expect(rekapMaintenance([siap, telat, baru], "2026-12", "2027-01", 150000, 1000))
    .toMatchObject({ dinilai: 2, selesai: 1, pokok: 75000, tunjangan: 0, skor: .5 });
  expect(rekapMaintenance([telat], "2027-01", "2027-01", 150000, 1000))
    .toMatchObject({ dinilai: 0, selesai: 0, tunjangan: 0 });
  expect(rekapMaintenance([siap, siap, telat], "2026-12", "2027-01", 150000, 1000).pokok).toBe(50000);
});
