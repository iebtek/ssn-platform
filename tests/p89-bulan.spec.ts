import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { contohPengajuan } from "./p89-fixture";
import { gambarP89 } from "./p89-bukti";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("pemilih menjaga bulan yang tersedia, perpindahan tahun dan reset Semua bulan", async ({ page }) => {
  await page.route("**/rest/v1/rpc/hrd_m2_daftar", (route) => route.fulfill({ json: [
    contohPengajuan, { ...contohPengajuan, id: "p89-lama", nomor: "P89-LAMA", tanggal: "2025-11-01" },
  ] }));
  const width = page.viewportSize()!.width;
  await page.setViewportSize({ width, height: width === 360 ? 800 : 720 });
  await page.goto("/head-office/verifikasi-pengajuan/");
  const tombol = page.getByRole("button", { name: "Bulan", exact: true });
  await expect(page.getByText("P89-LAMA", { exact: true })).toBeVisible();
  await expect(tombol).toHaveText("Semua bulan");
  await tombol.click();
  const tahun = page.getByRole("group", { name: "Bulan 2026" });
  await expect(tahun.getByRole("button")).toHaveCount(12);
  await expect(tahun.getByRole("button", { name: "November 2026" })).toBeDisabled();
  await gambarP89(page, "pilih-bulan");
  await page.getByRole("button", { name: "Tahun sebelumnya" }).click();
  await page.getByRole("button", { name: "November 2025" }).click();
  await expect(tombol).toHaveText("November 2025");
  await expect(page.getByText(contohPengajuan.nomor, { exact: true })).toHaveCount(0);
  await tombol.click();
  await page.getByRole("button", { name: "Semua bulan", exact: true }).click();
  await expect(page.getByText(contohPengajuan.nomor, { exact: true })).toBeVisible();
});
