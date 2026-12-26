import { dataFotoNotaUji } from "./p14b-nota-fixture";
import { randomUUID } from "node:crypto";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { katalogStokUji } from "./p11f-fixture";
import { sesiUji, storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const ck = "/central-kitchen/";
const infoStok = (page: Page) => page.getByRole("region", { name: "Informasi stok" });

async function dataUji() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:(54321|60101|60201|60301|60401|60501|60601|60701|60801)$/.test(url)) {
    throw Error("P10c memakai database lokal.");
  }
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p10c-" + kode, "owner", true);
  async function simpan<T>(fungsi: string, data: object): Promise<T> {
    const respons = await fetch(url + "/rest/v1/rpc/ck_simpan_" + fungsi, {
      method: "POST",
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + sesi.access_token,
        "Content-Type": "application/json" },
      body: JSON.stringify({ data: fungsi === "faktur" ? { ...data, ...await dataFotoNotaUji(sesi.access_token) } : data }),
    });
    expect(respons.ok, fungsi + " · " + respons.status).toBe(true);
    return respons.json();
  }
  const nama = "[Contoh] Air " + kode;
  const sku = kode;
  const kategori = "[Contoh] Produksi CK";
  const id = await simpan<string>("bahan", {
    nama, sku, kategori_baru: kategori, monitor: true, min_stok: 10000,
    satuan: [
      { satuan: "ml", konversi_ke_dasar: 1 },
      { satuan: "Liter", konversi_ke_dasar: 1000 },
      { satuan: "Galon", konversi_ke_dasar: 19000 },
    ],
  });
  const namaLain = "[Contoh] Air biasa " + kode;
  const idLain = await simpan<string>("bahan", {
    nama: namaLain, sku: "B" + sku, monitor: true, satuan: [{ satuan: "ml", konversi_ke_dasar: 1 }],
  });
  return { id, idLain, kode, nama, namaLain, sku, kategori, simpan };
}

async function bukti(page: Page, info: TestInfo, nama: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  if (process.env.P10C_GAMBAR && info.project.name.startsWith("chromium")) {
    await page.screenshot({ path: `docs/modul/produksi-ck/qa-screenshot/p10c/${page.viewportSize()!.width}-${nama}.png`, animations: "disabled" });
  }
}

test("P10c · kartu Detail Stok ringkas dan angka pergerakan rata kanan", async ({ page }, info) => {
  const { id, sku, nama, kode, kategori, simpan } = await dataUji();
  const supplier = await simpan<string>("supplier", { nama: "[Contoh] Pemasok " + kode, telepon: "uji" });
  await simpan("faktur", { tanggal: "2026-11-26", supplier_id: supplier,
    baris: [{ bahan_id: id, satuan: "ml", qty: 14, harga_satuan: 3.02 }] });
  await simpan("opname", { tanggal: "2026-11-27", baris: [{ item_id: id, rincian_satuan: { ml: 11 } }] });

  await page.goto(ck + "inventori-stok/?stok=" + id);
  const kartu = infoStok(page);
  await expect(kartu.getByText("11 ml", { exact: true })).toBeVisible();
  await expect(kartu.getByText("Min 10.000 ml · kurang 9.989 ml", { exact: true })).toBeVisible();
  await expect(kartu.getByRole("meter", { name: "Stok terhadap minimum" })).toBeVisible();
  await expect(page.getByText(nama + " · " + sku, { exact: true })).toBeVisible();
  await expect(kartu).not.toContainText(nama);
  for (const [label, nilai] of [["SKU", sku], ["Jenis", "Bahan"], ["Kategori", kategori], ["Satuan dasar", "ml"]]) {
    const kelompok = kartu.locator("dt").filter({ hasText: new RegExp("^" + label + "$") }).locator("..");
    await expect(kelompok.locator("dd")).toHaveText(nilai);
    await expect(kelompok.locator("dd")).toHaveCSS("font-weight", "600");
  }
  await expect(kartu.getByText("Konversi satuan", { exact: true })).toBeVisible();
  await expect(kartu.getByText("1 Liter = 1.000 ml", { exact: true })).toBeVisible();
  await expect(kartu.getByText("1 Galon = 19.000 ml", { exact: true })).toBeVisible();
  expect(await kartu.locator("dl").last().evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length))
    .toBe(page.viewportSize()!.width >= 768 ? 3 : 2);
  await expect(kartu.getByText(/Rp[\d,.]+ \/ ml/)).toHaveCSS("font-weight", "600");

  const tabel = page.getByRole("table", { name: /Stok Setelah/ });
  for (const judul of ["Perubahan", "Stok Setelah"]) {
    await expect(tabel.getByRole("columnheader", { name: judul, exact: true })).toHaveCSS("text-align", "right");
  }
  await expect(tabel.getByRole("cell", { name: "−3", exact: true })).toHaveCSS("text-align", "right");
  await expect(tabel.getByRole("cell", { name: "11", exact: true })).toHaveCSS("text-align", "right");
  await bukti(page, info, "detail-stok");
});

test("P10c · minimum kosong dan stok aman tidak menampilkan kekurangan", async ({ page }) => {
  const { id, idLain, simpan } = await dataUji();
  // Produk uji tanpa minimum memakai data yang sama dengan alur P9u.
  const { induk } = await katalogStokUji();
  await page.goto(ck + "inventori-stok/?stok=" + induk);
  await expect(infoStok(page).getByText("Min —", { exact: true })).toBeVisible();
  await expect(infoStok(page).getByRole("meter")).toHaveCount(0);

  await page.goto(ck + "inventori-stok/?stok=" + idLain);
  await expect(infoStok(page).getByText("Min 0 ml", { exact: true })).toBeVisible();
  await expect(infoStok(page).getByRole("meter")).toHaveCount(0);

  await simpan("opname", { tanggal: "2026-11-27", baris: [{ item_id: id, rincian_satuan: { ml: 10000 } }] });
  await page.route("**/rest/v1/rpc/boleh_lihat_harga", (route) => route.fulfill({ json: false }));
  await page.goto(ck + "inventori-stok/?stok=" + id);
  const kartu = infoStok(page);
  await expect(kartu.getByText("Min 10.000 ml", { exact: true })).toBeVisible();
  await expect(kartu.getByText(/kurang/)).toHaveCount(0);
  await expect(kartu.getByRole("meter")).toHaveAttribute("aria-valuenow", "100");
  await expect(page.getByRole("heading", { name: "Pergerakan Stok" })).toBeVisible();
  await expect(kartu.getByText("Harga modal rata-rata", { exact: true })).toHaveCount(0);
});

test("P10c · kolom Dijual ke Outlet bisa ditampilkan dan disembunyikan", async ({ page }, info) => {
  const { id, nama, namaLain, kode } = await dataUji();
  // Tanda hanya berlaku di browser ini agar katalog Harga Produk milik tes paralel tidak berubah.
  await page.route((url) => url.pathname === "/rest/v1/ck_bahan" &&
    url.searchParams.get("select")?.split(",").includes("bisa_dijual") === true,
  async (route) => {
    const respons = await route.fetch();
    if (!respons.ok()) return route.fulfill({ response: respons });
    const bahan: { id: string; bisa_dijual: boolean }[] = await respons.json();
    await route.fulfill({ response: respons, json: bahan.map((baris) =>
      baris.id === id ? { ...baris, bisa_dijual: true } : baris) });
  });
  await page.goto(ck + "bahan-baku/");
  const tabel = page.getByRole("table", { name: "Bahan Baku", exact: true });
  const judul = tabel.getByRole("columnheader", { name: "Dijual ke Outlet", exact: true });
  await expect(tabel).not.toHaveAttribute("aria-busy", "true");
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill(kode);
  const barisBahan = (namaBahan: string) => tabel.getByRole("row").filter({
    has: page.getByRole("cell").filter({ has: page.getByText(namaBahan, { exact: true }) }),
  });
  const tersedia = barisBahan(nama);
  const biasa = barisBahan(namaLain);
  await expect(tersedia).toBeVisible();
  await expect(judul).toHaveCount(0);

  const kolom = page.getByRole("button", { name: "Kolom", exact: true });
  const opsi = page.getByRole("option", { name: "Dijual ke Outlet", exact: true });
  await kolom.click();
  await opsi.click();
  await page.keyboard.press("Escape");
  await expect(judul).toBeVisible();
  await expect(tersedia.getByRole("cell", { name: "Ya", exact: true })).toBeVisible();
  await expect(biasa.getByRole("cell").nth(-3)).toHaveText("—");
  await judul.scrollIntoViewIfNeeded();
  await tabel.locator("..").evaluate((wadah) => { wadah.scrollLeft = wadah.scrollWidth; });
  await kolom.blur();
  await bukti(page, info, "bahan-baku");
  await kolom.click();
  await opsi.click();
  await page.keyboard.press("Escape");
  await expect(judul).toHaveCount(0);
});
