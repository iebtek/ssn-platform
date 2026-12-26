import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran } from "./local-auth.mjs";

const supplier = "/central-kitchen/supplier/";
const faktur = "/central-kitchen/faktur-pembelian/";
const bayar = "/head-office/pembayaran-supplier/";
const laporan = "/head-office/laporan-pembayaran/";
const wallet = "/head-office/pengaturan-wallet/";
test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
const tombol = (p: Page, name: string) => p.getByRole("button", { name, exact: true });

async function banding(page: Page, info: TestInfo, layar: number, mode: "terang" | "gelap" = "terang") {
  if (!process.env.P14C2_GAMBAR || !info.project.name.startsWith("chromium")) return;
  const folder = "docs/modul/finance/qa-screenshot/p14c-2";
  await mkdir(folder, { recursive: true });
  const ukuran = page.viewportSize()!;
  // Pertahankan lebar perangkat. Perpanjang kanvas form agar isi yang digulir ikut terlihat.
  const formPanjang = layar === 12 || layar === 13;
  if (formPanjang) await page.setViewportSize({ ...ukuran, height: ukuran.width === 360 ? 1800 : 1300 });
  const app = await page.screenshot({ animations: "disabled", scale: "css", fullPage: formPanjang });
  if (formPanjang) await page.setViewportSize(ukuran);
  const mock = await page.context().newPage();
  try {
    await mock.setViewportSize(ukuran);
    await mock.goto(pathToFileURL(resolve("docs/modul/finance/referensi-mockup/mockup-pembayaran-v5.html")).href);
    if (mode === "gelap") await mock.getByRole("button", { name: /gelap/i }).first().click();
    const panel = await mock.locator("#s" + layar).screenshot({ animations: "disabled", scale: "css" });
    await mock.setContent(`<style>body{margin:0;font:16px system-ui}main{display:flex;gap:12px;width:max-content;background:#eee;padding:8px}img{display:block}h2{font-size:16px;margin:0 0 6px}</style><main>
      <section><h2>Mockup Owner</h2><img src="data:image/png;base64,${panel.toString("base64")}"></section>
      <section><h2>Aplikasi ${ukuran.width} px</h2><img src="data:image/png;base64,${app.toString("base64")}"></section></main>`);
    await mock.locator("main").screenshot({ path: `${folder}/banding-${layar}-${ukuran.width}-${mode}.png` });
  } finally { await mock.close(); }
}

async function bandingTema(page: Page, info: TestInfo, layar: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  if (!process.env.P14C2_GAMBAR || !info.project.name.startsWith("chromium")) return;
  await banding(page, info, layar);
  const tema = tombol(page, "Ganti tema terang atau gelap");
  await tema.click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await banding(page, info, layar, "gelap");
  await tema.click();
}

async function pemasok() {
  const kode = randomUUID().slice(0, 8);
  const { access_token: token } = await sesiUji("qa-p14c2-" + kode, "owner", true);
  const api = aksesProduksi(token);
  const nama = "Supplier uji " + kode;
  const id = await api.rpc<string>("ck_simpan_supplier", { nama, telepon: "uji", kota: "Semarang", termin_hari: 0 });
  return { ...api, nama, id, kode };
}

test("P14c-2 · Supplier menyimpan termin dan metode serta mencatat riwayat", async ({ page }, info) => {
  const uji = await pemasok();
  await page.goto(supplier);
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill(uji.nama);
  const baris = page.getByRole("row").filter({ hasText: uji.nama });
  await expect(baris).toContainText("Tunai");
  await tombol(page, "Metode bayar kosong").click();
  await expect(baris).toContainText("Belum diisi");
  await baris.getByRole("button", { name: /Ubah/ }).click();
  const termin = page.getByRole("radiogroup", { name: "Termin pembayaran" });
  await termin.getByText("3 hari", { exact: true }).click();
  await tombol(page, "Tambah metode").click();
  await page.getByRole("combobox", { name: "Metode bayar" }).click();
  await page.getByRole("option", { name: "Transfer" }).click();
  await tombol(page, "Terapkan").click();
  await expect(page.getByRole("alert")).toHaveText("Isi penyedia, nomor, dan atas nama untuk Transfer.");
  await page.getByRole("textbox", { name: "Penyedia", exact: true }).fill("Bank contoh");
  await page.getByRole("textbox", { name: "Nomor", exact: true }).fill("0000 0000 00");
  await page.getByRole("textbox", { name: "Atas nama", exact: true }).fill("Supplier contoh");
  await tombol(page, "Terapkan").click();
  await tombol(page, "Tambah metode").click();
  await tombol(page, "Terapkan").click();
  await expect(page.getByRole("alert")).toHaveText("Unggah foto QRIS terlebih dahulu.");
  await page.getByLabel("Foto QRIS", { exact: true }).setInputFiles("tests/p5-foto-contoh.jpg");
  await expect(page.getByRole("dialog").getByText("Foto QRIS terlampir")).toBeVisible();
  await tombol(page, "Terapkan").click();
  await tombol(page, "Simpan").click();
  await expect(page.getByText("Supplier tersimpan.", { exact: true })).toBeVisible();
  await tombol(page, "Metode bayar kosong").click();
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill(uji.nama);
  await expect(baris).toContainText("3 hari");
  await expect(baris).toContainText("Terisi");
  await baris.getByRole("button", { name: /Ubah/ }).click();
  await expect(page.getByRole("heading", { name: "Riwayat perubahan metode" })).toBeVisible();
  await expect(page.getByText("Tujuan pembayaran diubah dalam 7 hari terakhir.")).toBeVisible();
  await tombol(page, "Foto QRIS terlampir").click();
  const foto = page.getByRole("img", { name: "Foto QRIS supplier" });
  await expect(foto).toBeVisible();
  await expect.poll(() => foto.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await bandingTema(page, info, 12);
});

test("P14c-2 · Faktur menyembunyikan jatuh tempo sampai kolom dipilih", async ({ page }, info) => {
  const uji = await pemasok();
  const bahan = await uji.rpc<string>("ck_simpan_bahan", { nama: "Bahan " + uji.kode, sku: "T-" + uji.kode,
    satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }] });
  const fp = await uji.rpc<{ id: string; nomor: string }>("ck_simpan_faktur", {
    tanggal: hariProduksi, supplier_id: uji.id, baris: [{ bahan_id: bahan, satuan: "kg", qty: 2, harga_satuan: 1000 }],
  });
  await page.goto(faktur);
  await page.getByLabel("Cari dokumen", { exact: true }).fill(fp.nomor);
  const baris = page.getByRole("row").filter({ hasText: fp.nomor });
  await expect(baris).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Jatuh tempo" })).toHaveCount(0);
  await tombol(page, "Kolom").click();
  await page.getByRole("option", { name: "Jatuh tempo", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("columnheader", { name: "Jatuh tempo" })).toBeVisible();
  await expect(baris.getByText("Hari ini", { exact: true })).toBeVisible();
  await bandingTema(page, info, 10);
});

test("P14c-2 · Owner melihat status Wallet dan menyimpan izin akun", async ({ page, request }, info) => {
  let pengaturan = { status: "belum", ada_token: false, terputus_pada: null as string | null,
    akun: [{ id: "contoh-kasir", nama: "Kasir", diizinkan: true },
      { id: "contoh-b", nama: "Akun B", diizinkan: true }, { id: "contoh-c", nama: "Akun C", diizinkan: true }] };
  await page.route("**/rpc/fin_pengaturan_wallet", (route) => route.fulfill({ json: pengaturan }));
  await page.route("**/rpc/hrd_m2_wallet_pengaturan", (route) => route.fulfill({ json: [
    { outlet: "01", nama: "Outlet Contoh", akun: null },
  ] }));
  await page.route("**/rpc/hrd_m2_wallet_simpan", async (route) => {
    expect(route.request().postDataJSON().data).toEqual({ aksi: "simpan", akun: ["contoh-b", "contoh-c"] });
    pengaturan.akun = pengaturan.akun.map((a) => ({ ...a, diizinkan: a.id !== "contoh-kasir" }));
    await route.fulfill({ json: null });
  });
  const bukaAkun = async () => {
    await page.getByRole("tab", { name: "Akun", exact: true }).click();
    await page.getByRole("tab", { name: "Pembayaran Supplier", exact: true }).click();
  };
  await page.goto(wallet);
  await expect(page.getByRole("heading", { name: "Pengaturan Wallet" })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Belum tersambung" })).toBeVisible();
  await bukaAkun();
  await expect(page.getByText("Pembayaran dicatat sebagai Pengeluaran dengan label sesuai metode bayar.", { exact: false })).toBeVisible();
  const akun = page.getByRole("switch", { name: "Kasir" });
  await expect(akun).toBeChecked();
  await bandingTema(page, info, 13);
  await akun.click();
  await page.getByRole("button", { name: "Simpan", exact: true }).last().click();
  await expect(page.getByText("Pengaturan Wallet tersimpan.")).toBeVisible();
  pengaturan = { ...pengaturan, status: "tersambung", ada_token: true };
  await page.reload();
  await expect(page.getByRole("status").filter({ hasText: /^Tersambung$/ })).toBeVisible();
  pengaturan = { ...pengaturan, status: "terputus", terputus_pada: "2026-12-07T00:00:00Z" };
  await page.reload();
  await expect(page.getByRole("status").filter({ hasText: /^Terputus/ })).toBeVisible();
  await expect(page.getByLabel("Token Wallet", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("Token Wallet", { exact: true })).toHaveAttribute("placeholder", "••••••••");
  await bukaAkun();
  await expect(akun).not.toBeChecked();

  const manager = await sesiUji("qa-p14c2-wallet-manager", "manager", true);
  const ditolak = await request.get(process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/rpc/fin_pengaturan_wallet", {
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + manager.access_token },
  });
  expect(ditolak.status()).toBe(403);
});


test("P14c-2 · Laporan menampilkan metode aktual, filter dan bukti", async ({ page }, info) => {
  const pembayaran = { tanggal: hariProduksi, supplier: "Supplier contoh", faktur: ["FP-CONTOH"],
    akun: "Kasir", peran: "manager", bukti: "bukti-contoh.pdf" };
  await page.route("**/rpc/fin_laporan_pembayaran", (route) => route.fulfill({ json: [
    { ...pembayaran, id: "byr-1", nomor: "BYR-CONTOH-01", metode: "qris", total: 42000, status_wallet: "gagal" },
    { ...pembayaran, id: "byr-2", nomor: "BYR-CONTOH-02", metode: "tunai", total: 5000, status_wallet: "tercatat" },
  ] }));
  const { PDFDocument } = createRequire(resolve("apps/web/package.json"))("pdf-lib") as typeof import("../apps/web/node_modules/pdf-lib");
  const pdf = await PDFDocument.create();
  for (const nomor of [1, 2]) pdf.addPage([300, 500]).drawText("Bukti pembayaran uji " + nomor, { x: 30, y: 450 });
  const isiPdf = Buffer.from(await pdf.save());
  await page.route("**/storage/v1/object/sign/fin-bukti-bayar/**", (route) =>
    route.fulfill({ json: { signedURL: "/object/sign/fin-bukti-bayar/bukti-contoh.pdf?uji=1" } }));
  await page.route("**/storage/v1/object/sign/fin-bukti-bayar/bukti-contoh.pdf?uji=1", (route) =>
    route.fulfill({ contentType: "application/pdf", headers: { "Access-Control-Allow-Origin": "*" }, body: isiPdf }));
  const asetPdf = new Set<string>();
  page.on("request", (req) => {
    const jalur = new URL(req.url()).pathname;
    if (jalur.startsWith("/aset-pdf/")) asetPdf.add(jalur.split("/").at(-1)!);
  });
  await page.goto(laporan);
  await expect(page.getByRole("heading", { name: "Pembayaran Supplier" })).toBeVisible();
  const qris = page.getByRole("row").filter({ hasText: "BYR-CONTOH-01" });
  const tunai = page.getByRole("row").filter({ hasText: "BYR-CONTOH-02" });
  await expect(qris).toContainText("QRIS");
  await expect(tunai).toContainText("Tunai");
  const menu = qris.getByRole("button", { name: "Aksi BYR-CONTOH-01" });
  await menu.click();
  await expect(page.getByRole("menuitem", { name: "Coba lagi", exact: true })).toBeEnabled();
  await page.keyboard.press("Escape");
  // Tunggu menu selesai ditutup dan mengembalikan fokus sebelum membuka filter.
  await expect(page.getByRole("menu")).toBeHidden();
  await expect(menu).toBeFocused();
  await bandingTema(page, info, 11);
  await tombol(page, "Filter Metode").click();
  await page.getByRole("option", { name: "QRIS", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(qris).toBeVisible();
  await expect(tunai).toHaveCount(0);
  expect(asetPdf.size).toBe(0);
  const muatBukti = page.waitForResponse((r) => r.url().endsWith("bukti-contoh.pdf?uji=1") && r.ok());
  await qris.getByRole("button", { name: "Aksi BYR-CONTOH-01" }).click();
  await page.getByRole("menuitem", { name: "Lihat bukti", exact: true }).click();
  const bukti = page.getByRole("dialog", { name: "Bukti pembayaran" });
  await expect(bukti.getByText("BYR-CONTOH-01 · Supplier contoh · Rp42.000")).toBeVisible();
  await expect(bukti.getByRole("link")).toHaveCount(0);
  async function cekIsi(halaman: number) {
    const kanvas = bukti.getByRole("img", { name: "Halaman PDF " + halaman });
    await expect(kanvas).toBeVisible();
    expect(await kanvas.evaluate((element: HTMLCanvasElement) => {
      const piksel = element.getContext("2d")!.getImageData(0, 0, element.width, element.height).data;
      return piksel.some((warna, i) => i % 4 === 0 && warna < 180 && piksel[i + 3] > 0);
    })).toBe(true);
  }
  await cekIsi(1);
  await tombol(page, "Berikutnya").click();
  await cekIsi(2);
  expect(asetPdf.has("pdf.min.mjs")).toBe(true);
  expect(asetPdf.has("pdf.worker.min.mjs")).toBe(true);
  await expect(bukti.getByText("2 dari 2")).toBeVisible();
  expect((await muatBukti).headers()["content-type"]).toContain("application/pdf");
  if (process.env.P14C4_PDF) await bukti.screenshot({ path: info.outputPath("bukti-pdf.png") });
});


test("P14c-2 · Kartu Jatuh tempo menghitung Faktur siap dibayar sampai besok", async ({ page }, info) => {
  const uji = await pemasok();
  const bahan = await uji.rpc<string>("ck_simpan_bahan", { nama: "Gula " + uji.kode, sku: "JT-" + uji.kode,
    satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }] });
  const tanggal = (geser: number) => {
    const hari = new Date(hariProduksi + "T00:00:00Z");
    hari.setUTCDate(hari.getUTCDate() + geser);
    return hari.toISOString().slice(0, 10);
  };
  const daftar = [];
  for (const geser of [-1, 0, 1, 2]) {
    daftar.push(await uji.rpc<{ id: string; nomor: string }>("ck_simpan_faktur", {
      tanggal: tanggal(Math.min(geser, 0)), supplier_id: uji.id,
      baris: [{ bahan_id: bahan, satuan: "kg", qty: 1, harga_satuan: 1000 }],
    }));
  }
  await page.route("**/rest/v1/ck_faktur?*", async (route) => {
    const respons = await route.fetch();
    const data = await respons.json() as { id: string }[];
    const terpilih = data.filter((r) => daftar.some((d) => d.id === r.id)).map((r) => {
      const geser = daftar.findIndex((d) => d.id === r.id) - 1;
      return { ...r, status_bayar: "siap_bayar", jatuh_tempo: tanggal(geser) };
    });
    await route.fulfill({ response: respons, json: terpilih });
  });
  await page.goto(bayar);
  const kartu = page.getByRole("region", { name: "Jatuh tempo", exact: true });
  await expect(kartu).toContainText("Rp3.000");
  await expect(kartu).toContainText("3 Faktur");
  await expect(kartu.getByRole("img", { name: "1 lewat jatuh tempo, 1 hari ini, 1 besok" })).toBeVisible();
  await bandingTema(page, info, page.viewportSize()!.width === 360 ? 2 : 1);
});

test("P14c-2 · Purchasing melihat Laporan tanpa aksi kirim ulang", async ({ browser }, info) => {
  const context = await browser.newContext({ storageState: await storagePeran("purchasing"), viewport: info.project.use.viewport });
  try {
    const page = await context.newPage();
    await page.route("**/rpc/fin_laporan_pembayaran", (route) => route.fulfill({ json: [{
      tanggal: hariProduksi, supplier: "Supplier contoh", faktur: ["FP-CONTOH"],
      akun: "Kasir", peran: "manager", bukti: "bukti-contoh.pdf", id: "byr-1", nomor: "BYR-CONTOH-01",
      metode: "qris", total: 42000, status_wallet: "gagal",
    }] }));
    await page.goto(laporan);
    const row = page.getByRole("row").filter({ hasText: "BYR-CONTOH-01" });
    await expect(row).toContainText("Gagal");
    await expect(row.getByRole("button", { name: "Aksi BYR-CONTOH-01" })).toHaveCount(0);
    await expect(row.getByRole("button", { name: "Lihat bukti BYR-CONTOH-01" })).toBeVisible();
    await expect(row.getByRole("button", { name: /^Coba lagi/ })).toHaveCount(0);
  } finally { await context.close(); }
});
