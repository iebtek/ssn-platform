import { klikAksiBilah } from "./bilah-aksi";
import { penjualanContohUntukTes } from "./p11e-contoh-fixture";
import { pembeliContohUntukTes } from "./p9i-pembeli-fixture";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { auditAksesibilitas } from "./audit-aksesibilitas";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { sesiUji, storagePeran } from "./local-auth.mjs";

const ck = "/central-kitchen/";
const folder = "docs/modul/produksi-ck/qa-screenshot/p8c";
const btn = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const toggle = (page: Page) => btn(page, "Buka atau tutup menu");

async function sidebar(page: Page) {
  if (await toggle(page).getAttribute("aria-expanded") === "false") await toggle(page).click();
  return page.getByRole("navigation", { name: "Menu Central Kitchen" });
}

async function cek(page: Page) {
  const { violations } = await auditAksesibilitas(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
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

test("P8c · grup Produksi memuat Acuan Packing dan satu Log Produksi", async ({ page }, info) => {
  await page.goto(ck);
  const nav = await sidebar(page);
  const produksi = nav.getByRole("button", { name: "Produksi", exact: true });
  if ((await produksi.getAttribute("aria-expanded")) !== "true") await produksi.click();
  await expect(nav.getByRole("link", { name: /^(Acuan Produksi|Acuan Packing|Rencana Produksi|Log Produksi)$/ }))
    .toHaveText(["Acuan Produksi", "Acuan Packing", "Rencana Produksi", "Log Produksi"]);
  await expect(nav.getByRole("link", { name: "Daftar Log", exact: true })).toHaveCount(0);
  await foto(page, info, "menu-produksi");
  await page.goto(ck + "daftar-log/");
  await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
});

test("P8c · Penjualan dari draf sampai final, cetak dan Void", async ({ page }, info) => {
  await penjualanContohUntukTes(page);
  await pembeliContohUntukTes(page);
  await page.goto(ck);
  const nav = await sidebar(page);
  const grup = nav.getByRole("button", { name: "Penjualan", exact: true });
  if (await grup.getAttribute("aria-expanded") !== "true") await grup.click();
  await nav.getByRole("link", { name: "Penjualan", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Penjualan", exact: true })).toBeVisible();
  await cek(page);
  await foto(page, info, "daftar-penjualan");
  await btn(page, "Buat dokumen").click();
  await page.getByRole("combobox", { name: /Pembeli/ }).click();
  await page.getByRole("option", { name: "Outlet Contoh 2", exact: true }).click();
  await btn(page, "Atur Barang").click();
  const dialog = page.getByRole("dialog", { name: "Atur Barang" });
  await dialog.getByRole("checkbox", { name: "[Contoh] Wonton Plastik isi 10 pcs", exact: true }).check();
  const kerupuk = dialog.getByRole("row").filter({ hasText: "[Contoh] Kerupuk Kemasan" });
  await expect(kerupuk).toContainText("Bahan Baku");
  await kerupuk.getByRole("checkbox").check();
  await expect(dialog.getByRole("row").filter({ hasText: "[Contoh] Adonan Wonton" })).toHaveCount(0);
  await expect(dialog.getByRole("row").filter({ hasText: "[Contoh] Minyak Bawang Botol 150 ml" })).toContainText("Produk");
  await expect(dialog.getByRole("checkbox", { name: "[Contoh] Kulit Ayam" })).toHaveCount(0);
  await expect(dialog.getByText("Dagang", { exact: true })).toHaveCount(0);
  await foto(page, info, "barang-penjualan");
  await btn(page, "Terapkan").click();
  const jumlah = page.getByLabel("Jumlah [Contoh] Wonton Plastik isi 10 pcs", { exact: true });
  const tabel = page.getByRole("table", { name: "Barang Dijual" });
  await expect(tabel.getByRole("textbox", { name: /^Harga Jual / })).toHaveCount(0);
  await expect(tabel.getByRole("row", { name: /Wonton Plastik isi 10 pcs/ })
    .getByRole("cell", { name: "Rp15.000", exact: true }).first()).toBeVisible();
  await jumlah.fill("25");
  await expect(tabel.getByRole("row", { name: /Kerupuk Kemasan/ })
    .getByRole("cell", { name: "Rp12.000", exact: true }).first()).toBeVisible();
  await page.getByLabel("Jumlah [Contoh] Kerupuk Kemasan", { exact: true }).fill("2");
  await btn(page, "Simpan Draf").click();
  await expect(page.getByRole("status").filter({ hasText: "tersimpan sebagai draf" })).toBeVisible();
  const ringkasan = page.getByRole("region", { name: "Ringkasan" });
  await expect(ringkasan.locator("button[data-aksi]")).toHaveText(["Hapus", "Ubah", "Simpan Final"]);
  const batalAksi = page.viewportSize()!.width < 640 ? btn(page, "Lainnya") : btn(page, "Hapus");
  const hapus = await batalAksi.boundingBox();
  const simpan = await btn(page, "Simpan Final").boundingBox();
  if (page.viewportSize()!.width < 768) {
    expect(simpan!.y).toBeGreaterThan(hapus!.y);
    const bilah = await ringkasan.locator("[data-tombol-bilah]").boundingBox();
    expect(Math.abs(simpan!.width - bilah!.width)).toBeLessThanOrEqual(1);
  } else {
    expect(simpan!.x).toBeGreaterThan(hapus!.x);
  }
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
  const kurang = page.getByRole("alertdialog");
  await expect(kurang.getByRole("table")).toContainText("−5");
  await btn(page, "Batal").click();
  await jumlah.fill("20");
  await expect(page.getByRole("region", { name: "Ringkasan" })).toContainText(/324\.000/);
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
  await expect(nota.getByRole("img", { name: "Logo Snara Food" })).toBeVisible();
  await expect(nota).toContainText(/324\.000/);
  if (info.project.name.startsWith("chromium")) {
    const pdf = await page.pdf({ preferCSSPageSize: true });
    expect(pdf.toString("latin1")).toMatch(/\/MediaBox\s*\[\s*0\s+0\s+59[45](?:\.\d+)?\s+84[12](?:\.\d+)?/);
  }
  await page.emulateMedia({ media: "screen" });
  await btn(page, "Ganti tema terang atau gelap").click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await cek(page);
  const ukuran = page.viewportSize()!;
  await page.setViewportSize({ width: 820, height: ukuran.height });
  await cek(page);
  await expect(ringkasan.getByRole("button")).toHaveText(["Void", "Kirim ke WA", "Cetak"]);
  await page.setViewportSize(ukuran);
  await klikAksiBilah(page, "Void");
  await expect(btn(page, "Void dokumen")).toBeDisabled();
  await page.getByLabel("Alasan Void").fill("[Contoh] Koreksi outlet.");
  await btn(page, "Void dokumen").click();
  await expect(page.getByRole("status").filter({ hasText: "dibatalkan." })).toBeVisible();
  await expect(page.getByText("[Contoh] Koreksi outlet.")).toBeVisible();
  const nomor = (await page.getByRole("status").filter({ hasText: "dibatalkan." }).textContent())!.split(" ")[0];
  await page.getByRole("link", { name: "Kembali ke Penjualan", exact: true }).click();
  await expect(page.getByRole("row").filter({ hasText: nomor })).toContainText("Void");
  await cek(page);
});

test("P8c · U29 dan U32 Faktur memuat konversi panjang di dalam sel", async ({ page }, info) => {
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p8c-" + kode, "inventory", true);
  async function rpc(nama: string, data: unknown) {
    const respons = await page.request.post(process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/rpc/" + nama, {
      data: { data },
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: "Bearer " + sesi.access_token,
      },
    });
    expect(respons.ok(), nama).toBe(true);
    return respons.json();
  }

  const bahan = await rpc("ck_simpan_bahan", {
    nama: "[Contoh] Konversi " + kode, sku: kode,
    satuan: [
      { satuan: "Dus (2.000pcs)", konversi_ke_dasar: 1 },
      { satuan: "Palet", konversi_ke_dasar: 2000 },
    ],
  });
  const supplier = await rpc("ck_simpan_supplier", { nama: "[Contoh] Pemasok " + kode, telepon: "UJI" });
  const faktur = await rpc("ck_simpan_faktur", {
    tanggal: "2026-11-28", supplier_id: supplier, draf: true,
    baris: [{ bahan_id: bahan, satuan: "Palet", qty: 738, harga_satuan: 12000 }],
  });
  const [rincian] = await Promise.all([
    page.waitForResponse((respons) => {
      const url = new URL(respons.url());
      return respons.request().method() === "GET" && url.pathname === "/rest/v1/ck_faktur_baris"
        && url.searchParams.get("faktur_id") === "eq." + faktur.id;
    }),
    page.goto(ck + "faktur-pembelian/?id=" + faktur.id),
  ]);
  expect(rincian.ok()).toBe(true);
  await rincian.finished();
  await expect(page.locator("[data-kepala-detail]").getByText(faktur.nomor, { exact: true })).toHaveCSS("font-size", "16px");
  const qp = page.getByRole("textbox", { name: "Diterima", exact: true });
  const cell = page.getByRole("cell").filter({ has: qp });
  const konversi = cell.getByText("= 1.476.000 Dus (2.000pcs)", { exact: true });
  async function muatDiSel() {
    await expect(konversi).toBeVisible();
    expect(await konversi.evaluate((el) => {
      const td = el.closest("td")!;
      const batas = td.getBoundingClientRect();
      const isian = td.querySelector("input")!.getBoundingClientRect();
      const teks = document.createRange();
      teks.selectNodeContents(el);
      return Array.from(teks.getClientRects()).every((r) =>
        r.left >= batas.left && r.right <= batas.right && r.top >= batas.top && r.bottom <= batas.bottom &&
        (r.top >= isian.bottom - 1 || r.left >= isian.right - 1));
    })).toBe(true);
    await cek(page);
  }
  await muatDiSel();
  if (process.env.P8C_GAMBAR) {
    await cell.evaluate((el) => {
      const wadah = el.closest<HTMLElement>('[data-slot="table-container"]')!;
      wadah.scrollLeft += Math.max(0, el.getBoundingClientRect().right - wadah.getBoundingClientRect().right);
    });
    await konversi.evaluate((el) => el.scrollIntoView({ block: "center", inline: "nearest" }));
  }
  await foto(page, info, "faktur-konversi");
  const ringkasan = page.getByRole("region", { name: "Ringkasan" });
  await expect(ringkasan.locator("button[data-aksi]")).toHaveText(["Hapus", "Ubah", "Simpan Final"]);
  await btn(page, "Ubah").click();
  await muatDiSel();
  await btn(page, "Ganti tema terang atau gelap").click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await muatDiSel();
});

test("P8c · profil dan kepala Inventori Stok", async ({ page }) => {
  await page.goto(ck + "inventori-stok/");
  await expect(page.getByText("Pergerakan barang", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Buka faktur" })).toHaveCount(0);
  await expect(page.getByRole("table", { name: "Inventori Stok", exact: true })).toBeVisible();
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
  if (page.viewportSize()!.width >= 768) {
    await page.keyboard.press("Escape");
    await toggle(page).click();
    await akun.click();
    await expect(menu).toHaveAttribute("data-side", "right");
    await expect(menu.getByRole("menuitem", { name: "Keluar" })).toBeVisible();
    await cek(page);
  }
});
