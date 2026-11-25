import { mkdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const themes = ["A", "B", "C", "D", "E"] as const;
const screens = [
  { heading: "Beranda CK", file: "beranda" },
  { heading: "Daftar Stok", file: "stok" },
  { heading: "Faktur Pembelian", file: "faktur" },
];
const screenshotDir = "docs/modul/produksi-ck/qa-screenshot/p0";

async function checkOverflow(page: Page) {
  const sizes = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    page: document.documentElement.scrollWidth,
  }));
  expect(sizes.page).toEqual(sizes.viewport);
}

async function checkContrast(page: Page, label: string) {
  const result = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
  expect(result.violations.map(({ id, nodes }) => ({
    id,
    nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
  })), label).toEqual([]);
}

test("pratinjau statis, lima tema, tiga layar, dan alur utama CK", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  const response = await page.goto("/gaya");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("radio", { name: "D — Pusat Kendali" })).toBeChecked();
  await expect(page.getByRole("heading", { name: "Beranda CK" })).toBeVisible();
  const timeOrigin = await page.evaluate(() => performance.timeOrigin);
  const width = page.viewportSize()?.width;
  const capture = process.env.P0_SCREENSHOTS && testInfo.project.name.startsWith("chromium");
  if (capture) await mkdir(screenshotDir, { recursive: true });

  const navigation = page.getByRole("navigation", { name: "Menu Central Kitchen" });
  for (const theme of themes) {
    await page.getByText(`${theme}`, { exact: true }).click();
    await expect(page.getByRole("radio", { name: new RegExp(`^${theme} —`) })).toBeChecked();
    for (const screen of screens) {
      await navigation.getByRole("button", { name: screen.heading }).click();
      await expect(page.getByRole("heading", { name: screen.heading, exact: true })).toBeVisible();
      if (screen.file === "beranda") {
        await expect(page.locator(".metric")).toHaveCount(4);
        await expect(page.locator("[data-chart] .recharts-area-area")).toBeVisible();
      }
      await page.evaluate(() => document.fonts.ready);
      await checkOverflow(page);
      await checkContrast(page, `Tema ${theme}, ${screen.heading}, ${width} px`);
      if (capture) {
        await page.screenshot({ path: `${screenshotDir}/${theme.toLowerCase()}-${width}-${screen.file}.png`, fullPage: true, animations: "disabled" });
      }
    }
  }

  await navigation.getByRole("button", { name: "Daftar Stok" }).click();
  const listing = width === 360
    ? page.getByRole("list", { name: "Stok Bahan Central Kitchen" })
    : page.getByRole("table", { name: "Stok Bahan Central Kitchen" });
  await expect(listing.getByText("Di Bawah Minimum · 3 bahan")).toBeVisible();
  await expect(listing.getByText("Kol Putih")).toBeVisible();
  const statusFilter = page.getByRole("combobox", { name: "Status Stok" });
  await statusFilter.selectOption("low");
  await expect(listing.getByText("Ayam Fillet")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Halaman Berikutnya" })).toBeDisabled();
  await statusFilter.selectOption("");
  await expect(listing.getByText("Ayam Fillet")).toBeVisible();
  await page.getByRole("button", { name: "Halaman Berikutnya" }).click();
  await expect(listing.getByText("Daun Bawang")).toBeVisible();
  await expect(listing.getByText("Ayam Fillet")).toHaveCount(0);
  await page.getByRole("combobox", { name: "Kategori", exact: true }).selectOption("Bumbu");
  await expect(listing.getByText("Bawang Merah")).toBeVisible();
  await page.getByRole("searchbox", { name: "Cari Nama Bahan" }).fill("cabai");
  await expect(listing.getByText("Cabai Rawit Merah")).toBeVisible();
  await expect(listing.getByText("Bawang Merah")).toHaveCount(0);
  await page.getByRole("searchbox", { name: "Cari Nama Bahan" }).fill("bahan tak ditemukan");
  await expect(page.getByText(/Bahan tidak ditemukan/)).toBeVisible();

  await navigation.getByRole("button", { name: "Faktur Pembelian" }).click();
  await expect(page.getByText("Rp1.100.000", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Tambah Baris" }).click();
  await page.getByRole("combobox", { name: "Bahan baris 3" }).selectOption({ label: "Bawang Putih" });
  await page.getByRole("textbox", { name: "Jumlah baris 3" }).fill("2,5");
  await page.getByRole("textbox", { name: "Harga baris 3" }).fill("12.000");
  await expect(page.getByText("Rp1.130.000", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Hapus baris 3" }).click();
  await expect(page.getByRole("group", { name: "Barang 3" })).toHaveCount(0);
  await expect(page.getByText("Rp1.100.000", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Simpan Draf" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Draf disimpan" })).toBeVisible();
  await page.getByText("B", { exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Draf disimpan" })).toBeVisible();

  const quantity = page.getByRole("textbox", { name: "Jumlah baris 1" });
  await quantity.fill("0");
  const submit = page.getByRole("button", { name: "Simpan Final", exact: true });
  const dialog = page.getByRole("alertdialog");
  await submit.click();
  await expect(dialog).toHaveCount(0);
  expect(await quantity.evaluate((field) => (field as HTMLInputElement).validity.valid)).toBe(false);

  await quantity.fill("12,5");
  await submit.click();
  await expect(dialog).toBeVisible();
  await checkOverflow(page);
  await checkContrast(page, `Konfirmasi final, ${width} px`);
  await dialog.getByRole("button", { name: "Batal" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(submit).toBeFocused();
  await submit.click();
  await dialog.getByRole("button", { name: "Simpan Final" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Faktur final disimpan" })).toBeVisible();
  await expect(quantity).toBeDisabled();
  await page.getByRole("button", { name: "Buat Faktur Baru" }).click();
  await expect(page.getByRole("combobox", { name: "Supplier" })).toHaveValue("");
  await expect(page.getByRole("group", { name: "Barang 1" })).toBeVisible();
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(timeOrigin);
  expect(errors).toEqual([]);
});

test("blok shadcn untuk stok, filter, dan navigasi", async ({ page }, testInfo) => {
  await page.goto("/gaya/stok/");
  await expect(page.getByRole("heading", { name: "Daftar Stok", exact: true })).toBeVisible();
  const width = page.viewportSize()!.width;
  const menu = page.getByRole("main").getByRole("button", { name: "Buka atau tutup menu" });
  const search = page.getByRole("searchbox");
  await page.evaluate(() => document.fonts.ready);
  await checkOverflow(page);
  await checkContrast(page, `Daftar Stok shadcn, ${width} px`);
  if (process.env.P0_SCREENSHOTS && testInfo.project.name.startsWith("chromium")) {
    await mkdir(screenshotDir, { recursive: true });
    await page.screenshot({ path: `${screenshotDir}/shadcn-stok-${width}.png`, fullPage: true });
  }
  await page.getByRole("button", { name: "Halaman Berikutnya" }).click();
  await expect(page.getByRole("status")).toHaveText("11–14 dari 14 bahan");
  await search.fill("bb-004");
  await expect(page.getByRole("status")).toHaveText("1–1 dari 1 bahan");
  await page.getByRole("combobox", { name: "Status Stok" }).selectOption("ok");
  await expect(page.getByText(/Bahan tidak ditemukan/)).toBeVisible();
  await page.getByRole("combobox", { name: "Status Stok" }).selectOption("");
  await menu.click();
  const nav = page.getByRole("navigation", { name: "Menu Central Kitchen" });
  if (width < 768) {
    await expect(page.getByRole("dialog")).toBeVisible();
  } else {
    await expect(page.locator('[data-collapsible="icon"]')).toBeVisible();
  }
  await nav.getByRole("button", { name: "Faktur Pembelian" }).click();
  await expect(page.getByRole("heading", { name: "Faktur Pembelian", exact: true })).toBeVisible();
  if (width < 768) await menu.click();
  await nav.getByRole("button", { name: "Daftar Stok" }).click();
  await expect(search).toHaveValue("bb-004");
  await checkOverflow(page);
});
