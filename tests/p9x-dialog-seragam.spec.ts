import { klikAksiBilah } from "./bilah-aksi";
import { penjualanContohUntukTes } from "./p11e-contoh-fixture";
import { acuanContohUntukTes } from "./p11c-contoh-fixture";
import { fixtureRencana, fixtureStatusLog } from "./fixture-produksi-db";
import { randomUUID } from "node:crypto";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { cariDataInduk } from "./data-induk-fixture";
import { sesiUji, storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const ck = "/central-kitchen/";
const tanggal = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());

async function fixture() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:(54321|60101|60201|60301|60401|60501|60601|60701|60801)$/.test(url))
    throw new Error("P9x memakai Supabase lokal.");
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p9x-" + kode, "owner", true);
  async function rpc<T>(nama: string, data: object) {
    const respons = await fetch(url + "/rest/v1/rpc/ck_" + nama, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + sesi.access_token,
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ data }),
    });
    expect(respons.ok, "RPC " + nama + " HTTP " + respons.status).toBe(true);
    return await respons.json() as T;
  }
  const nama = "[Contoh] Air Galon " + kode;
  const item_id = await rpc<string>("simpan_bahan", {
    nama, sku: "P9X-" + kode,
    satuan: [{ satuan: "Galon", konversi_ke_dasar: 1, harga_beli: 100 }],
  });
  const opname = () => rpc<{ id: string; nomor: string }>("simpan_opname", {
    tanggal: tanggal(), baris: [{ item_id, jenis_item: "bahan", rincian_satuan: { Galon: 1 } }],
  });
  return { rpc, kode, nama, item_id, opname };
}

async function gambar(page: Page, info: TestInfo, nama: string) {
  if (!process.env.P9X_GAMBAR || !info.project.name.startsWith("chromium")) return;
  await page.screenshot({
    path: "docs/modul/produksi-ck/qa-screenshot/p9x/" + nama + "-" + page.viewportSize()!.width + ".png",
    animations: "disabled", scale: "css",
  });
}

const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function voidDaftar(page: Page, nomor: string) {
  await tombol(page, "Aksi " + nomor).click();
  await page.getByRole("menuitem", { name: "Void", exact: true }).click();
}

test("P9x · alasan Void tiga baris dan lebar dialog seragam", async ({ page }, info) => {
  await penjualanContohUntukTes(page);
  page.setDefaultTimeout(15_000);
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  const { rpc, item_id, opname, kode } = await fixture();
  const supplier_id = await rpc<string>("simpan_supplier", { nama: "[Contoh] Supplier " + kode, telepon: "uji" });
  const po = await rpc<{ id: string; nomor: string }>("simpan_po", {
    tanggal: tanggal(), supplier_id, draf: false,
    baris: [{ bahan_id: item_id, satuan: "Galon", qty: 1, harga_satuan: 100 }],
  });
  const op = await opname();
  const lebar: number[] = [];

  async function periksa(nama: string, berkas: string) {
    const dialog = page.getByRole("alertdialog", { name: "Void " + nama + "?", exact: true });
    const alasan = dialog.getByRole("textbox", { name: "Alasan Void", exact: true });
    const simpan = dialog.getByRole("button", { name: /^Void/ });
    await expect(alasan).toHaveAttribute("rows", "3");
    await expect(alasan).toHaveAttribute("required", "");
    await expect(alasan).toHaveCSS("field-sizing", "fixed");
    await expect(simpan).toBeDisabled();
    await alasan.fill("   ");
    await expect(simpan).toBeDisabled();
    await alasan.fill("Contoh alasan Void.");
    await expect(simpan).toBeEnabled();
    await dialog.evaluate(async (el) => { await Promise.all(el.getAnimations().map((a) => a.finished)); });
    lebar.push((await dialog.boundingBox())!.width);
    await gambar(page, info, berkas);
    await dialog.getByRole("button", { name: "Batal", exact: true }).click();
    await expect(dialog).toBeHidden();
  }

  await page.goto(ck + "purchase-order/");
  await page.getByRole("textbox", { name: "Cari dokumen" }).fill(po.nomor);
  await voidDaftar(page, po.nomor);
  await periksa("Purchase Order", "void-po");

  await page.goto(ck + "penjualan-ke-outlet/");
  await voidDaftar(page, "PJ-20261129-002");
  await periksa("Nota Penjualan", "void-penjualan");

  const log = await fixtureStatusLog();
  await page.goto(ck + "log-produksi/?id=" + log.selesai);
  await klikAksiBilah(page, "Void");
  await periksa("Log Produksi", "void-log");

  await page.goto(ck + "stok-opname/");
  await page.getByLabel("Cari nomor atau barang", { exact: true }).fill(op.nomor);
  // Opname final punya tombol Void langsung jika daftar tidak memerlukan menu Aksi.
  const aksiOpname = tombol(page, "Aksi " + op.nomor).or(tombol(page, "Void " + op.nomor));
  const lewatMenu = (await aksiOpname.getAttribute("aria-haspopup")) === "menu";
  await aksiOpname.click();
  if (lewatMenu) await page.getByRole("menuitem", { name: "Void", exact: true }).click();
  await periksa("Stok Opname", "void-opname");

  expect(Math.max(...lebar) - Math.min(...lebar), lebar.join(", ") + " px").toBeLessThanOrEqual(1);
});

test("P9x · Hapus tertolak karena stok dan membuka detail bahan yang tepat", async ({ page }, info) => {
  page.setDefaultTimeout(15_000);
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  const { kode, nama, item_id, opname } = await fixture();
  await opname();
  await page.goto(ck + "bahan-baku/");
  const bahan = await cariDataInduk(page, "Bahan Baku", nama);
  await bahan.getByRole("button", { name: "Hapus " + nama, exact: true }).click();
  const dialog = page.getByRole("alertdialog", { name: "Hapus bahan baku?" });
  const hapus = dialog.getByRole("button", { name: "Ya, hapus" });
  await hapus.click();
  const ditolak = page.getByRole("alertdialog", { name: "Bahan baku tidak bisa dihapus" });
  await expect(ditolak.locator("dd").first()).toHaveText(nama);
  await expect(ditolak).toContainText("Masih dipakai");
  await expect(ditolak).toContainText(/Stok 1 Galon/i);
  await expect(ditolak.getByRole("button", { name: "Ya, hapus", exact: true })).toHaveCount(0);
  await expect(ditolak.locator('[data-slot="alert-dialog-cancel"]')).toHaveText("Tutup");
  await expect(ditolak.getByRole("button")).toHaveCount(2);
  const stok = ditolak.getByRole("link", { name: "Lihat Detail Stok" });
  await expect(stok).toHaveAttribute("href", ck + "inventori-stok/?stok=" + item_id);
  await gambar(page, info, "hapus-ditolak");
  await stok.click();
  await expect(page).toHaveURL(ck + "inventori-stok/?stok=" + item_id);
  const kepala = page.locator("[data-kepala-detail]");
  await expect(kepala.getByRole("heading", { name: "Detail Stok", level: 1 })).toBeVisible();
  await expect(kepala.getByText(nama + " · P9X-" + kode, { exact: true })).toBeVisible();
});

test("P9x · Hapus supplier tertolak dengan tautan PO dan Faktur draf", async ({ page }) => {
  const { kode, item_id, rpc } = await fixture();
  const nama = "[Contoh] Supplier " + kode;
  const supplier_id = await rpc<string>("simpan_supplier", { nama, telepon: "uji" });
  const data = { tanggal: tanggal(), supplier_id, draf: true,
    baris: [{ bahan_id: item_id, satuan: "Galon", qty: 1, harga_satuan: 100 }] };
  const [po, faktur] = await Promise.all([
    rpc<{ id: string; nomor: string }>("simpan_po", data),
    rpc<{ id: string; nomor: string }>("simpan_faktur", data),
  ]);
  await page.goto(ck + "supplier/");
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill(nama);
  await tombol(page, "Hapus " + nama).click();
  const dialog = page.getByRole("alertdialog");
  await dialog.getByRole("button", { name: "Ya, hapus" }).click();
  const ditolak = page.getByRole("alertdialog", { name: "Supplier tidak bisa dihapus" });
  const poDraf = ditolak.locator("div").filter({ hasText: "PO Draf " + po.nomor }).last();
  const fakturDraf = ditolak.locator("div").filter({ hasText: "Faktur Draf " + faktur.nomor }).last();
  await expect(poDraf.getByRole("link", { name: "Buka PO" })).toHaveAttribute("href", ck + "purchase-order/?id=" + po.id);
  await expect(fakturDraf.getByRole("link", { name: "Buka Faktur" })).toHaveAttribute("href", ck + "faktur-pembelian/?id=" + faktur.id);
  await expect(ditolak.locator('[data-slot="alert-dialog-cancel"]')).toHaveText("Tutup");
  await expect(ditolak.getByRole("button")).toHaveCount(2);
});

test("P9x · Void Rencana meminta alasan dan hanya membatalkan baris yang belum dimasak", async ({ page }, info) => {
  const uji = await fixtureRencana(info, 3);
  await page.goto(ck + "rencana-produksi/");
  await page.getByRole("textbox", { name: "Cari tanggal atau produk" }).fill(uji.namaSub);
  const baris = page.getByRole("table", { name: "Rencana Produksi", exact: true }).getByRole("row")
    .filter({ hasText: uji.kode }).filter({ has: page.getByText("Berjalan", { exact: true }) });
  await expect(baris).toContainText("1/3");
  await baris.getByRole("button", { name: /Lihat rencana/ }).click();
  await klikAksiBilah(page, "Void");
  const dialog = page.getByRole("alertdialog", { name: "Void Rencana?" });
  const simpan = dialog.getByRole("button", { name: "Void Rencana" });
  await expect(simpan).toBeDisabled();
  await dialog.getByLabel("Alasan Void").fill("Bahan produksi belum siap.");
  await gambar(page, info, "void-rencana-sebagian");
  await simpan.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("status").filter({ hasText: "2 produk dibatalkan. 1 produk sudah dimasak tetap berjalan." })).toBeVisible();
  await page.getByRole("link", { name: "Kembali ke Rencana Produksi" }).click();
  await expect(page.getByRole("row").filter({ hasText: "1/1" })).toHaveCount(1);
});

test("P9x · Acuan Produksi yang sudah dipakai bisa dinonaktifkan sekali", async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  await acuanContohUntukTes(page);
  await page.goto(ck + "acuan-produksi/");
  await tombol(page, "Lihat [Contoh] Adonan Wonton").click();
  await klikAksiBilah(page, "Hapus");
  const dialog = page.getByRole("alertdialog", { name: "Hapus produk?", exact: true });
  await dialog.getByRole("button", { name: "Hapus produk", exact: true }).click();
  const ditolak = page.getByRole("alertdialog", { name: "Produk tidak bisa dihapus" });
  await expect(ditolak).toContainText("Produk sudah pernah dipakai");
  await expect(ditolak.getByRole("button", { name: "Hapus produk", exact: true })).toHaveCount(0);
  await expect(ditolak.locator('[data-slot="alert-dialog-cancel"]')).toBeFocused();
  await gambar(page, info, "hapus-acuan-tertolak");
  await ditolak.getByRole("button", { name: "Nonaktifkan", exact: true }).click();
  await expect(ditolak).toBeHidden();
  await expect(page.getByText("Produk berhasil dinonaktifkan.", { exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "Riwayat versi" })).toContainText("Versi 1");
  await klikAksiBilah(page, "Hapus");
  await dialog.getByRole("button", { name: "Hapus produk", exact: true }).click();
  await expect(ditolak).toContainText("Produk sudah nonaktif.");
  await expect(ditolak.locator('[data-slot="alert-dialog-cancel"]')).toHaveText("Tutup");
  await expect(ditolak.getByRole("button")).toHaveCount(2);
});
