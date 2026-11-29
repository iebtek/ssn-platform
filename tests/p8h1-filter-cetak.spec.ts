import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

async function bukti(page: Page, info: TestInfo, layar: string) {
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (process.env.P8H1_GAMBAR && info.project.name.startsWith("chromium")) {
    await page.screenshot({ path: `docs/modul/produksi-ck/qa-screenshot/p8h1/${layar}-${lebar}.png`,
      animations: "disabled", scale: "css" });
  }
}

const filterStatus = (page: Page, tambahan = "") =>
  page.getByRole("button", { name: "Filter Status" + tambahan, exact: true });
const popupStatus = (page: Page) => page.getByRole("dialog", { name: "Status", exact: true });

async function cekOpsi(page: Page, status: string, jumlah: string) {
  const opsi = popupStatus(page).getByRole("option", { name: status, exact: true });
  await expect(opsi.locator("[data-status-count]")).toHaveText(jumlah);
  await expect(opsi.locator("span.rounded-full svg")).toHaveCount(1);
  return opsi;
}

test("Penjualan · hitungan Status mengikuti pencarian dan pilihan dapat dihapus", async ({ page }, info) => {
  await page.goto("/central-kitchen/penjualan-ke-outlet/");
  const tabel = page.getByRole("table", { name: "Penjualan" });
  const cari = page.getByRole("searchbox", { name: "Cari penjualan" });
  await expect(tabel.getByRole("cell", { name: "Final", exact: true })).toBeVisible();
  await filterStatus(page).click();
  const final = await cekOpsi(page, "Final", "1");
  await final.click();
  const popup = popupStatus(page);
  await expect(final).toHaveAttribute("aria-checked", "true");
  await expect(tabel.getByRole("cell", { name: "Draf", exact: true })).toHaveCount(0);
  await bukti(page, info, "penjualan");
  await popup.getByRole("option", { name: "Hapus filter", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();
  await cari.fill("Outlet Contoh 2");
  await filterStatus(page).click();
  await cekOpsi(page, "Draf", "1");
  await cekOpsi(page, "Final", "0");
});

test("Pembeli · status dari DaftarInduk punya hitungan dan lencana tabel", async ({ page }, info) => {
  await page.route(/\/rest\/v1\/ck_pembeli\?/, (route) => route.fulfill({ json: [
    { id: "aktif", nama: "[Contoh] Pembeli A", kota: "Kota Contoh", status: "aktif" },
    { id: "nonaktif", nama: "[Contoh] Pembeli B", kota: "Kota Contoh", status: "nonaktif" },
  ] }));
  await page.goto("/central-kitchen/data-pembeli/");
  const tabel = page.getByRole("table", { name: "Pembeli" });
  const lencana = tabel.getByRole("cell", { name: "Aktif", exact: true }).locator("span.rounded-full");
  await expect(lencana.locator("svg")).toHaveCount(1);
  await filterStatus(page).click();
  await cekOpsi(page, "Aktif", "1");
  const nonaktif = await cekOpsi(page, "Nonaktif", "1");
  await nonaktif.click();
  await expect(nonaktif).toHaveAttribute("aria-checked", "true");
  await expect(tabel.getByRole("cell", { name: "[Contoh] Pembeli A", exact: true })).toHaveCount(0);
  await expect(tabel.getByRole("cell", { name: "[Contoh] Pembeli B", exact: true })).toBeVisible();
  await bukti(page, info, "pembeli");
});

test("Acuan Packing · Status menyaring daftar dan menghitung hasil pencarian", async ({ page }, info) => {
  await page.goto("/central-kitchen/acuan-packing/");
  const tabel = page.getByRole("table", { name: "Acuan Packing" });
  await expect(tabel.getByRole("cell", { name: "Aktif", exact: true })).toHaveCount(5);
  await page.getByRole("searchbox", { name: "Cari packing" }).fill("Botol");
  await filterStatus(page).click();
  await cekOpsi(page, "Aktif", "2");
  const nonaktif = await cekOpsi(page, "Nonaktif", "0");
  await nonaktif.click();
  await expect(tabel.getByRole("cell", { name: "Aktif", exact: true })).toHaveCount(0);
  await expect(filterStatus(page, " 1 dipilih")).toBeVisible();
  const popup = popupStatus(page);
  await popup.getByRole("option", { name: "Hapus filter", exact: true }).click();
  await expect(tabel.getByRole("cell", { name: "Aktif", exact: true })).toHaveCount(2);
  await popup.getByRole("option", { name: "Aktif", exact: true }).click();
  await bukti(page, info, "acuan-packing");
});

test("Kartu Resep · kop Snara Food dan tabel packing ikut cetak", async ({ page }, info) => {
  await page.goto("/central-kitchen/acuan-produksi/");
  await page.getByRole("button", { name: "Lihat [Contoh] Minyak Bawang", exact: true }).click();
  await page.getByRole("button", { name: "Cetak kartu resep", exact: true }).click();
  const kartu = page.getByRole("article");
  const logo = kartu.getByRole("img", { name: "Logo Snara Food", exact: true });
  await expect(logo).toBeVisible();
  await expect.poll(() => logo.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  await expect(kartu.getByRole("heading", { name: "Kartu Resep · [Contoh] Minyak Bawang", exact: true })).toBeVisible();
  await logo.scrollIntoViewIfNeeded();
  await bukti(page, info, "kartu-resep");
  await page.emulateMedia({ media: "print" });
  const cetak = page.locator(".kartu-resep-cetak");
  await expect(cetak.getByRole("img", { name: "Logo Snara Food", exact: true })).toBeVisible();
  const packing = cetak.getByRole("table", { name: "Bahan packing" });
  await expect(packing.getByRole("columnheader")).toHaveText(["Kemasan / Bahan packing", "Jumlah", "Satuan"]);
  await expect(packing.getByRole("row").filter({ hasText: "Segel Botol" }).first().getByRole("cell"))
    .toHaveText(["[Contoh] Segel Botol", "1", "pcs"]);
});
