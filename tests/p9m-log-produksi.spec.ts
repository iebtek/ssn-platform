import { fixtureStatusLog } from "./fixture-produksi-db";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

test("Daftar Log menampilkan Void sampai disaring oleh filter Status", async ({ page }, info) => {
  const uji = await fixtureStatusLog();
  await page.goto("/central-kitchen/log-produksi/");
  await page.getByRole("textbox", { name: "Cari nomor atau produk" }).fill(uji.namaSub);
  const tabel = page.getByRole("table", { name: "Log Produksi" });
  const baris = tabel.locator("tbody").getByRole("row");
  const selesai = baris.filter({ has: page.getByRole("cell", { name: uji.nomorSelesai, exact: true }) });
  const voidLog = baris.filter({ has: page.getByRole("cell", { name: uji.nomorVoid, exact: true }) });
  await expect(selesai.getByText("Selesai", { exact: true })).toBeVisible();
  await expect(voidLog.getByText("Void", { exact: true })).toBeVisible();
  await expect(baris).toHaveCount(2);

  await page.getByRole("button", { name: "Filter Status", exact: true }).click();
  const status = page.getByRole("dialog", { name: "Status", exact: true });
  const opsiVoid = status.getByRole("option", { name: "Void", exact: true });
  await expect(opsiVoid).toHaveAccessibleDescription("1 baris");
  await opsiVoid.click();
  await page.keyboard.press("Escape");
  await expect(voidLog.getByText("Void", { exact: true })).toBeVisible();
  await expect(selesai).toHaveCount(0);
  await expect(baris).toHaveCount(1);
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (process.env.P9M_GAMBAR && info.project.name.startsWith("chromium")) {
    await tabel.getByRole("columnheader", { name: "Status", exact: true }).scrollIntoViewIfNeeded();
    await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p9m/log-filter-void-" + lebar + ".png", animations: "disabled" });
  }

  await voidLog.getByRole("button", { name: /^Lihat / }).click();
  await expect(page.getByRole("heading", { name: /Log Produksi/ })).toBeVisible();
  await expect(page.getByText("Contoh dibatalkan", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ubah hasil masak" })).toHaveCount(0);
  await page.getByRole("link", { name: "Kembali ke Log Produksi" }).click();
  await page.getByRole("button", { name: "Filter Status 1 dipilih", exact: true }).click();
  await status.getByRole("option", { name: "Hapus filter" }).click();
  await page.keyboard.press("Escape");
  await expect(selesai.getByText("Selesai", { exact: true })).toBeVisible();
  await expect(voidLog.getByText("Void", { exact: true })).toBeVisible();
});
