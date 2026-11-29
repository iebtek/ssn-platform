import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

async function bukti(page: Page, info: TestInfo, nama: string) {
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (process.env.P8E3_GAMBAR && info.project.name.startsWith("chromium")) {
    await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8e3/" + nama + "-" + lebar + ".png",
      animations: "disabled", scale: "css" });
  }
}

test("P8e3 · Beranda memberi tempat untuk grafik Pembelian sejak kartu tampil", async ({ page }, info) => {
  const folder = join(process.env.SSN_QA_OUT || "apps/web/out", "_next/static/chunks");
  const chunk = readdirSync(folder).find((nama) => nama.endsWith(".js") &&
    readFileSync(join(folder, nama), "utf8").includes("dotted-background-pattern-direct"));
  expect(chunk).toBeDefined();
  let lanjut: () => void = () => {};
  const tahan = new Promise<void>((selesai) => { lanjut = selesai; });
  await page.route("**/" + chunk, async (route) => {
    await tahan;
    await route.continue();
  });

  await page.goto("/central-kitchen/", { waitUntil: "commit" });
  const kerangka = page.locator("[data-kerangka-pembelian]");
  const faktur = page.getByText("Faktur terakhir", { exact: true });
  try {
    await expect(faktur).toBeVisible();
    await expect(kerangka.getByText("Pembelian 30 hari")).toBeVisible();
    await expect(kerangka).toHaveAttribute("aria-busy", "true");
    const awal = await kerangka.boundingBox();
    if (process.env.P8E3_GAMBAR) await kerangka.scrollIntoViewIfNeeded();
    await bukti(page, info, "beranda-memuat");
    lanjut();
    const grafik = page.locator('[data-slot="card"]').filter({ hasText: "Pembelian 30 hari" })
      .filter({ has: page.locator(".recharts-area-curve") });
    await expect(grafik).toBeVisible();
    await expect(kerangka).toHaveCount(0);
    const akhir = await grafik.boundingBox();
    expect(Math.abs(awal!.height - akhir!.height)).toBeLessThanOrEqual(1);
    if (process.env.P8E3_GAMBAR) await grafik.scrollIntoViewIfNeeded();
    await bukti(page, info, "beranda");
  } finally {
    lanjut();
  }
});

test("P8e3 · angka berkelompok tetap bisa diedit di tengah", async ({ page }, info) => {
  await page.goto("/central-kitchen/contoh-komponen/");
  await page.getByRole("button", { name: "Buat dokumen", exact: true }).click();
  const jumlah = page.getByRole("textbox", { name: "Jumlah", exact: true });
  await jumlah.fill("1000");
  await expect(jumlah).toHaveValue("1.000");
  await jumlah.evaluate((input: HTMLInputElement) => input.setSelectionRange(2, 2));
  await jumlah.press("Backspace");
  await expect(jumlah).toHaveValue("1.000");
  expect(await jumlah.evaluate((input: HTMLInputElement) => input.selectionStart)).toBe(1);
  await jumlah.press("End");
  await jumlah.press("Backspace");
  await expect(jumlah).toHaveValue("100");
  await jumlah.fill("12345");
  await expect(jumlah).toHaveValue("12.345");
  await jumlah.evaluate((input: HTMLInputElement) => input.setSelectionRange(4, 4));
  await jumlah.press("Backspace");
  await expect(jumlah).toHaveValue("1.245");
  expect(await jumlah.evaluate((input: HTMLInputElement) => input.selectionStart)).toBe(3);
  await jumlah.press("3");
  await expect(jumlah).toHaveValue("12.345");
  expect(await jumlah.evaluate((input: HTMLInputElement) => input.selectionStart)).toBe(4);
  await jumlah.press("End");
  await jumlah.press(",");
  await jumlah.press("2");
  await expect(jumlah).toHaveValue("12.345,2");
  await bukti(page, info, "isian-angka");
});
