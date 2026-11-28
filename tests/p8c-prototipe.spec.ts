import { mkdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const ck = "/central-kitchen/";
const folder = "docs/modul/produksi-ck/qa-screenshot/p8c";
const btn = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const toggle = (page: Page) => btn(page, "Buka atau tutup menu");

async function sidebar(page: Page) {
  if (await toggle(page).getAttribute("aria-expanded") === "false") await toggle(page).click();
  return page.getByRole("navigation", { name: "Menu Central Kitchen" });
}

async function cek(page: Page) {
  await page.evaluate(async () => {
    await Promise.allSettled(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished));
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => ({ id, elemen: nodes.map((n) => n.target) }))).toEqual([]);
}

async function foto(page: Page, info: TestInfo, nama: string) {
  if (!process.env.P8C_GAMBAR || !info.project.name.startsWith("chromium")) return;
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + ".png",
    scale: "css", animations: "disabled" });
}

test.beforeEach(({ page }) => page.setDefaultTimeout(10_000));

test.use({ storageState: async ({}, lanjut) => lanjut(await storagePeran("inventory")) });

test("P8c · Daftar Log baca saja, filter, paging dan Void", async ({ page }, info) => {
  await page.goto(ck);
  const nav = await sidebar(page);
  const log = nav.getByRole("link", { name: "Daftar Log", exact: true });
  if (!(await log.isVisible())) await nav.getByRole("button", { name: "Produksi", exact: true }).click();
  await log.click();
  await expect(page.getByRole("heading", { name: "Daftar Log", exact: true })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: "LP-CONTOH-004" })).toHaveCount(0);
  await expect(page.getByRole("table")).toContainText("Tidak Lolos · 20 pack");
  await cek(page);
  await foto(page, info, "daftar-log");
  await page.getByRole("button", { name: /^Filter Tanggal/ }).click();
  await btn(page, "Bulan Lalu").click();
  await btn(page, "Terapkan").click();
  await expect(page.getByRole("table")).toContainText("Tidak ada log yang cocok");
  await page.getByRole("button", { name: /^Filter Tanggal/ }).click();
  await btn(page, "Bulan Ini").click();
  await btn(page, "Terapkan").click();
  await btn(page, "Halaman berikutnya").click();
  await expect(page.getByRole("table")).not.toContainText("LP-CONTOH-001");
  await page.getByLabel("Tampilkan Void").check();
  await page.getByRole("searchbox", { name: "Cari log" }).fill("LP-CONTOH-004");
  await expect(page.getByRole("table")).toContainText("Void");
  await page.getByRole("searchbox", { name: "Cari log" }).fill("Kemasan yang tidak lolos");
  await btn(page, "Lihat detail LP-CONTOH-001").click();
  await expect(page.getByRole("heading", { name: "Riwayat lanjutan packing" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Catatan" })).toBeDisabled();
  await expect(page.getByText(/HPP|margin|harga/i)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Ekspor|Ubah/ })).toHaveCount(0);
  await cek(page);
  await foto(page, info, "detail-log");
  await btn(page, "Ganti tema terang atau gelap").click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await cek(page);
  await page.getByRole("link", { name: "Kembali ke Daftar Log" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari log" })).toHaveValue("Kemasan yang tidak lolos");
  await cek(page);
});

test("P8c · Penjualan dari draf sampai final, cetak dan Void", async ({ page }, info) => {
  await page.goto(ck);
  const nav = await sidebar(page);
  await nav.getByRole("link", { name: "Penjualan ke Outlet", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Penjualan ke Outlet", exact: true })).toBeVisible();
  await cek(page);
  await foto(page, info, "daftar-penjualan");
  await btn(page, "Buat dokumen").click();
  await page.getByRole("combobox", { name: "Outlet" }).click();
  await page.getByRole("option", { name: "Outlet Contoh 2", exact: true }).click();
  await btn(page, "Atur Barang").click();
  const dialog = page.getByRole("dialog", { name: "Atur Barang" });
  await dialog.getByRole("checkbox", { name: "[Contoh] Wonton", exact: true }).check();
  await expect(dialog.getByRole("checkbox", { name: "[Contoh] Kerupuk Kemasan" })).toBeVisible();
  await expect(dialog.getByRole("checkbox", { name: "[Contoh] Bumbu Kencur 250 g" })).toBeVisible();
  await btn(page, "Terapkan").click();
  const jumlah = page.getByLabel("Jumlah [Contoh] Wonton", { exact: true });
  const harga = page.getByLabel("Harga satuan [Contoh] Wonton", { exact: true });
  await expect(harga).toHaveValue(/1\.500/);
  await jumlah.fill("300");
  await btn(page, "Simpan Draf").click();
  await expect(page.getByRole("status").filter({ hasText: "tersimpan sebagai draf" })).toBeVisible();
  await expect(btn(page, "Hapus")).toBeVisible();
  await expect(btn(page, "Void")).toHaveCount(0);
  await btn(page, "Ubah").click();
  await cek(page);
  await foto(page, info, "form-penjualan");
  await btn(page, "Ganti tema terang atau gelap").click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await cek(page);
  await btn(page, "Ganti tema terang atau gelap").click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await btn(page, "Simpan Final").click();
  await btn(page, "Ya, Simpan").click();
  await expect(page.getByRole("alert").filter({ hasText: "stok minus" })).toContainText("tersedia 280 pcs, diminta 300 pcs");
  await expect(page.getByRole("table", { name: "Barang Dijual" })).toContainText("tersedia 280 pcs");
  await jumlah.fill("280");
  await harga.fill("2000");
  await expect(page.getByRole("region", { name: "Ringkasan" })).toContainText(/560\.000/);
  await btn(page, "Simpan Final").click();
  await btn(page, "Ya, Simpan").click();
  await expect(page.getByRole("status").filter({ hasText: "tersimpan." })).toBeVisible();
  await expect(page.getByText(/HPP|margin|harga bahan/i)).toHaveCount(0);
  await cek(page);
  await foto(page, info, "detail-penjualan");
  await page.evaluate(() => { window.print = () => { document.documentElement.dataset.cetak = "ya"; }; });
  await btn(page, "Cetak").click();
  await btn(page, "Ya, Lanjutkan").click();
  await expect(page.locator("html")).toHaveAttribute("data-cetak", "ya");
  await page.emulateMedia({ media: "print" });
  const nota = page.locator(".nota-outlet");
  await expect(nota.getByRole("img", { name: "Seblak Ngambek" })).toBeVisible();
  await expect(nota).toContainText(/560\.000/);
  if (info.project.name.startsWith("chromium")) {
    const pdf = await page.pdf({ preferCSSPageSize: true });
    expect(pdf.toString("latin1")).toMatch(/\/MediaBox\s*\[\s*0\s+0\s+59[45](?:\.\d+)?\s+84[12](?:\.\d+)?/);
  }
  await page.emulateMedia({ media: "screen" });
  await btn(page, "Ganti tema terang atau gelap").click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await cek(page);
  await btn(page, "Void").click();
  await expect(btn(page, "Void dokumen")).toBeDisabled();
  await page.getByLabel("Alasan Void").fill("[Contoh] Koreksi outlet.");
  await btn(page, "Void dokumen").click();
  await expect(page.getByRole("status").filter({ hasText: "dibatalkan." })).toBeVisible();
  await expect(page.getByText("[Contoh] Koreksi outlet.")).toBeVisible();
  await page.getByRole("link", { name: "Kembali ke Penjualan ke Outlet" }).click();
  await expect(page.getByRole("row").filter({ hasText: "PJ-CONTOH-002" })).toContainText("Void");
  await cek(page);
});

test("P8c · profil dan kepala Daftar Stok", async ({ page }, info) => {
  await page.goto(ck + "daftar-stok/");
  await expect(page.getByText("Pergerakan barang", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Buka faktur" })).toHaveCount(0);
  await expect(page.getByRole("table", { name: "Daftar Stok", exact: true })).toBeVisible();
  await foto(page, info, "daftar-stok");
  await sidebar(page);
  const akun = page.getByRole("button", { name: /Menu akun/ });
  await akun.click();
  const menu = page.getByRole("menu");
  await expect(menu.getByText("Inventory · Central Kitchen")).toBeVisible();
  await expect(menu.getByRole("menuitem")).toHaveText(["Keluar"]);
  await expect(menu).toHaveAttribute("data-side", "top");
  const pemicu = page.locator('[data-sidebar="footer"] [data-sidebar="menu-button"]');
  await expect.poll(async () => {
    const [tombol, popup] = await Promise.all([pemicu.boundingBox(), menu.boundingBox()]);
    return tombol && popup ? Math.abs(tombol.width - popup.width) : Infinity;
  }).toBeLessThanOrEqual(1);
  await cek(page);
  await foto(page, info, "menu-profil");
  if (page.viewportSize()!.width >= 768) {
    await page.keyboard.press("Escape");
    await toggle(page).click();
    await akun.click();
    await expect(menu).toHaveAttribute("data-side", "right");
    await expect(menu.getByRole("menuitem", { name: "Keluar" })).toBeVisible();
    await cek(page);
    await foto(page, info, "menu-profil-tertutup");
  }
});
