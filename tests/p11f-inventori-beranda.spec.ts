import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { katalogStokUji } from "./p11f-fixture";

const ck = "/central-kitchen/";
const daftar = ck + "inventori-stok/";

async function gambar(page: Page, nama: string) {
  const { width } = page.viewportSize()!;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  if (process.env.P11F_GAMBAR && test.info().project.name.startsWith("chromium")) {
    await page.screenshot({
      path: `docs/modul/produksi-ck/qa-screenshot/p11f/${width}-${nama}.png`,
      animations: "disabled", scale: "css",
    });
  }
}

test("P11f · stok produk dan Beranda menampilkan transaksi asli", async ({ page }) => {
  const { nama, induk, varian, label, kode, hari, rpc, baca } = await katalogStokUji();
  const [produk] = varian;
  const pembeli = await rpc<string>("simpan_pembeli", { nama: "Pembeli " + kode, telepon: "uji" });
  await rpc("ubah_harga_jual", { jenis_item: "produk", item_id: produk.id, harga: 12500 });
  const { id } = await rpc<{ id: string }>("final_penjualan", {
    tanggal: hari, pembeli_id: pembeli,
    baris: [{ jenis_item: "produk", item_id: produk.id, qty: 2, harga: 12500, harga_diubah: false }],
  });
  const [{ nomor }] = await baca<{ nomor: string }[]>("ck_penjualan?select=nomor&id=eq." + id);
  await page.goto(daftar);
  await page.getByRole("textbox", { name: "Cari barang", exact: true }).fill(label[0]);
  const buka = (sebutan: string) => page.getByRole("button", { name: "Lihat stok " + sebutan, exact: true });
  await expect(buka(nama)).toBeVisible();
  await expect(buka(produk.nama)).toBeVisible();
  await expect(buka(varian[1].nama)).toHaveCount(0);
  await gambar(page, "inventori");
  await buka(nama).click();
  await expect(page).toHaveURL(daftar + "?stok=" + induk);
  await expect(page.getByRole("cell", { name: "Hasil Produksi", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Pakai Produksi", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Kembali ke Inventori Stok" }).click();
  await buka(produk.nama).click();
  await expect(page).toHaveURL(daftar + "?stok=" + produk.id);
  const terjual = page.getByRole("row").filter({ has: page.getByRole("cell", { name: "Terjual", exact: true }) });
  await expect(terjual).toContainText("−2");
  const nota = terjual.getByRole("link", { name: "Buka " + nomor, exact: true });
  await expect(nota).toHaveAttribute("href",
    ck + "penjualan-ke-outlet/?id=" + id + "&stok=" + produk.id);
  await expect(page.getByText("Harga modal rata-rata", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Riwayat Harga Beli" })).toHaveCount(0);
  await gambar(page, "detail-varian");
  await nota.click();
  await expect(page.locator("[data-kepala-detail]")).toContainText(nomor);
  await expect(page.getByRole("table", { name: "Barang Dijual" })).toContainText(produk.nama);

  await page.goto(ck);
  await expect(page.getByRole("region", { name: "Daftar Produksi hari ini" }).getByText(nama, { exact: true })).toBeAttached();
  await expect(page.locator("[data-grafik-penjualan]").getByText("Total penjualan", { exact: true })).toBeVisible();
  await expect(page.getByText("[Contoh]", { exact: true })).toHaveCount(0);
  await expect(page.getByText(/Penjualan Final dan Faktur Pembelian harian/)).toBeVisible();
  await expect(page.locator("[data-grafik-penjualan] .recharts-area-curve")).toHaveCount(2);
  const { width, height } = page.viewportSize()!;
  if (process.env.P11F_GAMBAR) {
    const bawah = await page.locator("[data-beranda-siap]").evaluate((el) => Math.ceil(el.getBoundingClientRect().bottom) + 32);
    await page.setViewportSize({ width, height: Math.max(height, bawah) });
  }
  await gambar(page, "beranda");
});

test.describe("P11f · akses di luar CK", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")) });

  test("Beranda dan Inventori ditolak", async ({ page }) => {
    for (const url of [ck, daftar]) {
      await page.goto(url);
      await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
    }
  });
});
