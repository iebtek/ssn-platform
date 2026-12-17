import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { hariProduksi } from "./fixture-produksi-db";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
const id = "00000000-0000-4000-8000-000000000144";
const supplier = "Supplier Uji";
const teknis = "Could not find the function in the schema cache";
const sqlError = (message: string, code = "PGRST202") => ({ status: 400, json: { code, message } });
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function banding(page: Page, info: TestInfo, layar: string, app: Locator, pemilih: string) {
  if (!process.env.P14C4_GAMBAR || info.project.name === "webkit-360") return;
  const folder = "docs/modul/finance/qa-screenshot/p14c-4";
  await mkdir(folder, { recursive: true });
  const mock = await page.context().newPage();
  const ukuran = page.viewportSize()!;
  try {
    await mock.goto(pathToFileURL(resolve("docs/modul/finance/referensi-mockup/mockup-revisi-pembayaran-7des.html")).href);
    if (layar === "bayar") await page.setViewportSize({ ...ukuran, height: 1350 });
    for (const tema of ["terang", "gelap"]) {
      await page.evaluate((gelap) => document.documentElement.classList.toggle("dark", gelap), tema === "gelap");
      const aplikasi = await app.screenshot({ animations: "disabled", scale: "css" });
      const acuan = await mock.locator(pemilih).screenshot({ animations: "disabled", scale: "css" });
      const gabung = await page.context().newPage();
      try {
        await gabung.setContent(`<style>body{margin:0;font:14px system-ui}main{width:max-content;display:flex;align-items:start;gap:14px;padding:10px;background:#eee}img{display:block}b{display:block;margin-bottom:6px}</style><main>
        <section><b>Mockup Owner · terang</b><img src="data:image/png;base64,${acuan.toString("base64")}"></section>
        <section><b>Aplikasi · ${ukuran.width} px · ${tema}</b><img src="data:image/png;base64,${aplikasi.toString("base64")}"></section></main>`);
        await gabung.locator("main").screenshot({ path: `${folder}/banding-${layar}-${ukuran.width}-${tema}.png` });
      } finally { await gabung.close(); }
    }
  } finally {
    await page.evaluate(() => document.documentElement.classList.remove("dark"));
    await page.setViewportSize(ukuran);
    await mock.close();
  }
}

test("Termin jelas dan galat metode Supplier memakai pesan Indonesia", async ({ page }, info) => {
  await page.route("**/rest/v1/ck_supplier?**", (r) => r.fulfill({ json: [
    { id, nama: supplier, telepon: "uji", termin_hari: 3, status: "aktif" },
  ] }));
  await page.route("**/rpc/ck_rincian_metode_supplier", (r) => r.fulfill(sqlError(teknis)));
  await page.goto("/central-kitchen/supplier/");
  await page.getByRole("button", { name: "Ubah " + supplier, exact: true }).click();
  await expect(page.getByText("Metode bayar belum bisa dimuat.")).toBeVisible();
  const termin = page.getByRole("radiogroup", { name: "Termin pembayaran" });
  const aktif = termin.getByText("3 hari", { exact: true });
  await expect(aktif).toHaveAttribute("data-state", "on");
  expect(await aktif.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(
    await termin.getByText("2 hari", { exact: true }).evaluate((el) => getComputedStyle(el).backgroundColor),
  );
  await banding(page, info, "termin", termin.locator(".."), ".kotak.a");
  await expect(page.getByText(teknis)).toHaveCount(0);
});

test("Dialog Bayar menahan galat teknis dan mempertahankan pesan aturan", async ({ page }, info) => {
  await page.route("**/rest/v1/ck_supplier?**", (r) => r.fulfill({ json: [{ id, nama: supplier, status: "aktif" }] }));
  await page.route("**/rest/v1/ck_faktur?**", (r) => r.fulfill({ json: [{
    id, supplier_id: id, nomor: "FP-UJI", tanggal: hariProduksi, dibuat_pada: hariProduksi,
    status: "Diterima", status_bayar: "siap_bayar", total: 50400,
  }] }));
  await page.route("**/rpc/fin_pilihan_bayar", (r) => r.fulfill(sqlError(teknis)), { times: 1 });
  await page.goto("/head-office/pembayaran-supplier/");
  await page.getByRole("checkbox", { name: "Pilih FP-UJI", exact: true }).check();
  await tombol(page, "Bayar").click();
  const dialog = page.getByRole("dialog", { name: "Bayar " + supplier });
  await expect(dialog.getByRole("alert")).toHaveText("Pilihan bayar belum bisa dimuat. Coba lagi.");
  await expect(dialog.getByText(teknis)).toHaveCount(0);
  await page.route("**/rpc/fin_pilihan_bayar", (r) => r.fulfill({ json: {
    metode: [{ jenis: "qris", nama_merchant: "Contoh", foto_qris: "qris-uji.jpg" }],
    akun: [{ id: "kasir-uji", nama: "Kasir" }], kategori: "Bahan Pasar dan Bahan", catatan: "Bahan Uji · FP-UJI",
  } }));
  await page.route("**/storage/v1/object/sign/ck-supplier-qris/**", (r) => r.fulfill({
    json: { signedURL: "/object/sign/ck-supplier-qris/qris-uji.jpg?uji=1" },
  }));
  await page.route("**/storage/v1/object/sign/ck-supplier-qris/qris-uji.jpg?uji=1", (r) => r.fulfill({
    path: process.env.P14C4_GAMBAR && process.env.P14C4_QR || "tests/fixtures/p14z-foto-barang.jpg",
    contentType: "image/jpeg",
  }));
  await dialog.getByRole("button", { name: "Coba lagi" }).click();
  await expect(dialog.getByRole("button", { name: "QRIS" })).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.getByRole("img", { name: "QRIS supplier" })).toBeVisible();
  await dialog.locator('input[type=file][accept*="application/pdf"]').setInputFiles("tests/fixtures/p14z-foto-barang.jpg");
  await expect(dialog.getByRole("button", { name: "Simpan" })).toBeEnabled();
  await banding(page, info, "bayar", dialog, ".dlg.da");
  const aturan = "Total Faktur sudah berubah. Muat ulang sebelum membayar.";
  await page.route("**/rpc/fin_bayar_faktur", (r) => r.fulfill(sqlError(aturan, "P0001")));
  await dialog.getByRole("button", { name: "Simpan" }).click();
  await expect(dialog.getByRole("alert")).toHaveText(aturan);
});

test("Pengaturan Wallet membedakan galat teknis dari aturan", async ({ page }) => {
  await page.route("**/rpc/fin_pengaturan_wallet", (r) => r.fulfill({ json: {
    status: "belum", ada_token: false, akun: [{ id: "kasir-uji", nama: "Kasir", diizinkan: true }],
  } }));
  await page.route("**/rpc/hrd_m2_wallet_pengaturan", (r) => r.fulfill({ json: [] }));
  await page.route("**/rpc/hrd_m2_wallet_simpan", (r) => r.fulfill(sqlError(teknis)), { times: 1 });
  await page.goto("/head-office/pengaturan-wallet/");
  await page.getByLabel("Token Wallet", { exact: true }).fill("contoh-uji");
  await page.getByRole("form", { name: "Sambungan" }).getByRole("button", { name: "Simpan" }).click();
  await expect(page.locator("main").getByRole("alert")).toHaveText("Pengaturan Wallet belum tersimpan. Coba lagi.");
  const aturan = "Akun Wallet tidak dikenal.";
  await page.route("**/rpc/hrd_m2_wallet_simpan", (r) => r.fulfill(sqlError(aturan, "P0001")));
  await page.getByRole("form", { name: "Sambungan" }).getByRole("button", { name: "Simpan" }).click();
  await expect(page.locator("main").getByRole("alert")).toHaveText(aturan);
});

test("Foto bukti terlihat di dialog dengan ringkasan pembayaran", async ({ page }, info) => {
  const asetPdf: string[] = [];
  page.on("request", (req) => {
    const jalur = new URL(req.url()).pathname;
    if (jalur.startsWith("/aset-pdf/")) asetPdf.push(jalur);
  });
  await page.route("**/rpc/fin_laporan_pembayaran", (r) => r.fulfill({ json: [{
    id, nomor: "BYR-UJI", tanggal: hariProduksi, supplier, faktur: ["FP-UJI"], metode: "tunai",
    akun: "Kasir", total: 50400, status_wallet: "tercatat", bukti: "bukti-uji.jpg",
  }] }));
  await page.route("**/storage/v1/object/sign/fin-bukti-bayar/**", (r) => r.fulfill({
    json: { signedURL: "/object/sign/fin-bukti-bayar/bukti-uji.jpg?uji=1" },
  }));
  await page.route("**/storage/v1/object/sign/fin-bukti-bayar/bukti-uji.jpg?uji=1", (r) => r.fulfill({
    path: "tests/fixtures/p14z-foto-barang.jpg", contentType: "image/jpeg",
  }));
  await page.goto("/head-office/laporan-pembayaran/");
  await tombol(page, "Lihat bukti BYR-UJI").click();
  const dialog = page.getByRole("dialog", { name: "Bukti pembayaran" });
  await expect(dialog.getByText("BYR-UJI · Supplier Uji · Rp50.400", { exact: true })).toBeVisible();
  await expect(dialog.getByRole("img", { name: "Foto bukti pembayaran" })).not.toHaveJSProperty("naturalWidth", 0);
  await expect(dialog.getByRole("link")).toHaveCount(0);
  await banding(page, info, "bukti", dialog, "body > .dlg");
  await dialog.getByRole("button", { name: "Tutup bukti", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(asetPdf).toEqual([]);
  await expect(page).toHaveURL(/pembayaran-supplier\/\?tab=laporan$/);
});
