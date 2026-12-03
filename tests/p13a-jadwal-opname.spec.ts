import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { DataOpnameHariIni } from "@ssn/domain";
import { fixtureProduksi, hariProduksi } from "./fixture-produksi-db";
import { storagePeran } from "./local-auth.mjs";

const produksi = "/central-kitchen/acuan-produksi/";
const judulJadwal = "Jadwal opname (Belum dikemas)";
const ringkasan = "Setiap 1 minggu pada Senin, Kamis.";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

async function bukaProduk(page: Page, nama: string) {
  await page.goto(produksi);
  const tabel = page.getByRole("table", { name: "Acuan Produksi", exact: true });
  await tabel.and(page.locator("table:not([aria-busy='true'])")).waitFor();
  const cari = page.getByRole("searchbox", { name: "Cari produk atau bahan" });
  await cari.pressSequentially(nama);
  const baris = tabel.getByRole("row").filter({ has: page.getByRole("cell", { name: nama, exact: true }) });
  await baris.getByRole("button", { name: "Lihat " + nama, exact: true }).click();
  await expect(page.getByRole("heading", { name: "Informasi produk", exact: true })).toBeVisible();
}

async function tangkap(page: Page, bagian: Locator, nama: string) {
  const dir = process.env.P13A_BUKTI;
  if (!dir) return;
  await mkdir(dir, { recursive: true });
  await bagian.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await bagian.screenshot({ path: dir + "/" + nama + "-" + page.viewportSize()?.width + ".png", animations: "disabled" });
}

test("P13a · Jadwal opname tersimpan dari Acuan Aktif tanpa mengganti versi resep", async ({ page, browser }, info) => {
  const uji = await fixtureProduksi(100, "Dimsum Ayam");
  type ProdukUji = { frekuensi_opname: { mulai: string; hari: string[] } | null; versi: object[] };
  const baca = async () => (await uji.rpc<ProdukUji[]>("ck_acuan_produksi", { produk_id: uji.produkId }))[0];
  const awal = await baca();
  expect(awal.frekuensi_opname).toBeNull();

  await bukaProduk(page, uji.nama);
  const bagian = page.locator("[data-jadwal-opname]");
  await expect(bagian).toContainText(judulJadwal);
  await expect(bagian).toContainText("Belum dijadwalkan");
  await expect(page.getByRole("button", { name: "Ubah", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Atur jadwal", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Jadwal opname · " + uji.nama });
  await expect(dialog.getByRole("checkbox", { name: "Senin", exact: true })).toBeChecked();
  await dialog.getByText("Kamis", { exact: true }).click();
  await expect(dialog.getByText(ringkasan, { exact: true })).toBeVisible();
  if (info.project.name.startsWith("chromium")) await tangkap(page, dialog, "dialog");
  await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("Jadwal opname tersimpan", { exact: true })).toBeVisible();
  await expect(bagian).toContainText(ringkasan);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  if (info.project.name.startsWith("chromium")) await tangkap(page, bagian, "informasi");
  const simpan = await baca();
  expect(simpan.versi).toEqual(awal.versi);
  expect(simpan.frekuensi_opname).toMatchObject({ hari: ["Senin", "Kamis"], mulai: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });

  const inventory = await browser.newContext({ storageState: await storagePeran("inventory"), viewport: page.viewportSize() });
  try {
    const bacaSaja = await inventory.newPage();
    await bukaProduk(bacaSaja, uji.nama);
    await expect(bacaSaja.locator("[data-jadwal-opname]")).toContainText(ringkasan);
    await expect(bacaSaja.getByRole("button", { name: "Atur jadwal", exact: true })).toHaveCount(0);
    await bukaProduk(bacaSaja, uji.namaSub);
    await expect(bacaSaja.locator("[data-jadwal-opname]")).toHaveCount(0);
  } finally {
    await inventory.close();
  }

  await page.getByRole("button", { name: "Atur jadwal", exact: true }).click();
  await dialog.getByRole("button", { name: "Hapus jadwal", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(bagian).toContainText("Belum dijadwalkan");
  expect((await baca()).frekuensi_opname).toBeNull();
});

test("P13a · Beranda menghitung produk Belum dikemas dan bahan menurut jadwal yang sama", async ({ page }, info) => {
  const uji = await fixtureProduksi(100, "Bakso");
  const jadwal = { setiap: 1, periode: "hari", hari: [], urutan: "pertama", tanggal: 1, bulanan: "hari", mulai: hariProduksi };
  const namaBahan = "Garam " + uji.kode;
  const bahan = await uji.rpc<string>("ck_simpan_bahan", {
    nama: namaBahan, sku: "P13A-" + uji.kode, frekuensi_opname: jadwal,
    satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
  });
  await page.route("**/rest/v1/rpc/ck_ubah_jadwal_opname_produk", async (route) => {
    expect(route.request().postDataJSON()).toMatchObject({ p_produk_id: uji.produkId, p_jadwal: { periode: "hari", setiap: 1, mulai: hariProduksi } });
    await route.continue();
  });
  await bukaProduk(page, uji.nama);
  await page.getByRole("button", { name: "Atur jadwal", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: /Jadwal opname/ });
  await dialog.getByRole("combobox", { name: "Periode" }).click();
  await page.getByRole("option", { name: "hari", exact: true }).click();
  await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(dialog).toBeHidden();
  await uji.rpc("ck_simpan_opname", {
    tanggal: hariProduksi, baris: [{ jenis_item: "produk", item_id: uji.produkId, rincian_satuan: { g: 0 } }],
  });

  await page.route("**/rest/v1/rpc/ck_beranda", async (route) => {
    const response = await route.fetch();
    const data = await response.json() as { opname: DataOpnameHariIni };
    expect(response.ok()).toBe(true);
    // Seluruh tes CK berbagi database. Biarkan jadwal asli dari RPC, isolasikan dua barang uji ini.
    const baris = data.opname.baris.filter(({ item_id }) => [bahan, uji.produkId].includes(item_id));
    expect(baris).toHaveLength(2);
    expect(baris.find(({ item_id }) => item_id === uji.produkId)).toMatchObject({ terakhir: hariProduksi });
    await route.fulfill({ response, json: { ...data, opname: { ...data.opname, baris } } });
  });
  await page.goto("/central-kitchen/");
  const kartu = page.locator("[data-kartu-angka]").filter({ has: page.getByText("Opname hari ini", { exact: true }) });
  await expect(kartu).toContainText("Target 2");
  await expect(kartu).toContainText("1/2");
  await expect(kartu).toContainText("1 belum diopname");
  const daftar = page.getByRole("region", { name: "Daftar Opname hari ini" });
  const produk = daftar.getByRole("listitem").filter({ hasText: uji.nama + " · Belum dikemas" });
  await expect(produk).toContainText("Sudah");
  await expect(daftar.getByRole("listitem").filter({ hasText: namaBahan })).toContainText("Belum");
  await expect(page.getByRole("link", { name: "Mulai Stok Opname →" })).toHaveAttribute("href", "/central-kitchen/stok-opname/");
  if (info.project.name.startsWith("chromium")) await tangkap(page, kartu, "beranda");
});
