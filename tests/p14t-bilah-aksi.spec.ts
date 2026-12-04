import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran } from "./local-auth.mjs";
import { klikAksiBilah, lainnyaBilah, tombolBilah, ukurPasanganBilah } from "./bilah-aksi";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const ck = "/central-kitchen/";
const aksi = (page: Page, nama: string) => page.getByRole("button", { name: nama, exact: true });
const ringkasan = (page: Page) => page.getByRole("region", { name: "Ringkasan", exact: true });

async function bukti(lokasi: Locator, nama: string, browser: string) {
  await expect(lokasi).toBeVisible();
  const lebar = lokasi.page().viewportSize()?.width;
  if (lebar === 360) await ukurPasanganBilah(lokasi.locator("[data-tombol-bilah]"));
  if (process.env.P14T_GAMBAR && browser === "chromium" && lebar === 360) {
    await lokasi.screenshot({ path: resolve(process.env.P14T_GAMBAR, nama + "-360.png"), animations: "disabled", scale: "css" });
  }
}

test("P14t · pola sticky bottom hanya berasal dari BilahAksi", () => {
  const akar = "apps/web/app";
  for (const file of readdirSync(akar, { recursive: true }).filter((file) => /\.(tsx?|css)$/.test(file))) {
    if (file === "central-kitchen/_bersama/bilah-aksi.tsx") continue;
    const sumber = readFileSync(resolve(akar, file), "utf8");
    expect(sumber, file).not.toMatch(/\bsticky\b[^`"'\n]*\bbottom-0\b|\bbottom-0\b[^`"'\n]*\bsticky\b/);
    expect(sumber, file).not.toMatch(/\bTombolBilah\b|\bringkasanKelas\b/);
  }
});

test("P14t · bilah PO dan Faktur dari buat hingga ubah", async ({ page, browserName }) => {
  const kode = randomUUID().slice(0, 8);
  const { access_token: token } = await sesiUji("qa-p14t-owner-" + kode, "owner", true);
  const { rpc } = aksesProduksi(token);
  const [supplier_id, bahan_id] = await Promise.all([
    rpc<string>("ck_simpan_supplier", { nama: "Supplier " + kode, telepon: "uji" }),
    rpc<string>("ck_simpan_bahan", { nama: "Bahan " + kode, sku: "P14T-" + kode, satuan: [{ satuan: "g", konversi_ke_dasar: 1 }] }),
  ]);
  const data = { supplier_id, tanggal: hariProduksi, draf: true, baris: [{ bahan_id, satuan: "g", qty: 10, harga_satuan: 100 }] };
  for (const [jalur, fungsi] of [["purchase-order", "ck_simpan_po"], ["faktur-pembelian", "ck_simpan_faktur"]] as const) {
    const dok = await rpc<{ id: string }>(fungsi, data);
    await page.goto(ck + jalur + "/");
    await aksi(page, "Buat dokumen").click();
    await bukti(ringkasan(page), jalur + "-baru", browserName);
    await page.goto(ck + jalur + "/?id=" + dok.id);
    await expect(aksi(page, "Ubah")).toBeVisible();
    await bukti(ringkasan(page), jalur + "-draf", browserName);
    await aksi(page, "Ubah").click();
    await expect(aksi(page, "Batal")).toBeVisible();
    await bukti(ringkasan(page), jalur + "-ubah", browserName);
  }

  const po = await rpc<{ id: string }>("ck_simpan_po", { ...data, draf: false });
  await page.goto(ck + "purchase-order/?id=" + po.id);
  await expect(aksi(page, "Buat Faktur Pembelian")).toBeVisible();
  if (page.viewportSize()?.width === 360) {
    await expect(tombolBilah(page).getByRole("button", { name: "Void", exact: true })).toHaveCount(0);
    await expect(lainnyaBilah(page)).toBeVisible();
    await lainnyaBilah(page).click();
    const voidMenu = page.getByRole("menuitem", { name: "Void", exact: true });
    await expect(voidMenu).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(voidMenu).toHaveCount(0);
    await expect(lainnyaBilah(page)).toHaveCount(0);
    await expect(tombolBilah(page).getByRole("button", { name: "Void", exact: true })).toBeVisible();
    await page.setViewportSize({ width: 360, height: 900 });
    await expect(lainnyaBilah(page)).toHaveAttribute("aria-expanded", "false");
  } else {
    await expect(aksi(page, "Void")).toBeVisible();
    await expect(lainnyaBilah(page)).toHaveCount(0);
  }
  await klikAksiBilah(page, "Void");
  const dialog = page.getByRole("alertdialog");
  await expect(dialog.getByLabel("Alasan Void")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Void dokumen", exact: true })).toBeDisabled();
  await dialog.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(dialog).toBeHidden();
});

test("P14t · dua peraga dengan bilah, Inventori Stok berupa detail baca saja", async ({ page, browserName }) => {
  await page.goto("/gaya/b/faktur/");
  await bukti(ringkasan(page), "gaya-faktur", browserName);
  await aksi(page, "Simpan draf").click();
  await expect(ringkasan(page).getByRole("status").filter({ hasText: "Draf disimpan di pratinjau." })).toBeVisible();
  await aksi(page, "Simpan final").click();
  const simpankan = page.getByRole("alertdialog", { name: "Simpan faktur final?" });
  await simpankan.getByRole("button", { name: "Ya, simpan final", exact: true }).click();
  await expect(ringkasan(page).getByRole("status").filter({ hasText: "Faktur final disimpan di pratinjau." })).toBeVisible();
  await expect(ringkasan(page)).toBeFocused();
  await page.goto(ck + "contoh-komponen/");
  await aksi(page, "Buat dokumen").click();
  await bukti(ringkasan(page), "contoh-komponen", browserName);
  const kode = randomUUID().slice(0, 8);
  const { access_token: token } = await sesiUji("qa-p14t-stok-" + kode, "owner", true);
  const { rpc } = aksesProduksi(token);
  const id = await rpc<string>("ck_simpan_bahan", { nama: "Stok " + kode, sku: "P14T-" + kode, satuan: [{ satuan: "g", konversi_ke_dasar: 1 }] });
  await page.goto(ck + "inventori-stok/?stok=" + id);
  await expect(page.getByRole("heading", { name: "Informasi stok" })).toBeVisible();
  await expect(ringkasan(page)).toHaveCount(0);
});
