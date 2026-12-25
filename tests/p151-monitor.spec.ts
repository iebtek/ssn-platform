import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const ringkasan = "Setiap 1 minggu pada Senin.";
const jadwal = { setiap: 1, periode: "minggu", hari: ["Senin"], urutan: "pertama", tanggal: 1, bulanan: "hari", mulai: hariProduksi };

async function bukaUbah(page: Page, nama: string) {
  await page.goto("/central-kitchen/bahan-baku/");
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill(nama);
  await page.getByRole("button", { name: "Ubah " + nama, exact: true }).click();
  await expect(page.getByRole("heading", { name: "Persediaan", exact: true })).toBeVisible();
}

async function periksaKartu(page: Page, keadaan: string) {
  const kartu = page.locator("[data-slot=card]").filter({ has: page.getByRole("heading", { name: "Persediaan", exact: true }) });
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(lebar);
  if (keadaan === "nyala") {
    const judul = (await kartu.getByRole("heading", { name: "Persediaan", exact: true }).boundingBox())!;
    const sakelar = (await kartu.getByRole("switch", { name: "Monitor" }).boundingBox())!;
    const minimum = (await kartu.getByRole("textbox").boundingBox())!;
    const atur = (await kartu.getByRole("button", { name: "Atur frekuensi" }).boundingBox())!;
    expect(minimum.width).toBeLessThanOrEqual(161);
    if (lebar >= 1024) {
      expect(judul.x).toBeLessThan(sakelar.x);
      expect(sakelar.x).toBeLessThan(minimum.x);
      expect(minimum.x).toBeLessThan(atur.x);
      expect(Math.abs(minimum.y + minimum.height / 2 - (atur.y + atur.height / 2))).toBeLessThan(24);
    } else {
      expect(judul.y).toBeLessThan(sakelar.y);
      expect(sakelar.y).toBeLessThan(minimum.y);
      expect(minimum.y).toBeLessThan(atur.y);
    }
  }
  const dir = process.env.P151_BUKTI;
  if (!dir) return;
  await mkdir(dir, { recursive: true });
  await kartu.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await page.screenshot({ path: dir + "/monitor-" + keadaan + "-" + lebar + ".png", animations: "disabled" });
}

test("P151 · Monitor mati menyembunyikan isian dan nilai lama kembali", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  const kode = randomUUID().slice(0, 6);
  const uji = aksesProduksi((await sesiUji("qa-p151-" + kode, "owner", true)).access_token);
  const nama = "P151 " + kode;
  await uji.rpc("ck_simpan_bahan", {
    nama, sku: "P151-" + kode, monitor: true, min_stok: 12, frekuensi_opname: jadwal,
    satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
  });
  const sakelar = page.getByRole("switch", { name: "Monitor" });
  const minimum = page.getByLabel("Stok minimum (g)", { exact: true });
  const atur = page.getByRole("button", { name: "Atur frekuensi", exact: true });

  await bukaUbah(page, nama);
  await expect(minimum).toHaveValue("12");
  await expect(page.getByText(ringkasan, { exact: true })).toBeVisible();
  await periksaKartu(page, "nyala");

  await minimum.fill("");
  await sakelar.click();
  await expect(minimum).toHaveCount(0);
  await expect(atur).toBeHidden();
  await periksaKartu(page, "mati");
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Bahan baku tersimpan." })).toBeVisible();

  await bukaUbah(page, nama);
  await expect(sakelar).not.toBeChecked();
  await expect(minimum).toHaveCount(0);
  await expect(atur).toBeHidden();
  await sakelar.click();
  await expect(minimum).toHaveValue("12");
  await expect(page.getByText(ringkasan, { exact: true })).toBeVisible();
});

test("P151 · bahan Monitor mati tidak menampilkan minimum", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  const kode = randomUUID().slice(0, 6);
  const uji = aksesProduksi((await sesiUji("qa-p151-" + kode, "owner", true)).access_token);
  const nama = "P151 mati " + kode;
  const id = await uji.rpc("ck_simpan_bahan", {
    nama, sku: "P151-M-" + kode, monitor: false, min_stok: 12,
    satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
  });
  const lebar = page.viewportSize()!.width;
  const bukti = async (keadaan: string) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(lebar);
    if (process.env.P151_BUKTI) await page.screenshot({
      path: process.env.P151_BUKTI + "/" + keadaan + "-" + lebar + ".png", animations: "disabled" });
  };

  await page.goto("/central-kitchen/inventori-stok/?stok=" + id);
  await expect(page.getByText("Min —", { exact: true })).toBeVisible();
  await expect(page.getByRole("meter")).toHaveCount(0);
  await expect(page.getByText("Menipis", { exact: true })).toHaveCount(0);
  await bukti("detail-mati");

  await page.route("**/rest/v1/rpc/ck_beranda", async (route) => {
    const respons = await route.fetch();
    const data = await respons.json();
    data.stok = [{ id, nama, satuan: "g", jenis: "bahan", saldo: -1, minimum: null, status: "Minus" }];
    data.kurang = [];
    await route.fulfill({ response: respons, json: data });
  });
  await page.goto("/central-kitchen/");
  await expect(page.getByText("Bahan · Min —", { exact: true })).toBeVisible();
  await page.getByText("Bahan · Min —", { exact: true }).scrollIntoViewIfNeeded();
  await bukti("beranda-mati");
});
