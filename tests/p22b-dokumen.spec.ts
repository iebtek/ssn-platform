import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("Dokumen mengelola Template SPK lewat kategori dan tabel", async ({ page }, info) => {
  await page.route("**/rest/v1/rpc/hrd_daftar_dokumen", (route) => route.fulfill({
    json: { folder_url: null, dokumen: [{
      id: "template-uji", judul: "Template SPK", kategori: "Template", target: "semua",
      wajib: false, ikut_onboarding: false, sinkron_pada: "2026-12-08T00:00:00+07:00",
      versi_terbaru_id: "versi-uji", berubah: false, status: "Tampil",
    }] },
  }));
  await page.goto("/head-office/dokumen/");
  await expect(page.getByRole("row").filter({ hasText: "Template SPK" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Template SPK", exact: true })).toHaveCount(0);
  const folder = process.env.P22B_BUKTI;
  if (folder && info.project.name.startsWith("chromium")) {
    await mkdir(folder, { recursive: true });
    await page.screenshot({ path: folder + "/dokumen-" + page.viewportSize()!.width + ".png", animations: "disabled" });
  }
  await page.getByRole("button", { name: /Kategori/ }).click();
  await page.getByRole("option", { name: "Template", exact: true }).click();
  await expect(page.getByRole("button", { name: "Filter Kategori 1", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("row").filter({ hasText: "Template SPK" }).getByRole("button", { name: "Atur" }).click();
  await expect(page.getByRole("dialog", { name: "Template SPK" })).toBeVisible();
});
