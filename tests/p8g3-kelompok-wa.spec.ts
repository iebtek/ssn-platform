import { tungguDokumenPembelian } from "./siap-dokumen-pembelian";
import { penjualanContohUntukTes } from "./p11e-contoh-fixture";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { potongKelompok } from "../apps/web/app/central-kitchen/_bersama/paging-kelompok";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";

const { PDFDocument, PageSizes } = createRequire(process.cwd() + "/apps/web/package.json")("pdf-lib") as typeof import("../apps/web/node_modules/pdf-lib");
const ck = "/central-kitchen/";
const teleponContoh = "08" + "0".repeat(7) + "7";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tesInventory = test.extend({
  storageState: async ({}, pakai) => pakai(await storagePeran("inventory")),
});

async function bukti(page: Page, info: TestInfo, nama: string) {
  if (!process.env.P8G3_GAMBAR || !info.project.name.startsWith("chromium")) return;
  await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8g3/" + nama + "-" + page.viewportSize()!.width + ".png",
    animations: "disabled", scale: "css" });
}

async function muatPDF(bytes: Uint8Array, info: TestInfo, nama: string) {
  expect(bytes.byteLength).toBeGreaterThan(0);
  const pdf = await PDFDocument.load(bytes);
  expect(pdf.getPageCount()).toBe(1);
  expect(pdf.getPages()[0].getSize()).toEqual({ width: PageSizes.A4[0], height: PageSizes.A4[1] });
  if (process.env.P8G3_GAMBAR && info.project.name === "chromium-1280") {
    await writeFile(info.outputPath(nama), bytes);
  }
}

test("judul kelompok diulang saat varian bersambung ke halaman berikut", () => {
  const kelompok = { id: "produk" };
  const row = [{ kelompok }, { kelompok }, { kelompok }, { kelompok: { id: "bahan" } }];
  expect(potongKelompok(row, 0, 2).map(({ judul, lanjutan }) => [judul, lanjutan])).toEqual([[true, false], [false, false]]);
  expect(potongKelompok(row, 2, 2).map(({ judul, lanjutan }) => [judul, lanjutan])).toEqual([[true, true], [true, false]]);
});

const tesHarga = test.extend({
  storageState: async ({}, pakai) => pakai(await storagePeran("owner")),
});

tesHarga("Harga Produk dan Atur Barang memakai kelompok varian, form memakai nama lengkap", async ({ page }, info) => {
  await penjualanContohUntukTes(page);
  await page.goto(ck + "harga-produk/");
  const tabel = page.getByRole("table", { name: "Harga Produk" });
  await expect(tabel.getByRole("columnheader", { name: "Kategori" })).toHaveCount(0);
  await expect(tabel.getByRole("row").filter({ hasText: "varian" })).toHaveText([
    /Bumbu Kencur.*2 varian/, /Minyak Bawang.*3 varian/, /Wonton.*1 varian/,
  ]);
  await expect(tabel.getByRole("row").filter({ hasText: "2 barang" })).toContainText("Bahan Baku");
  const harga = page.getByLabel("Harga Jual [Contoh] Minyak Bawang Botol 150 ml", { exact: true });
  await harga.fill("19000");
  await page.getByLabel("Harga Jual [Contoh] Wonton Plastik isi 10 pcs", { exact: true }).fill("14900");
  await expect(tabel.getByText("Margin", { exact: true })).toBeVisible();
  const pager = page.getByRole("navigation", { name: "Pagination tabel" });
  await expect(pager).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  await bukti(page, info, "harga-kelompok");

  const cari = page.getByRole("searchbox", { name: "Cari barang" });
  await cari.fill("minyak bawang");
  await expect(tabel.getByRole("row")).toHaveCount(5);
  await cari.fill("refill");
  await expect(tabel.getByRole("row")).toHaveCount(3);
  await expect(tabel.getByText("Refill 250 g", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(tabel.getByRole("row").filter({ hasText: /Minyak Bawang.*3 varian/ })).toBeVisible();

  const inventory = await storagePeran("inventory");
  await page.evaluate((simpanan) => {
    for (const { name, value } of simpanan) localStorage.setItem(name, value);
  }, inventory.origins[0].localStorage);
  await page.goto(ck + "penjualan-ke-outlet/");
  await tombol(page, "Buat dokumen").click();
  await expect(tombol(page, "Kirim ke WA")).toHaveCount(0);
  await tombol(page, "Atur Barang").click();
  const pilih = page.getByRole("dialog", { name: "Atur Barang" });
  const kelompok = pilih.getByRole("row").filter({ hasText: /\[Contoh\] Minyak BawangBumbu/ });
  await expect(kelompok.getByRole("checkbox")).toHaveCount(0);
  await expect(pilih.getByRole("columnheader", { name: "Harga Jual" })).toBeVisible();
  await pilih.getByRole("checkbox", { name: "[Contoh] Minyak Bawang Botol 150 ml", exact: true }).check();
  await pilih.getByRole("checkbox", { name: "[Contoh] Wonton Plastik isi 10 pcs", exact: true }).check();
  await bukti(page, info, "atur-barang");
  await pilih.getByRole("searchbox").fill("wonton");
  await expect(pilih.getByRole("checkbox")).toHaveCount(1);
  await tombol(page, "Terapkan (2)").click();
  await expect(page.getByRole("table", { name: "Barang Dijual" }).getByText("[Contoh] Minyak Bawang Botol 150 ml", { exact: true })).toBeVisible();
});

tesInventory("Nota mengirim PDF dan pesan sesuai perangkat", async ({ page, hasTouch }, info) => {
  await penjualanContohUntukTes(page);
  await page.route("**/rest/v1/ck_pembeli?**", (route) => route.fulfill({ json: [] }));
  await page.addInitScript(() => {
    window.open = (url) => { document.documentElement.dataset.waTujuan = String(url); return null; };
    Object.defineProperty(navigator, "canShare", { value: ({ files }: ShareData) => files?.length === 1 });
    Object.defineProperty(navigator, "share", { value: async ({ files, text }: ShareData) => {
      const file = files![0];
      const hasil = { nama: file.name, mime: file.type, teks: text, bytes: Array.from(new Uint8Array(await file.arrayBuffer())) };
      Object.assign(window, { hasilWA: hasil });
    } });
  });
  const master = page.waitForResponse("**/rest/v1/ck_pembeli?**");
  await page.goto(ck + "penjualan-ke-outlet/");
  await master;
  await tombol(page, "Aksi PJ-20261129-002").click();
  await page.getByRole("menuitem", { name: "Lihat detail", exact: true }).click();
  await expect(page.getByRole("region", { name: "Ringkasan" }).locator("button[data-aksi]")).toHaveText(["Void", "Kirim ke WA", "Cetak"]);
  await bukti(page, info, "menu-nota");
  await tombol(page, "Kirim ke WA").click();
  const dialog = page.getByRole("dialog", { name: "Kirim Nota ke WhatsApp" });
  const penerima = dialog.getByRole("textbox", { name: /Penerima/ });
  await expect(penerima).toHaveValue("");
  await expect(dialog.getByRole("textbox", { name: "Pesan" })).toHaveValue(
    "Halo Outlet Contoh 1,\nberikut Nota PJ-20261129-002 (4 barang, total Rp615.000).\n— Snara Food Central Kitchen");
  await expect(dialog.getByText("Nota-PJ-20261129-002.pdf")).toBeVisible();
  await expect(dialog.getByText(/A4 · 1 halaman/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  await bukti(page, info, "wa-nota");
  const teks = "[Contoh] Pesan Nota diubah";
  await dialog.getByRole("textbox", { name: "Pesan" }).fill(teks);
  const unduhan = hasTouch ? undefined : page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Kirim ke WA" }).click();
  await expect(dialog).toHaveCount(0);
  if (unduhan) {
    const file = await unduhan;
    expect(file.suggestedFilename()).toBe("Nota-PJ-20261129-002.pdf");
    await expect(page.locator("html")).toHaveAttribute("data-wa-tujuan",
      "https://web.whatsapp.com/send?" + new URLSearchParams({ text: teks }));
    expect(await page.evaluate(() => Reflect.get(window, "hasilWA"))).toBeUndefined();
    await muatPDF(await readFile((await file.path())!), info, "Nota.pdf");
  } else {
    const hasil = await page.evaluate(() => (window as unknown as { hasilWA: { nama: string; mime: string; teks: string; bytes: number[] } }).hasilWA);
    expect(hasil).toMatchObject({ nama: "Nota-PJ-20261129-002.pdf", mime: "application/pdf", teks });
    await muatPDF(new Uint8Array(hasil.bytes), info, "Nota.pdf");
  }
  if (process.env.P8G3_GAMBAR && info.project.name === "chromium-1280") {
    await page.pdf({ path: info.outputPath("Nota-cetak.pdf"), preferCSSPageSize: true, printBackground: true });
  }
});

test("PO memakai nomor Supplier dan mengunduh PDF saat membuka WhatsApp di browser", async ({ browser, baseURL, hasTouch }, info) => {
  const kode = crypto.randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p8g3-" + kode, "purchasing", true);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  async function rpc(nama: string, data: object) {
    const respons = await fetch(url + "/rest/v1/rpc/ck_" + nama, {
      method: "POST",
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + sesi.access_token, "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
    });
    expect(respons.ok, nama).toBe(true);
    return respons.json();
  }
  const nama = "[Contoh] Supplier " + kode;
  const supplier = await rpc("simpan_supplier", { nama, telepon: teleponContoh });
  const bahan = await rpc("simpan_bahan", { nama: "[Contoh] Tepung " + kode, sku: kode, satuan: [{ satuan: "g", konversi_ke_dasar: 1, harga_beli: 37 }] });
  const payload = { tanggal: "2026-11-29", supplier_id: supplier, baris: [{ bahan_id: bahan, satuan: "g", qty: 5, harga_satuan: 37 }] };
  const draf = await rpc("simpan_po", { ...payload, draf: true });
  const po = await rpc("simpan_po", { ...payload, draf: false });
  const context = await browser.newContext({ ...info.project.use, baseURL, storageState: storageUji(sesi) });
  try {
    const page = await context.newPage();
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "canShare", { value: () => false });
      window.open = (url) => { document.documentElement.dataset.waTujuan = String(url); return null; };
    });
    async function bukaPO(id: string) {
      const [baris] = await Promise.all([
        page.waitForResponse((r) => {
          const url = new URL(r.url());
          return url.pathname === "/rest/v1/ck_purchase_order_baris" && url.searchParams.get("po_id") === "eq." + id;
        }),
        page.goto(ck + "purchase-order/?id=" + id),
      ]);
      expect(baris.ok(), "Baris PO berhasil dimuat").toBe(true);
      await tungguDokumenPembelian(page);
    }
    await bukaPO(draf.id);
    await expect(tombol(page, "Ubah")).toBeVisible();
    await expect(tombol(page, "Kirim ke WA")).toHaveCount(0);
    await bukaPO(po.id);
    await expect(page.getByRole("region", { name: "Ringkasan" }).locator("button[data-aksi]")).toHaveText(["Void", "Kirim ke WA", "Cetak", "Buat Faktur Pembelian"]);
    await tombol(page, "Kirim ke WA").click();
    const dialog = page.getByRole("dialog", { name: "Kirim " + po.nomor + " ke WhatsApp" });
    await expect(dialog.getByRole("textbox", { name: /Penerima/ })).toHaveValue(teleponContoh);
    await expect(dialog.getByRole("textbox", { name: "Pesan" })).toHaveValue(
      "Halo " + nama + ",\nberikut Purchase Order " + po.nomor + " tanggal 29 Nov 2026 (1 barang, total Rp185).\nMohon dikonfirmasi. Terima kasih.\n— Snara Food Central Kitchen");
    await expect(dialog.getByText(/A4 · 1 halaman/)).toBeVisible();
    await bukti(page, info, "wa-po");
    const teks = "[Contoh] Pesan PO diubah";
    await dialog.getByRole("textbox", { name: "Pesan" }).fill(teks);
    const penerima = dialog.getByRole("textbox", { name: /Penerima/ });
    await penerima.fill("nomor tidak valid");
    await dialog.getByRole("button", { name: "Kirim ke WA" }).click();
    await expect(dialog.getByRole("alert")).toHaveText("Isi nomor WhatsApp penerima yang valid.");
    await expect(page.locator("html")).not.toHaveAttribute("data-wa-tujuan");
    await penerima.fill(teleponContoh);
    const download = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "Kirim ke WA" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe(po.nomor.replaceAll("/", "-") + ".pdf");
    const nomor = "62" + teleponContoh.slice(1);
    await expect(page.locator("html")).toHaveAttribute("data-wa-tujuan", hasTouch
      ? "https://wa.me/" + nomor + "?" + new URLSearchParams({ text: teks })
      : "https://web.whatsapp.com/send?" + new URLSearchParams({ text: teks, phone: nomor }));
    await muatPDF(await readFile((await file.path())!), info, "PO.pdf");
    if (process.env.P8G3_GAMBAR && info.project.name === "chromium-1280") {
      await page.pdf({ path: info.outputPath("PO-cetak.pdf"), preferCSSPageSize: true, printBackground: true });
    }
  } finally {
    await context.close();
  }
});
