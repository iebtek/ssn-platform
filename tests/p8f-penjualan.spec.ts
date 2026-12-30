import { buktiPopupCK } from "./p181-c-bukti";
import { contohPagination } from "./p21f-fixture-pagination";
import { klikAksiBilah } from "./bilah-aksi";
import { penjualanContohUntukTes } from "./p11e-contoh-fixture";
import { cekTabelGeser, cekTabTabel, gambarTabel } from "./cek-tabel-geser";
import { pembeliContohUntukTes } from "./p9i-pembeli-fixture";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const ck = "/central-kitchen/";
const minyak = "[Contoh] Minyak Bawang Botol 150 ml";
const wonton = "[Contoh] Wonton Plastik isi 10 pcs";
const cup = "[Contoh] Cup Sablon 16 oz";
const tombol = (page: Page, nama: string) => page.getByRole("button", { name: nama, exact: true });

const tesInventory = test.extend({
  storageState: async ({}, pakai) => pakai(await storagePeran("inventory")),
});

async function bukti(page: Page, info: TestInfo, layar: number) {
  if (!process.env.P8F_GAMBAR || !info.project.name.startsWith("chromium")) return;
  await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8f/" + layar + "-" + page.viewportSize()!.width + ".png",
    animations: "disabled", scale: "css" });
}
async function cekDaftar(page: Page) {
  const pager = page.getByRole("navigation", { name: "Pagination tabel" });
  const berikut = pager.getByRole("button", { name: "Halaman berikutnya" });
  await expect(page.getByRole("main").getByRole("table")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  await expect(berikut).toBeVisible();
  const [bilah, tombol] = await Promise.all([pager.boundingBox(), berikut.boundingBox()]);
  expect(Math.abs(bilah!.height - tombol!.height)).toBeLessThanOrEqual(1);
}

const tesHarga = test.extend({
  storageState: async ({}, pakai) => pakai(await storagePeran("owner")),
});

tesHarga("harga baru dipakai Penjualan dan stok kurang bisa difinalkan", async ({ page }, info) => {
  await penjualanContohUntukTes(page, true);
  await pembeliContohUntukTes(page);
  await page.goto(ck + "harga-produk/");
  await expect(page.getByRole("heading", { name: "Harga Produk" })).toBeVisible();
  const menu = page.getByRole("navigation", { name: "Jejak halaman" });
  await menu.getByRole("button", { name: "Penjualan", exact: true }).click();
  await expect(page.getByRole("menu").getByRole("menuitem")).toHaveText(["Harga Produk", "Penjualan"]);
  await page.keyboard.press("Escape");
  const harga = page.getByLabel("Harga Jual " + minyak, { exact: true });
  await expect(harga).toHaveValue("18.000");
  await harga.fill("19000");
  await page.getByLabel("Harga Jual " + wonton, { exact: true }).fill("14900");
  const ubahan = page.getByRole("region", { name: "Harga berubah" });
  await expect(ubahan).toContainText("2 barang");
  await expect(page.getByLabel("Harga Jual " + cup, { exact: true })).toHaveValue("");
  await expect(page.getByText("Adonan Wonton")).toHaveCount(0);
  await cekDaftar(page);
  await bukti(page, info, page.viewportSize()!.width === 360 ? 2 : 1);
  await ubahan.getByRole("button", { name: /^Simpan( perubahan)?$/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Harga jual tersimpan." })).toBeVisible();

  const manager = await storagePeran("manager");
  await page.evaluate((simpanan) => {
    for (const { name, value } of simpanan) localStorage.setItem(name, value);
  }, manager.origins[0].localStorage);
  await page.goto(ck + "penjualan-ke-outlet/");
  await cekDaftar(page);
  await bukti(page, info, 3);
  await tombol(page, "Buat dokumen").click();
  await page.getByRole("combobox", { name: /Pembeli/ }).click();
  await page.getByRole("option", { name: "Pembeli Umum Contoh" }).click();
  await tombol(page, "Atur Barang").click();
  const pilih = page.getByRole("dialog", { name: "Atur Barang" });
  const pemilihBarang = pilih.getByRole("table", { name: "Pilihan barang" });
  if (page.viewportSize()!.width === 360) {
    await cekTabelGeser(pemilihBarang);
    const centang = pemilihBarang.getByRole("checkbox");
    await cekTabTabel(centang.nth(0), centang.nth(1));
    const baris = pemilihBarang.getByRole("row").filter({ has: page.getByRole("checkbox", { name: minyak, exact: true }) });
    await expect(baris).toBeVisible();
    await expect(pemilihBarang.getByRole("columnheader", { name: "Satuan" })).toBeVisible();
  }
  await gambarTabel(page, pemilihBarang, "penjualan-pemilih");
  await expect(pilih.getByRole("checkbox", { name: "[Contoh] Adonan Wonton", exact: true })).toHaveCount(0);
  await expect(pilih.getByRole("checkbox", { name: "[Contoh] Wonton", exact: true })).toHaveCount(0);
  await pilih.getByRole("checkbox", { name: minyak, exact: true }).check();
  await pilih.getByRole("checkbox", { name: cup, exact: true }).check();
  await expect(pilih.getByRole("columnheader", { name: "Pilih", exact: true })).toBeVisible();
  await expect(pilih.getByText("2 dipilih", { exact: true })).toBeVisible();
  await buktiPopupCK(pilih, "penjualan-ke-outlet");
  await pilih.getByRole("button", { name: "Terapkan (2)", exact: true }).click();

  const rincian = page.getByRole("table", { name: "Barang Dijual" });
  if (page.viewportSize()!.width === 360) {
    await cekTabelGeser(rincian);
    await cekTabTabel(rincian.getByLabel("Jumlah " + minyak, { exact: true }),
      rincian.getByLabel("Harga Jual " + minyak, { exact: true }),
      rincian.getByRole("button", { name: "Hapus " + minyak, exact: true }));
  }
  await gambarTabel(page, rincian, "penjualan-nota");
  await expect(page.getByLabel("Harga Jual " + minyak, { exact: true })).toHaveValue("19.000");
  await expect(page.getByLabel("Harga Jual " + cup, { exact: true })).toHaveValue("");
  await page.getByLabel("Jumlah " + minyak, { exact: true }).fill("15");
  await page.getByLabel("Jumlah " + cup, { exact: true }).fill("1");
  await tombol(page, "Simpan Final").click();
  await expect(page.getByRole("alert").filter({ hasText: "Harga Jual" })).toBeVisible();
  await page.getByLabel("Harga Jual " + cup, { exact: true }).fill("1000");
  await tombol(page, "Simpan Draf").click();
  const tersimpan = page.getByRole("status").filter({ hasText: "tersimpan sebagai draf" });
  await expect(tersimpan).toBeVisible();
  const nomor = (await tersimpan.innerText()).split(" ")[0];
  await tombol(page, "Ubah").click();
  await expect(menu.locator("[data-slot=breadcrumb-item]")).toHaveText(["Central Kitchen", "Penjualan", "Penjualan", nomor]);
  await expect(menu.locator("[aria-current=page]")).toHaveText(nomor);
  expect(await menu.locator("[aria-current=page]").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  await bukti(page, info, 4);
  await tombol(page, "Simpan Final").click();
  const konfirmasi = page.getByRole("alertdialog");
  const sel = konfirmasi.getByRole("row").filter({ hasText: "Minyak Bawang Botol 150 ml" }).getByRole("cell");
  await expect(sel).toHaveText([minyak, "10", "15", "−5"]);
  const wadah = konfirmasi.locator("[data-slot=table-container]");
  expect(await wadah.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await bukti(page, info, 5);
  await konfirmasi.getByRole("button", { name: "Tetap Final" }).click();
  await expect(page.getByLabel("Stok CK " + minyak, { exact: true })).toHaveText("−5");
  const viewport = page.viewportSize()!;
  await page.setViewportSize({ width: 794, height: 1123 });
  await page.emulateMedia({ media: "print" });
  const nota = page.locator(".nota-outlet");
  await expect(nota.getByRole("heading", { name: "Nota Penjualan" })).toBeVisible();
  await expect(nota.getByRole("img", { name: "Logo Snara Food" })).toBeVisible();
  await expect(nota).toContainText("Rp286.000");
  await expect(nota.getByText("Diserahkan", { exact: true })).toBeVisible();
  await expect(nota.getByText("Diterima", { exact: true })).toBeVisible();
  if (info.project.name.startsWith("chromium")) {
    const pdf = await page.pdf({ preferCSSPageSize: true });
    expect(pdf.toString("latin1")).toMatch(/\/Type\s*\/Pages\s*\/Count\s+1\b/);
  }
  if (process.env.P8F_GAMBAR && info.project.name.startsWith("chromium")) {
    await nota.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8f/6-" + viewport.width + ".png",
      animations: "disabled", scale: "css" });
  }
  await page.setViewportSize(viewport);
  await page.emulateMedia({ media: "screen" });
  await klikAksiBilah(page, "Void");
  await page.getByLabel("Alasan Void").fill("[Contoh] Koreksi penjualan.");
  await tombol(page, "Void dokumen").click();
  await expect(page.getByLabel("Stok CK " + minyak, { exact: true })).toHaveText("10");
  await menu.getByRole("link", { name: "Penjualan", exact: true }).click();
  await expect(menu.locator("[data-slot=breadcrumb-item]")).toHaveText(["Central Kitchen", "Penjualan", "Penjualan"]);
  await expect(tombol(page, "Buat dokumen")).toBeVisible();
});

tesInventory("Inventory menyimpan Pembeli di database dengan pola Supplier", async ({ page }, info) => {
  const nama = "[Contoh] Pembeli " + crypto.randomUUID().slice(0, 6);
  await contohPagination(page, "data-pembeli");
  await page.goto(ck + "data-pembeli/");
  await cekDaftar(page);
  await tombol(page, "Tambah pembeli").click();
  const menu = page.getByRole("navigation", { name: "Jejak halaman" });
  const jejak = menu.locator("[data-slot=breadcrumb-item]");
  await expect(jejak).toHaveText(["Central Kitchen", "Data Utama", "Pembeli", "Data baru"]);
  expect(await menu.evaluate((el) => el.scrollWidth)).toBe(await menu.evaluate((el) => el.clientWidth));
  await page.getByLabel("Nama pembeli").fill(nama);
  await tombol(page, "Simpan").click();
  await expect(page.getByRole("alert").filter({ hasText: "Isi telepon pembeli." })).toBeVisible();
  const telepon = page.getByLabel("Telepon", { exact: true });
  await expect(telepon).toHaveAttribute("aria-invalid", "true");
  await expect(telepon).toHaveAccessibleDescription("Isi telepon pembeli.");
  await tombol(page, "Batal").click();
  await tombol(page, "Tambah pembeli").click();
  await page.getByLabel("Nama pembeli").fill(nama);
  await page.getByLabel("Telepon", { exact: true }).fill("fiktif");
  await page.getByLabel("Kota *", { exact: true }).fill("Kota Contoh");
  await page.getByLabel("Alamat *", { exact: true }).fill("Alamat Contoh");
  await page.getByLabel("Keterangan *", { exact: true }).fill("[Contoh] Catatan");
  await bukti(page, info, 8);
  await tombol(page, "Simpan").click();
  const row = page.getByRole("row").filter({ hasText: nama });
  await expect(row).toContainText("Aktif");
  await page.reload();
  await expect(row).toContainText("Kota Contoh");
  await expect(row.getByRole("button", { name: /Hapus/ })).toHaveCount(0);
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill("fiktif");
  await expect(row).toBeVisible();
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill("");
  await bukti(page, info, 7);
  await row.getByRole("button", { name: "Ubah " + nama, exact: true }).click();
  await expect(jejak).toHaveText(["Central Kitchen", "Data Utama", "Pembeli", nama]);
  await menu.getByRole("link", { name: "Pembeli", exact: true }).click();
  await expect(jejak).toHaveText(["Central Kitchen", "Data Utama", "Pembeli"]);
  await expect(row).toBeVisible();
  // Cache menampilkan baris sebelum permintaan pembaruan setelah navigasi selesai.
  await page.unrouteAll({ behavior: "wait" });
});
