import { expect, test } from "@playwright/test";
import type { HariAbsen, RekapAbsen } from "../apps/web/app/head-office/rekap-absen/data";
import { storagePeran } from "./local-auth.mjs";

test("P88 ringkasan hadir mencakup Telat dan Libur tetap di tabel", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran("manager") });
  try {
    const page = await konteks.newPage();
    const bulan = "2026-11";
    const dasar: HariAbsen = {
      tanggal: bulan + "-01", masuk: "08:00", pulang: "16:00", jadwal: "masuk", bagian_kosong: null,
      jam: { berlaku_mulai: "2026-01-01", jam_masuk: "08:00", jam_pulang: "16:00", toleransi_telat_menit: 5,
        batas_pulang_cepat_menit: 30, mode_lembur: "per_hari" },
      perlu_dicek: false, penolakan: null, banding: [], izin_hari: null, izin_sebagian: null, lembur: false,
      outlet_id: "01", outlet: "Outlet Contoh", revisi: null, sebab: [], jejak: [], belum_absen: false,
    };
    const tanpaAbsen = { masuk: null, pulang: null };
    const variasi: Partial<HariAbsen>[] = [{}, { masuk: "08:10" }, { ...tanpaAbsen, jadwal: "libur" },
      { ...tanpaAbsen, bagian_kosong: "keduanya" }, { ...tanpaAbsen, izin_hari: "pribadi" },
      { ...tanpaAbsen, izin_hari: "sakit" }];
    const data: RekapAbsen = {
      sampai: bulan + "-30", tertutup: false, outlet: [{ id: "01", nama: "Outlet Contoh" }],
      orang: [{ id: "P88-R", nama: "Crew Contoh", outlet_id: "01", outlet: "Outlet Contoh",
        hari: variasi.map((hari, i) => ({ ...dasar, ...hari, tanggal: bulan + "-0" + (i + 1) })) }],
    };
    await page.route("**/rest/v1/rpc/hrd_p48_rekap", (route) => route.fulfill({ json: data }));
    await page.goto("/head-office/rekap-absen/?bulan=" + bulan + "&karyawan=P88-R");
    const ringkasan = page.getByRole("region", { name: "Ringkasan rekap absen" });
    await expect(ringkasan.getByRole("region", { name: "Hadir" })).toContainText("2 hari");
    await expect(ringkasan).toContainText("1 tepat waktu");
    await expect(ringkasan).toContainText("Telat 1 kali · 10 mnt");
    await expect(ringkasan.getByRole("region", { name: "Total jam" })).toContainText("15 j 50 m");
    await expect(ringkasan.locator("dt")).toHaveText(["Alpa", "Izin", "Sakit"]);
    await expect(ringkasan.locator("dd")).toHaveText(["1", "1", "1"]);
    await expect(ringkasan.getByText("Libur")).toHaveCount(0);
    await expect(page.getByRole("table", { name: "Rincian per hari" }).getByText("Libur", { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: /Perlu dicek/ }).click();
    await expect(ringkasan.getByRole("region", { name: "Hadir" })).toContainText("2 hari");
    await expect(ringkasan.getByRole("region", { name: "Total jam" })).toContainText("15 j 50 m");
  } finally {
    await konteks.close();
  }
});
