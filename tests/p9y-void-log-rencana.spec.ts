import { klikAksiBilah } from "./bilah-aksi";
import { cariDaftarLog } from "./siap-daftar-log";
import { fixtureStatusLog, fixtureRencana, fixtureProduksi, pilihTanggalRencana, simpanRencanaLayar, tanggalRencana } from "./fixture-produksi-db";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

const log = "/central-kitchen/log-produksi/";
const rencana = "/central-kitchen/rencana-produksi/";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const dialogVoid = (page: Page) => page.getByRole("alertdialog", { name: "Void Rencana?" });

async function gambar(page: Page, info: TestInfo, nama: string) {
  if (!process.env.P9Y_GAMBAR || !info.project.name.startsWith("chromium")) return;
  await page.screenshot({
    path: "docs/modul/produksi-ck/qa-screenshot/p9y/" + page.viewportSize()!.width + "-" + nama + ".png",
    animations: "disabled",
  });
}

test("Log Void tampil bersama status lain dan dapat disaring", async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  const uji = await fixtureStatusLog();
  await page.goto(log);
  const tabel = await cariDaftarLog(page, uji.namaSub);
  const daftar = tabel.locator("tbody").getByRole("row");
  const selesai = daftar.filter({ has: page.getByRole("cell", { name: uji.nomorSelesai, exact: true }) });
  const voidLog = daftar.filter({ has: page.getByRole("cell", { name: uji.nomorVoid, exact: true }) });
  await expect(voidLog.getByText("Void", { exact: true })).toBeVisible();
  await expect(selesai.getByText("Selesai", { exact: true })).toBeVisible();
  if (process.env.P9Y_GAMBAR) {
    await tabel.getByRole("columnheader", { name: "Status", exact: true }).scrollIntoViewIfNeeded();
  }
  await gambar(page, info, "log-void");
  await tombol(page, "Filter Status").click();
  await page.getByRole("option", { name: "Void", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(daftar).toHaveCount(1);
  await expect(daftar).toContainText(uji.namaSub);
  await expect(voidLog.getByText("Void", { exact: true })).toBeVisible();
});

test("Void sebagian menjelaskan produk dan menyisakan Rencana Berjalan", async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  const uji = await fixtureRencana(info, 3);
  await page.goto(rencana);
  await page.getByRole("textbox", { name: "Cari tanggal atau produk" }).fill(uji.namaSub);
  const tabel = page.getByRole("table", { name: "Rencana Produksi", exact: true });
  const berjalan = tabel.getByRole("row").filter({ hasText: uji.kode }).filter({ has: page.getByText("Berjalan", { exact: true }) });
  await berjalan.getByRole("button", { name: /^Lihat rencana / }).click();
  await tombol(page, "Atur Produk").click();
  const atur = page.getByRole("dialog", { name: "Atur Produk" });
  await atur.getByRole("searchbox", { name: "Cari produk" }).fill(uji.nama);
  await atur.getByRole("checkbox", { name: uji.nama, exact: true }).uncheck();
  await atur.getByRole("button", { name: "Terapkan (2)", exact: true }).click();
  await simpanRencanaLayar(page, tombol(page, "Simpan"), uji.tanggal, "Aktif");
  await expect(page.getByRole("status").filter({ hasText: "Rencana produksi tersimpan." })).toBeVisible();

  await klikAksiBilah(page, "Void");
  const dialog = dialogVoid(page);
  await expect(dialog).toContainText("1 produk belum dimasak akan dibatalkan: " + uji.namaLain + ".");
  await expect(dialog).toContainText("1 produk sudah dimasak tetap berjalan: " + uji.namaSub + ".");
  await expect(dialog).toContainText("Untuk membatalkannya, Void Log-nya.");
  await expect(dialog.getByRole("button", { name: "Void Rencana", exact: true })).toBeDisabled();
  await dialog.getByLabel("Alasan Void").fill("Pesanan bumbu dibatalkan.");
  await gambar(page, info, "void-rencana");
  await dialog.getByRole("button", { name: "Void Rencana", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "1 produk dibatalkan. 1 produk sudah dimasak tetap berjalan." })).toBeVisible();
  const produk = page.getByRole("table", { name: "Produk yang Dimasak", exact: true });
  await expect(produk.getByRole("row").filter({ hasText: uji.namaLain }).getByText("Void", { exact: true })).toBeVisible();
  await expect(produk.getByRole("row").filter({ hasText: uji.namaSub })).toContainText("Periksa, terkunci");
  await expect(tombol(page, "Void")).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "Batch " + uji.namaLain, exact: true })).toBeDisabled();
  await expect(produk.getByText(/^Sisa belum dikemas/)).toHaveCount(0);
  await gambar(page, info, "rencana-void-sebagian");

  await page.getByRole("link", { name: "Kembali ke Rencana Produksi" }).click();
  await expect(berjalan).toContainText("1/1");
  await berjalan.getByRole("button", { name: /^Lihat rencana / }).click();
  await expect(tombol(page, "Void")).toHaveCount(0);
});

test("Rencana yang seluruh produknya belum dimasak tetap dapat di-Void", async ({ page }, info) => {
  const uji = await fixtureProduksi();
  // Sisihkan rentang untuk alur ini karena tanggal baru dipakai setelah mengisi formulir.
  const tanggal = await tanggalRencana(uji, info, 180);
  await page.goto(rencana);
  await tombol(page, "Buat Rencana").click();
  await pilihTanggalRencana(page, tanggal);
  await tombol(page, "Atur Produk").click();
  const atur = page.getByRole("dialog", { name: "Atur Produk" });
  await atur.getByRole("searchbox", { name: "Cari produk" }).fill(uji.nama);
  await atur.getByRole("checkbox", { name: uji.nama, exact: true }).check();
  await atur.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
  await page.getByRole("textbox", { name: "PIC " + uji.nama, exact: true }).fill("Tim masak");
  await simpanRencanaLayar(page, tombol(page, "Simpan"), tanggal, "Aktif");
  await expect(page.getByRole("status").filter({ hasText: "Rencana produksi tersimpan." })).toBeVisible();
  await klikAksiBilah(page, "Void");
  const dialog = dialogVoid(page);
  await dialog.getByLabel("Alasan Void").fill("Jadwal produksi dibatalkan.");
  await dialog.getByRole("button", { name: "Void Rencana", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Rencana produksi di-Void." })).toBeVisible();
  await page.getByRole("link", { name: "Kembali ke Rencana Produksi" }).click();
  await page.getByRole("textbox", { name: "Cari tanggal atau produk" }).fill(uji.nama);
  const tabel = page.getByRole("table", { name: "Rencana Produksi", exact: true });
  await expect(tabel.getByRole("row").filter({ hasText: uji.nama }).getByText("Void", { exact: true })).toBeVisible();
});
