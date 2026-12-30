import { buktiP45 } from "./p45-bukti";
import { tungguFormBahan } from "./siap-form-bahan";
import { randomUUID } from "node:crypto";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { cariDataInduk } from "./data-induk-fixture";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const ck = "/central-kitchen/";
const bahan = ck + "bahan-baku/";
const harga = ck + "harga-produk/";
const penjualan = ck + "penjualan-ke-outlet/";
const label = "Bisa dijual ke Outlet";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tanda = (page: Page) => page.getByRole("switch", { name: label, exact: true });

async function bukti(page: Page, info: TestInfo, nama: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  if (process.env.P9Z_GAMBAR && info.project.name.startsWith("chromium")) {
    await page.screenshot({ path: `docs/modul/produksi-ck/qa-screenshot/p9z/${page.viewportSize()!.width}-${nama}.png`, animations: "disabled" });
  }
}

async function bukaUbah(page: Page, nama: string) {
  const baris = await cariDataInduk(page, "Bahan Baku", nama);
  await tungguFormBahan(page, "ubah", () => baris.getByRole("button", { name: "Ubah " + nama, exact: true }).click());
  await expect(page.getByLabel("Nama bahan", { exact: true })).toHaveValue(nama);
}

async function bukaKatalog(page: Page, alamat: string) {
  const [respons] = await Promise.all([
    page.waitForResponse((r) => new URL(r.url()).pathname === "/rest/v1/ck_harga_produk"),
    page.goto(alamat),
  ]);
  expect(respons.ok()).toBe(true);
}

async function simpan(page: Page) {
  await tombol(page, "Simpan").click();
  await expect(page.getByRole("status").filter({ hasText: "Bahan baku tersimpan." })).toBeVisible();
}

async function bukaPemilih(page: Page, { tanpaKolom = false, daftarKosong = false } = {}) {
  if (daftarKosong) {
    await page.route("**/rest/v1/ck_penjualan?**", (route) => route.fulfill({ json: [] }), { times: 1 });
  }
  if (tanpaKolom) await page.goto(penjualan);
  else await bukaKatalog(page, penjualan);
  if (daftarKosong) {
    await expect(page.getByRole("table").getByRole("button", { name: "Buat dokumen", exact: true })).toBeEnabled();
  }
  await page.getByRole("main").locator("header").getByRole("button", { name: "Buat dokumen", exact: true }).click();
  await tombol(page, "Atur Barang").click();
  const dialog = page.getByRole("dialog", { name: "Atur Barang" });
  await expect(dialog).toBeVisible();
  return dialog;
}

test("P9z · tanda tersimpan dan bahan aktif muncul di dua katalog Outlet", async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  const kode = randomUUID().slice(0, 8);
  const nama = "[Contoh] Cup P9z " + kode;
  const pembeli = "[Contoh] Pembeli P9z " + kode;
  await page.goto(ck + "data-pembeli/");
  await tombol(page, "Tambah pembeli").click();
  await page.getByLabel("Nama pembeli").fill(pembeli);
  await page.getByLabel("Telepon", { exact: true }).fill("fiktif");
  await tombol(page, "Simpan").click();
  await expect(page.getByRole("status").filter({ hasText: "Pembeli tersimpan." })).toBeVisible();
  await page.goto(bahan);
  await tungguFormBahan(page, "buat", () => tombol(page, "Buat bahan baku").click());
  await page.getByLabel("Nama bahan", { exact: true }).fill(nama);
  await page.getByLabel("SKU bahan", { exact: true }).fill("P9Z-" + kode);
  await page.getByLabel("Nama satuan", { exact: true }).fill("pcs");
  await expect(tanda(page)).not.toBeChecked();
  await tanda(page).click();
  await expect(tanda(page)).toBeChecked();
  await buktiP45(page, "bahan-baku", tanda(page));
  await simpan(page);
  await bukaUbah(page, nama);
  await expect(tanda(page)).toBeChecked();
  await bukti(page, info, "bahan-baku");

  await bukaKatalog(page, harga);
  const tabel = page.getByRole("table", { name: "Harga Produk", exact: true });
  const grup = () => tabel.getByRole("row").filter({ hasText: /Bahan Baku.*barang/ });
  await page.getByRole("searchbox", { name: "Cari barang", exact: true }).fill(nama);
  await expect(tabel.getByLabel("Harga Jual " + nama, { exact: true })).toBeVisible();
  await expect(grup()).toBeVisible();
  await expect(tabel.getByRole("row").filter({ hasText: nama })).toHaveCount(1);
  await bukti(page, info, "harga-produk");
  await tabel.getByLabel("Harga Jual " + nama, { exact: true }).fill("12000");
  await page.getByRole("region", { name: "Harga berubah" })
    .getByRole("button", { name: /^Simpan( perubahan)?$/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Harga jual tersimpan." })).toBeVisible();

  let dialog = await bukaPemilih(page, { daftarKosong: true });
  await dialog.getByRole("searchbox", { name: "Cari barang untuk dijual" }).fill(nama);
  const barang = dialog.getByRole("checkbox", { name: nama, exact: true });
  await expect(barang).toBeVisible();
  await bukti(page, info, "pilih-barang");
  await barang.check();
  await dialog.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole("combobox", { name: /Pembeli/ }).click();
  await page.getByRole("option", { name: pembeli, exact: true }).click();
  await page.getByLabel("Jumlah " + nama, { exact: true }).fill("1");
  await expect(page.getByLabel("Harga Jual " + nama, { exact: true })).toHaveValue("12.000");
  await tombol(page, "Simpan Final").click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Tetap Final", exact: true }).click();
  const sukses = page.getByRole("status").filter({ hasText: /PJ-.* tersimpan\./ });
  await expect(sukses).toBeVisible();
  const nomor = (await sukses.innerText()).split(" ")[0];
  await expect(page.locator(".nota-outlet")).toContainText(nama);

  await page.goto(bahan);
  await bukaUbah(page, nama);
  await page.getByRole("switch", { name: "Status", exact: true }).click();
  await simpan(page);
  await bukaKatalog(page, harga);
  await expect(tabel).not.toHaveAttribute("aria-busy", "true");
  await expect(tabel.getByLabel("Harga Jual " + nama, { exact: true })).toHaveCount(0);
  dialog = await bukaPemilih(page);
  await dialog.getByRole("searchbox", { name: "Cari barang untuk dijual" }).fill(nama);
  await expect(dialog.getByText("Tidak ada barang yang cocok.")).toBeVisible();

  await page.goto(bahan);
  await bukaUbah(page, nama);
  await expect(tanda(page)).toBeChecked();
  await page.getByRole("switch", { name: "Status", exact: true }).click();
  await tanda(page).click();
  await expect(tanda(page)).not.toBeChecked();
  await simpan(page);
  await bukaKatalog(page, harga);
  await expect(tabel).not.toHaveAttribute("aria-busy", "true");
  await expect(tabel.getByLabel("Harga Jual " + nama, { exact: true })).toHaveCount(0);
  dialog = await bukaPemilih(page);
  await dialog.getByRole("searchbox", { name: "Cari barang untuk dijual" }).fill(nama);
  await expect(dialog.getByText("Tidak ada barang yang cocok.")).toBeVisible();
  await page.goto(penjualan);
  await tombol(page, "Aksi " + nomor).click();
  await page.getByRole("menuitem", { name: "Lihat detail", exact: true }).click();
  await expect(page.locator(".nota-outlet")).toContainText(nama);
});

test("P9z · database tanpa kolom baru masih bisa membuka form dan melaporkan katalog belum siap", async ({ page }) => {
  await page.route((url) => url.pathname === "/rest/v1/ck_bahan" &&
    (url.searchParams.has("bisa_dijual") || !!url.searchParams.get("select")?.includes("bisa_dijual")),
  (route) => route.fulfill({ status: 400, json: { code: "42703", message: "column ck_bahan.bisa_dijual does not exist" } }));

  await page.route("**/rest/v1/ck_harga_produk?**", (route) => route.fulfill({
    status: 404, json: { code: "PGRST205", message: "Katalog belum tersedia" },
  }));

  await page.goto(bahan);
  await tungguFormBahan(page, "buat", () => tombol(page, "Buat bahan baku").click());
  await expect(page.getByLabel("Nama bahan", { exact: true })).toBeEnabled();
  await expect(tanda(page)).toBeDisabled();
  await page.goto(harga);
  const galat = page.getByRole("alert").filter({ hasText: "Harga Produk belum bisa dimuat." });
  await expect(galat.getByRole("button", { name: "Coba lagi" })).toBeVisible();
  const dialog = await bukaPemilih(page, { tanpaKolom: true });
  await expect(dialog.getByText("Barang untuk Penjualan belum bisa dimuat.")).toBeVisible();
  await expect(dialog.getByRole("checkbox")).toHaveCount(0);
});
