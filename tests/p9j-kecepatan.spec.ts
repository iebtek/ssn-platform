import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { sesiUji, storagePeran } from "./local-auth.mjs";

const ujiInventory = test.extend({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });
const ujiPurchasing = test.extend({ storageState: async ({}, pakai) => pakai(await storagePeran("purchasing")) });
const ck = "/central-kitchen/";
const po = "**/rest/v1/ck_purchase_order?*";

ujiInventory("P9j · Faktur menyiapkan pilihan PO saat form dibuka", async ({ page }) => {
  const baca: string[] = [];
  await page.route(po, async (route) => {
    baca.push(route.request().url());
    await route.continue();
  });
  await page.goto(ck + "faktur-pembelian/");
  const buat = page.getByRole("button", { name: "Buat dokumen", exact: true });
  await expect(buat).toBeEnabled();
  expect(baca).toHaveLength(0);
  const respons = page.waitForResponse((r) => new URL(r.url()).pathname === "/rest/v1/ck_purchase_order");
  await buat.click();
  expect((await respons).ok()).toBe(true);
  const sumber = page.getByRole("combobox", { name: "Sumber", exact: true });
  await expect(sumber.locator("[data-slot=select-value]")).toHaveText("Tanpa PO");
  await sumber.click();
  await page.getByRole("option", { name: "Dari PO", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Purchase Order", exact: true })).toBeEnabled();
  expect(baca).toHaveLength(1);
});

ujiPurchasing("P9j · pesan simpan PO tampil sebelum daftar selesai diperbarui", async ({ page, request }) => {
  const kode = randomUUID().slice(0, 8);
  const akun = await sesiUji("qa-p9j-" + kode, "purchasing", true);
  const api = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const respons = await request.post(api + "/rest/v1/rpc/ck_simpan_supplier", {
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + akun.access_token },
    data: { data: { nama: "[Contoh] P9j " + kode, telepon: "uji" } },
  });
  expect(respons.ok()).toBe(true);
  const tombol = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto(ck + "purchase-order/");
  await tombol("Buat dokumen").click();
  await page.getByRole("combobox", { name: "Supplier", exact: true }).click();
  await page.getByRole("option", { name: "[Contoh] P9j " + kode, exact: true }).click();
  let lanjut: () => void = () => {};
  const tahan = new Promise<void>((selesai) => { lanjut = selesai; });
  let dibaca = false;
  await page.route(po, async (route) => {
    dibaca = true;
    await tahan;
    await route.continue();
  });
  try {
    await tombol("Simpan Draf").click();
    await expect.poll(() => dibaca).toBe(true);
    await expect(page.getByRole("status").filter({ hasText: /PO-.* tersimpan\./ })).toBeVisible();
    await expect(tombol("Ubah")).toBeEnabled();
  } finally {
    lanjut();
  }
});

ujiInventory("P9j · daftar Stok Opname menunggu katalog hanya ketika form dibuka", async ({ page }) => {
  const pola = "**/rest/v1/ck_bahan?*";
  const panggilan: string[] = [];
  await page.route(pola, async (route) => {
    panggilan.push(route.request().url());
    await route.continue();
  });
  await page.goto(ck + "stok-opname/");
  const buat = page.getByRole("button", { name: "Buat dokumen", exact: true });
  await expect(buat).toBeEnabled();
  expect(panggilan).toHaveLength(0);
  const respons = page.waitForResponse((r) => new URL(r.url()).pathname === "/rest/v1/ck_bahan");
  await buat.click();
  expect((await respons).ok()).toBe(true);
  await expect(page.getByRole("button", { name: "Atur Barang", exact: true })).toBeVisible();
});
