import { lainnyaBilah, ukurPasanganBilah } from "./bilah-aksi";
import { tungguDokumenPembelian } from "./siap-dokumen-pembelian";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { aksesProduksi, fixtureRencana, fixtureStatusLog, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran } from "./local-auth.mjs";
import { acuanContohUntukTes } from "./p11c-contoh-fixture";
import { penjualanContohUntukTes } from "./p11e-contoh-fixture";
import { unggahFotoUji } from "./p5-foto-fixture.mjs";

const ck = "/central-kitchen/";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const menu = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
const ikon = {
  void: "ban", hapus: "trash-2", ubah: "pencil", cetak: "printer", wa: "message-circle", draf: "save",
  simpan: "check", tambah: "plus", faktur: "receipt", import: "upload", lihat: "eye", kolom: "settings-2", batal: "x",
  "pakai-po": "file-text", setujui: "circle-check", kirim: "send",
} as const;
type Aksi = keyof typeof ikon;

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

async function cekBilah(page: Page, info: TestInfo, nama: string, aksi: Aksi[], utama?: Aksi) {
  const bilah = page.locator("[data-tombol-bilah]").filter({ has: page.locator("[data-aksi]") });
  // Indikator muat bisa belum muncul tepat setelah navigasi. Tunggu bilah yang akan diukur.
  await bilah.first().waitFor({ state: "visible", timeout: 25_000 });
  await expect(tombol(page, "Tindakan")).toHaveCount(0);
  await expect(bilah).toHaveCount(1);
  const panel = bilah.locator("..");
  const angka = panel.locator(":scope > [data-angka-bilah]");
  await expect(angka).toHaveCount(1);
  const lebar = info.project.use.viewport!.width;
  await expect(angka.locator("span")).toHaveCSS("font-size", lebar === 360 ? "14px" : "16px");
  const nilai = angka.locator("output");
  if (nama === "supplier" || nama === "data-pembeli") {
    await expect(nilai).toHaveCount(0);
  } else {
    await expect(nilai).toHaveCSS("font-size", lebar === 360 ? "20px" : "24px");
    await expect(nilai).toHaveCSS("font-weight", "700");
    await expect(nilai).toHaveCSS("font-variant-numeric", "tabular-nums");
  }
  const semua = bilah.locator("button[data-aksi]");
  await expect(semua).toHaveCount(aksi.length);
  for (const [i, tipe] of aksi.entries()) {
    const b = semua.nth(i);
    await expect(b).toHaveAttribute("data-aksi", tipe);
    const bentuk = ikon[tipe];
    await expect(b.locator(bentuk ? "svg.lucide-" + bentuk : "svg")).toHaveCount(bentuk ? 1 : 0);
    await expect(b).toHaveAttribute("data-variant", tipe === utama ? "default" : "outline");
    if (tipe === "void" || tipe === "hapus") await expect(b).toHaveClass(/border-bahaya\/35.*text-action-bahaya/);
  }
  const utamaTombol = bilah.locator("[data-utama]");
  await expect(utamaTombol).toHaveCount(utama ? 1 : 0);
  if (lebar === 360) {
    await ukurPasanganBilah(bilah);
    if (utama) {
      await expect(utamaTombol).toBeVisible();
      const kotakUtama = (await utamaTombol.boundingBox())!;
      const kotakBilah = (await bilah.boundingBox())!;
      const terlihat = bilah.getByRole("button");
      const jumlah = await terlihat.count();
      expect(kotakUtama.height).toBeGreaterThanOrEqual(44);
      if (jumlah === 2) {
        const kedua = (await terlihat.first().boundingBox())!;
        expect(Math.abs(kotakUtama.y - kedua.y)).toBeLessThanOrEqual(1);
        expect(Math.abs(kotakUtama.width - kedua.width)).toBeLessThanOrEqual(1);
      } else {
        expect(Math.abs(kotakUtama.width - kotakBilah.width)).toBeLessThanOrEqual(1);
        if (jumlah > 2) expect(kotakUtama.y).toBeGreaterThan((await terlihat.nth(jumlah - 2).boundingBox())!.y);
      }
    }
    const merusak = aksi.filter((tipe) => tipe === "void" || tipe === "hapus");
    if (merusak.length) {
      for (const tipe of merusak) await expect(bilah.locator('button[data-aksi="' + tipe + '"]')).toBeHidden();
      await lainnyaBilah(page).click();
      for (const tipe of merusak) {
        const item = page.getByRole("menuitem").and(page.locator('[data-aksi="' + tipe + '"]'));
        await expect(item).toHaveAttribute("data-variant", "destructive");
        await expect(item.locator("svg.lucide-" + ikon[tipe])).toHaveCount(1);
      }
      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu")).toBeHidden();
    }
  } else if (aksi.length === 1 && aksi[0] === "void") {
    const [panel, voidButton] = await Promise.all([bilah.locator("..").boundingBox(), semua.boundingBox()]);
    expect(voidButton!.x - panel!.x).toBeLessThanOrEqual(26);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (process.env.P12H_GAMBAR && info.project.name.startsWith("chromium")) {
    await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
    await panel.screenshot({ path: `${process.env.P12H_GAMBAR}/${nama}-${lebar}.png`, animations: "disabled", scale: "css" });
  }
  return bilah;
}

async function cekMenuWA(page: Page, nomor: string, dialog: Locator) {
  await tombol(page, "Aksi " + nomor).click();
  await expect(menu(page, "Kirim ke WA").locator("svg.lucide-message-circle")).toHaveCount(1);
  await menu(page, "Kirim ke WA").click();
  // PDF baru dibuat setelah PDF viewer dan baris dokumen siap.
  await expect(dialog).toBeVisible({ timeout: 25_000 });
  await expect(dialog.getByRole("status")).toContainText("A4 · 1 halaman", { timeout: 25_000 });
  await dialog.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(dialog).toHaveCount(0);
}

test("P12h · aturan ikon dan tombol berbahaya terpusat", () => {
  const akar = "apps/web/app/central-kitchen/";
  const baca = (jalur: string) => readFileSync(akar + jalur, "utf8");
  const bersama = baca("_bersama/tombol-aksi.tsx");
  for (const aksi of Object.keys(ikon)) expect(bersama).toMatch(new RegExp(`(?:\\b${aksi}|"${aksi}")\\s*:`));
  expect(bersama).toContain('aksi === "void" || aksi === "hapus"');
  expect(bersama).toContain("border-bahaya/35 text-action-bahaya");
  for (const jalur of [
    "purchase-order/isian-pembelian.tsx", "penjualan-ke-outlet/page.tsx", "stok-opname/isian-stok.tsx",
    "log-produksi/form-log.tsx", "rencana-produksi/form-rencana.tsx", "acuan-produksi/page.tsx", "acuan-packing/page.tsx",
  ]) {
    const sumber = baca(jalur);
    expect(sumber).not.toMatch(/TindakanCetak|>Tindakan<|border-(destructive|primary|bahaya)\/35/);
    expect(sumber).toMatch(/aksi: "(?:void|hapus)"[^\n]*merusak: true/);
  }
});

test("P12h · seluruh ringkasan bilah memakai AngkaBilah", () => {
  const akar = "apps/web/app/central-kitchen/";
  for (const jalur of readdirSync(akar, { recursive: true }).filter((f) => f.endsWith(".tsx"))) {
    const sumber = readFileSync(akar + jalur, "utf8");
    if (/aria-label="Ringkasan"|<section[^>]*aria-label="Harga berubah"|function BilahAcuan/.test(sumber)) {
      expect(sumber, jalur).toContain("<AngkaBilah");
    }
    if (jalur !== "_bersama/angka-bilah.tsx") {
      expect(sumber, jalur).not.toMatch(/\bdata-angka-bilah\b/);
    }
  }
});

test("P12h · Penjualan Final, menu WA, Draf tersimpan dan Draf baru", async ({ page }, info) => {
  await penjualanContohUntukTes(page);
  await page.goto(ck + "penjualan-ke-outlet/");
  const final = "PJ-20261129-002";
  const wa = page.getByRole("dialog", { name: "Kirim Nota ke WhatsApp" });
  await cekMenuWA(page, final, wa);
  await expect(page).toHaveURL(/penjualan-ke-outlet\/$/);
  await tombol(page, "Aksi " + final).click();
  await menu(page, "Lihat detail").click();
  await cekBilah(page, info, "penjualan", ["void", "wa", "cetak"], "cetak");
  await tombol(page, "Kirim ke WA").click();
  await expect(wa.getByRole("radio", { name: "Nota A4" })).toBeChecked();
  await wa.getByText("Surat Jalan", { exact: true }).click();
  await expect(wa.getByRole("status")).toHaveText("80 mm · isi 78 mm · 1 halaman · tanpa harga");
  await wa.getByRole("button", { name: "Batal", exact: true }).click();
  await page.getByRole("link", { name: "Kembali ke Penjualan", exact: true }).click();

  await tombol(page, "Aksi PJ-20261129-003").click();
  await menu(page, "Lihat detail").click();
  await cekBilah(page, info, "draf-lihat", ["hapus", "ubah", "simpan"], "simpan");
  await tombol(page, "Ubah").click();
  await cekBilah(page, info, "draf-ubah", ["hapus", "batal", "draf", "simpan"], "simpan");
  await page.locator("[data-tombol-bilah]").getByRole("button", { name: "Batal" }).click();
  await page.getByRole("link", { name: "Kembali ke Penjualan", exact: true }).click();
  await tombol(page, "Buat dokumen").click();
  await cekBilah(page, info, "draf-baru", ["batal", "draf", "simpan"], "simpan");
});

test("P12h · PO, Faktur, Opname dan Terbuang mempertahankan aksi yang diizinkan", async ({ page }, info) => {
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p12h-" + kode, "owner", true);
  const { rpc, permintaan } = aksesProduksi(sesi.access_token);
  const [bahan, supplier_id] = await Promise.all([
    rpc<string>("ck_simpan_bahan", { nama: "Bahan " + kode, sku: "P12H-" + kode,
      satuan: [{ satuan: "g", konversi_ke_dasar: 1 }] }),
    rpc<string>("ck_simpan_supplier", { nama: "Pemasok " + kode, telepon: "uji" }),
  ]);
  const doc = { tanggal: hariProduksi, supplier_id, baris: [{ bahan_id: bahan, satuan: "g", qty: 10, harga_satuan: 100 }] };
  type Dok = { id: string; nomor: string };
  const [po, faktur, drafPO] = await Promise.all([
    rpc<Dok>("ck_simpan_po", doc), rpc<Dok>("ck_simpan_faktur", doc),
    rpc<Dok>("ck_simpan_po", { ...doc, draf: true, catatan: "Catatan tersimpan" }),
  ]);
  const opname = await rpc<Dok>("ck_simpan_opname", { tanggal: hariProduksi,
    baris: [{ item_id: bahan, jenis_item: "bahan", rincian_satuan: { g: 10 } }] });
  const keluar = { tanggal: hariProduksi, baris: [{ item_id: bahan, jenis_item: "bahan", satuan: "g", qty: 1, alasan: "Rusak" }] };
  const draf = await rpc<Dok>("ck_simpan_terbuang", { ...keluar, draf: true });
  const respons = await permintaan("ck_stok_terbuang_baris?terbuang_id=eq." + draf.id);
  expect(respons.ok).toBe(true);
  const [b] = await respons.json();
  await unggahFotoUji(process.env.NEXT_PUBLIC_SUPABASE_URL, sesi, draf.id + "/" + b.id + ".jpg");
  const terbuang = await rpc<Dok>("ck_simpan_terbuang", { ...keluar, id: draf.id });

  const versi = await permintaan("ck_stok_terbuang?select=diubah_pada&id=eq." + terbuang.id);
  expect(versi.ok).toBe(true);
  const [pengajuan] = await versi.json();
  await rpc("ck_putuskan_terbuang", { id: terbuang.id, keputusan: "setujui", diubah_pada: pengajuan.diubah_pada });

  await page.goto(ck + "purchase-order/");
  await page.getByRole("textbox", { name: "Cari dokumen" }).fill(po.nomor);
  await cekMenuWA(page, po.nomor, page.getByRole("dialog", { name: "Kirim " + po.nomor + " ke WhatsApp" }));
  await expect(page).toHaveURL(/purchase-order\/$/);
  let ukuranPO: string | undefined;
  for (const [jalur, id, aksi, utama] of [
    ["purchase-order", po.id, ["void", "wa", "cetak", "faktur"], "faktur"],
    ["faktur-pembelian", faktur.id, ["void", "cetak"], "cetak"],
    ["stok-opname", opname.id, ["void", "cetak"], "cetak"],
    ["stok-terbuang", terbuang.id, ["void"], undefined],
  ] as [string, string, Aksi[], Aksi?][]) {
    await page.goto(ck + jalur + "/?id=" + id);
    await tungguDokumenPembelian(page);
    await cekBilah(page, info, jalur, aksi, utama);
    if (jalur === "purchase-order") {
      ukuranPO = await page.locator("[data-angka-bilah] output").evaluate((el) => getComputedStyle(el).fontSize);
    }
  }
  await page.goto(ck + "purchase-order/?id=" + drafPO.id);
  await tungguDokumenPembelian(page);
  await tombol(page, "Ubah").click();
  const catatan = page.getByLabel("Catatan", { exact: true });
  await catatan.fill("Belum disimpan");
  await page.locator("[data-tombol-bilah]").getByRole("button", { name: "Batal" }).click();
  await expect(catatan).toHaveValue("Catatan tersimpan");
  await expect(catatan).toBeDisabled();
  if (info.project.use.viewport!.width === 1280) {
    await penjualanContohUntukTes(page);
    await page.goto(ck + "penjualan-ke-outlet/");
    await tombol(page, "Aksi PJ-20261129-002").click();
    await menu(page, "Lihat detail").click();
    const total = page.locator("[data-angka-bilah] output");
    await expect(total).toBeVisible();
    await expect(total).toHaveCSS("font-size", ukuranPO!);
  }
});

test("P12h · Log selesai dan Rencana tersimpan", async ({ page }, info) => {
  const log = await fixtureStatusLog();
  await page.goto(ck + "log-produksi/?id=" + log.selesai);
  await cekBilah(page, info, "log-produksi", ["void", "cetak"], "cetak");
  const rencana = await fixtureRencana(info, 2, false);
  await page.goto(ck + "rencana-produksi/");
  await page.getByRole("textbox", { name: "Cari tanggal atau produk" }).fill(rencana.nama);
  const baris = page.getByRole("row").filter({ hasText: rencana.nama });
  await baris.getByRole("button", { name: /^Lihat rencana / }).click();
  await cekBilah(page, info, "rencana-produksi", ["void", "wa", "cetak", "batal", "simpan"], "simpan");
  await tombol(page, "Kirim ke WA").click();
  await expect(page.getByRole("dialog", { name: "Kirim Rencana ke WhatsApp" }).getByRole("status")).toContainText("A4");
});

test("P12h · Acuan Produksi dan Acuan Packing baca saja", async ({ page }, info) => {
  await acuanContohUntukTes(page);
  await page.goto(ck + "acuan-produksi/");
  await tombol(page, "Lihat [Contoh] Bumbu Kencur").click();
  const bilahProduksi = await cekBilah(page, info, "acuan-produksi", ["hapus", "cetak", "ubah"], "ubah");
  await expect(bilahProduksi.getByRole("button", { name: "Cetak", exact: true })).toBeVisible();
  await bilahProduksi.getByRole("button", { name: "Ubah", exact: true }).click();
  const batalProduksi = bilahProduksi.getByRole("button", { name: "Batal", exact: true });
  await expect(batalProduksi.locator("svg.lucide-x")).toHaveCount(1);
  await page.getByRole("textbox", { name: "Nama produk", exact: true }).fill("Nama uji Batal");
  await batalProduksi.click();
  const buang = page.getByRole("alertdialog", { name: "Buang perubahan?" });
  await expect(buang).toBeVisible();
  await buang.getByRole("button", { name: "Buang", exact: true }).click();
  await expect(bilahProduksi.getByRole("button", { name: "Ubah", exact: true })).toBeVisible();
  await page.goto(ck + "acuan-packing/");
  await tombol(page, "Lihat [Contoh] Botol 150 ml").click();
  const bilah = await cekBilah(page, info, "acuan-packing", ["hapus", "cetak", "ubah"], "ubah");
  await expect(page.locator("[data-kepala-detail]").getByRole("button", { name: "Cetak" })).toHaveCount(0);
  await bilah.getByRole("button", { name: "Cetak", exact: true }).click();
  await expect(page.getByRole("article")).toBeVisible();
  await page.getByRole("link", { name: "Kembali ke Acuan Packing", exact: true }).click();
  await tombol(page, "Ubah").click();
  await cekBilah(page, info, "acuan-packing-ubah", ["hapus", "batal", "simpan"], "simpan");
  await page.locator("[data-tombol-bilah]").getByRole("button", { name: "Batal" }).click();
  await expect(bilah.getByRole("button", { name: "Ubah", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Kembali ke Acuan Packing", exact: true }).click();
  await tombol(page, "Tambah Acuan Packing").click();
  await cekBilah(page, info, "acuan-packing-baru", ["batal", "simpan"], "simpan");
});

test("P12h · ikon dan bilah form data induk", async ({ page }, info) => {
  for (const [jalur, label] of [
    ["bahan-baku", "Buat bahan baku"], ["supplier", "Buat supplier"], ["data-pembeli", "Tambah pembeli"],
  ]) {
    await page.goto(ck + jalur + "/");
    const buat = tombol(page, label);
    await expect(buat.locator("svg.lucide-plus")).toHaveCount(1);
    if (jalur === "bahan-baku") await expect(tombol(page, "Import data awal").locator("svg.lucide-upload")).toHaveCount(1);
    await buat.click();
    await cekBilah(page, info, jalur, ["batal", "simpan"], "simpan");
  }
  await penjualanContohUntukTes(page);
  await page.goto(ck + "harga-produk/");
  await page.getByRole("textbox", { name: /^Harga Jual / }).first().fill("12345");
  await cekBilah(page, info, "harga-produk", ["batal", "simpan"], "simpan");
});
