import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("P14x · Aksi detail PO dan Faktur siap tanpa katalog kategori", async ({ page }) => {
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p14x-" + kode, "owner", true);
  const { rpc } = aksesProduksi(sesi.access_token);
  const [bahan, supplier_id] = await Promise.all([
    rpc<string>("ck_simpan_bahan", {
      nama: "Bahan " + kode, sku: "P14X-" + kode, satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
    }),
    rpc<string>("ck_simpan_supplier", { nama: "Supplier " + kode, telepon: "uji" }),
  ]);
  const data = {
    tanggal: hariProduksi, supplier_id,
    baris: [{ bahan_id: bahan, satuan: "g", qty: 10, harga_satuan: 100 }],
  };
  const [po, faktur] = await Promise.all([
    rpc<{ id: string }>("ck_simpan_po", data), rpc<{ id: string }>("ck_simpan_faktur", data),
  ]);

  // Kategori hanya dipakai pemilih barang. Buat endpoint ini gagal sambil membiarkan data detail berhasil.
  await page.route("**/rest/v1/ck_kategori?**", (route) => route.fulfill({
    status: 503, json: { message: "Kategori sengaja tidak tersedia" },
  }));
  for (const [jalur, id, aksi] of [
    ["purchase-order", po.id, "Buat Faktur Pembelian"],
    ["faktur-pembelian", faktur.id, "Cetak"],
  ]) {
    await page.goto("/central-kitchen/" + jalur + "/?id=" + id);
    await expect(page.locator("[data-tombol-bilah]").getByRole("button", { name: aksi, exact: true })).toBeEnabled();
    await expect(page.getByTestId("baris-barang").getByText("Bahan " + kode, { exact: true })).toBeVisible();
  }
});
