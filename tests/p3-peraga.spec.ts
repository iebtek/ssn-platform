import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, lanjut) => lanjut(await storagePeran("owner")) });

test("P3 · peraga rentang tanggal dan Select", async ({ page }, info) => {
  await page.goto("/central-kitchen/contoh-komponen/");
  const peraga = page.getByRole("region", { name: "Peraga filter tanggal dan Select" });
  const hp = page.viewportSize()!.width === 360;
  const folder = "docs/modul/produksi-ck/qa-screenshot/p3/";
  const ambil = process.env.P3_SCREENSHOTS && info.project.name.startsWith("chromium");

  const november = peraga.getByRole("group", { name: "Rentang bawaan November" }).getByRole("button");
  await expect(november).toHaveText("1 Nov 2026 – 30 Nov 2026");
  await november.click();
  const kalender = page.getByRole("dialog", { name: "Pilih rentang tanggal" });
  const cepat = kalender.getByRole("group", { name: "Rentang cepat" });
  await expect(cepat).toHaveCSS("flex-direction", hp ? "row" : "column");
  if (hp) expect(await cepat.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  await expect(kalender.getByRole("region")).toHaveCount(hp ? 1 : 2);
  await expect(kalender.getByRole("status")).toHaveText("01 November 2026 - 30 November 2026");
  for (const hari of [1, 30]) {
    await expect(kalender.getByRole("button", { name: hari + " November 2026", exact: true })).toHaveClass(/\bbg-primary\b/);
  }
  await expect(kalender.getByRole("button", { name: "10 November 2026" }).locator("..")).toHaveClass(/bg-primary\/15/);
  await expect(kalender.getByRole("button", { name: "Hapus filter" })).toHaveCount(0);
  const axe = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
  expect(axe.violations.map(({ id }) => id)).toEqual([]);
  if (ambil) await page.screenshot({ path: folder + info.project.name + "-peraga-rentang.png" });
  await kalender.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(november).toHaveText("1 Nov 2026 – 30 Nov 2026");

  const semua = peraga.getByRole("group", { name: "Semua tanggal" }).getByRole("button");
  await expect(semua).toHaveText("Tanggal");
  await semua.click();
  await kalender.getByRole("button", { name: "Bulan Ini", exact: true }).click();
  await kalender.getByRole("button", { name: "Terapkan", exact: true }).click();
  await expect(semua).not.toHaveText("Tanggal");
  await semua.click();
  await kalender.getByRole("button", { name: "Hapus filter", exact: true }).click();
  await expect(semua).toHaveText("Tanggal");

  const paging = peraga.getByRole("combobox", { name: "Baris per halaman" });
  await expect(peraga.locator("select")).toHaveCount(0);
  await expect(peraga.getByRole("combobox", { name: "Kategori" })).toHaveText(/Semua kategori/);
  await expect(paging.locator("[data-slot=select-value]")).toHaveText("25");
  await paging.press("Enter");
  await expect(page.getByRole("option")).toHaveText(["25", "50", "75", "100"]);
  if (ambil) await page.screenshot({ path: folder + info.project.name + "-peraga-select.png" });
  await page.keyboard.press("5");
  await expect(page.getByRole("option", { name: "50", exact: true })).toHaveAttribute("data-highlighted", "");
  await page.keyboard.press("Enter");
  await expect(paging.locator("[data-slot=select-value]")).toHaveText("50");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
});
