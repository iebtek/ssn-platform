import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("Dokumen mengelola Template SPK lewat kategori dan tabel", async ({ page }, info) => {
  await page.route("**/rest/v1/rpc/hrd_daftar_dokumen", (route) => route.fulfill({
    json: { folder_url: null, dokumen: [{
      id: "template-uji", judul: "Template SPK", kategori: "Template", target: "semua",
      template_spk: true, wajib: false, ikut_onboarding: false, sinkron_pada: "2026-12-08T00:00:00+07:00",
      versi_terbaru_id: "versi-uji", berubah: false, status: "Tampil",
    }] },
  }));
  await page.goto("/head-office/dokumen/");
  const tabel = page.getByRole("table", { name: "Dokumen", exact: true });
  const baris = tabel.getByRole("row").filter({ has: page.getByRole("cell", { name: "Template SPK", exact: true }) });
  const judul = page.getByRole("button", { name: "Template SPK", exact: true });
  const atur = baris.getByRole("cell").last().getByRole("button", { name: "Atur Template SPK", exact: true });
  // Satu-satunya tombol dengan nama persis ini adalah pemicu teks terpotong di sel Judul.
  await expect(judul).toHaveCount(1);
  const teksJudul = baris.getByRole("cell").first().getByRole("button", { name: "Template SPK", exact: true });
  await expect(teksJudul).toHaveCSS("text-overflow", "ellipsis");
  await teksJudul.click();
  if (page.viewportSize()?.width === 360) {
    await expect(page.getByRole("tooltip")).toHaveText("Template SPK");
    await page.keyboard.press("Escape");
  }
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const folder = process.env.P22B_BUKTI;
  if (folder && info.project.name.startsWith("chromium")) {
    await mkdir(folder, { recursive: true });
    await page.screenshot({ path: folder + "/dokumen-" + page.viewportSize()!.width + ".png", animations: "disabled" });
  }
  await page.getByRole("button", { name: /Kategori/ }).click();
  await page.getByRole("option", { name: "Template", exact: true }).click();
  await expect(page.getByRole("button", { name: "Filter Kategori 1", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await atur.click();
  await expect(page.getByRole("dialog", { name: "Template SPK" })).toBeVisible();
});
