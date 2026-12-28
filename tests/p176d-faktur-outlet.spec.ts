import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
const alamat = "/outlet/faktur-pembelian/";
const bahan = { id: "d176-bahan", nama: "Bahan Sintetis", sku: "D176-BHN", satuan: [{ id: "d176-unit", nama: "kg", sku: null, faktor: 1, harga_luar: 1000, harga_ck: 1500, alasan_harga: null }] };
const outlet = [{ id: "02", nama: "Outlet Uji", status: "Buka" }];
const dok = { id: "d176-faktur", outlet_id: "02", outlet_nama: "Outlet Uji", nomor: "FP-02-2612-001", tanggal: "2026-12-28", supplier_nama: "Supplier Sintetis", nomor_nota: null, status: "Draf", cek: null, total: 0, barang: ["Bahan Sintetis"], nomor_po: null, revisi: 1, alasan_tanpa_nota: null, foto: [], catatan: "", baris: [], riwayat: [], boleh_cek: false };
async function pasang(page: Page) {
  await page.addInitScript(() => localStorage.setItem("ssn-outlet-aktif", "02"));
  await page.route("**/rest/v1/rpc/outlet_daftar_faktur", r => r.fulfill({ json: { daftar: [dok], total: 1, status: { Draf: 1 }, perlu_cek: [] } }));
  await page.route("**/rest/v1/rpc/outlet_opsi_faktur", r => r.fulfill({ json: { outlet, supplier: [{ id: "d176-supplier", nama: "Supplier Sintetis", status: "aktif" }], bahan: [bahan], daftar_po: [] } }));
  await page.route("**/rest/v1/rpc/outlet_detail_faktur", r => r.fulfill({ json: dok }));
}
test.describe("Faktur Outlet", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
  test("daftar menampilkan status dan aksi", async ({ page }) => {
    await pasang(page); await page.goto(alamat);
    const tabel = page.getByRole("table", { name: "Faktur Pembelian", exact: true });
    await expect(tabel.getByText(dok.nomor, { exact: true })).toBeVisible();
    await expect(tabel.getByRole("columnheader", { name: "Status" })).toBeVisible();
    await expect(tabel.getByRole("button", { name: "Aksi " + dok.nomor })).toBeVisible();
  });
  test("form HP memakai kartu barang dan input angka", async ({ page }) => {
    await pasang(page); await page.goto(alamat);
    await page.getByRole("button", { name: "Buat Faktur", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Faktur Pembelian", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Bahan Sintetis", exact: true }).click();
    await expect(page.getByLabel("Jumlah Bahan Sintetis")).toBeVisible();
    await expect(page.getByText("Foto nota atau foto barang", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  });
});
