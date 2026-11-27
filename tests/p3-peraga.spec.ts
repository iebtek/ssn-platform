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

  await page.clock.setFixedTime(new Date("2026-11-27T05:00:00Z"));
  const filter = page.getByRole("toolbar").getByRole("button", { name: "Filter Tanggal", exact: true });
  await expect(filter).toHaveText("Tanggal");
  await expect(page.locator('input[type="date"]')).toHaveCount(0);
  await filter.click();
  const daftarKalender = page.getByRole("dialog", { name: "Pilih rentang tanggal" });
  await daftarKalender.getByRole("button", { name: "Kemarin", exact: true }).click();
  await daftarKalender.getByRole("button", { name: "Terapkan", exact: true }).click();
  await expect(page.getByRole("cell", { name: "FP-CONTOH" })).toHaveCount(0);
  await page.getByRole("toolbar").getByRole("button", { name: /^Filter Tanggal/ }).click();
  await daftarKalender.getByRole("button", { name: "Hapus filter", exact: true }).click();
  await expect(page.getByRole("cell", { name: "FP-CONTOH" })).toBeVisible();
  await filter.click();
  await daftarKalender.getByRole("button", { name: "Bulan sebelumnya", exact: true }).click();
  await daftarKalender.getByRole("button", { name: "28 Oktober 2026", exact: true }).click();
  if (hp) await daftarKalender.getByRole("button", { name: "Bulan berikutnya", exact: true }).click();
  await daftarKalender.getByRole("button", { name: "3 November 2026", exact: true }).click();
  await daftarKalender.getByRole("button", { name: "Terapkan", exact: true }).click();
  const filterAktif = page.getByRole("toolbar").getByRole("button", { name: /^Filter Tanggal/ });
  await expect(filterAktif).toHaveText(hp ? "28 Okt – 3 Nov 2026" : "28 Okt 2026 – 3 Nov 2026");
  await expect(filterAktif).toHaveCSS("white-space", "nowrap");
  if (ambil) {
    await page.screenshot({ path: folder + info.project.name + "-peraga-daftar-revisi-b.png" });
  }

  const november = peraga.getByRole("group", { name: "Rentang bawaan November" }).getByRole("button");
  await expect(november).toHaveText(hp ? "1–30 Nov 2026" : "1 Nov 2026 – 30 Nov 2026");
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
  await kalender.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(november).toHaveText(hp ? "1–30 Nov 2026" : "1 Nov 2026 – 30 Nov 2026");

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
  await page.keyboard.press("5");
  const limaPuluh = page.getByRole("option", { name: "50", exact: true });
  await expect(limaPuluh).toHaveAttribute("data-highlighted", "");
  await limaPuluh.press("Enter");
  await expect(paging.locator("[data-slot=select-value]")).toHaveText("50");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  await page.getByRole("button", { name: "Buat dokumen" }).click();
  await expect(page.locator('input[type="date"]')).toHaveCount(0);
  const tanggal = page.getByLabel("Tanggal", { exact: true });
  await tanggal.click();
  const satuTanggal = page.getByRole("dialog", { name: "Pilih tanggal", exact: true });
  await expect(satuTanggal.getByRole("region")).toHaveCount(1);
  await expect(satuTanggal.getByRole("button", { name: "27 November 2026", exact: true })).toHaveClass(/\bbg-primary\b/);
  await satuTanggal.getByRole("button", { name: "28 November 2026", exact: true }).click();
  await expect(tanggal).toHaveText("28 Nov 2026");
  await page.getByRole("button", { name: "Simpan Final", exact: true }).click();
  await expect(tanggal).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
});
