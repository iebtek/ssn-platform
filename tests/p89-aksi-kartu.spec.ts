import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("judul Aksi di kartu CK dan Data Karyawan terlihat", async ({ page }) => {
  await page.route("**/rest/v1/rpc/ck_po_belum_difaktur", (r) => r.fulfill({ json: {
    tanggal: "2026-12-14", lebih_lama: 0, baris: [{
      id: "P89-PO", nomor: "PO-UJI-89", tanggal: "2026-12-14", supplier: "Supplier Contoh",
      status: "Menunggu", umur: 0, barang_total: 3, barang_diterima: 0, draf_faktur_id: null,
    }],
  } }));
  await page.goto("/central-kitchen/faktur-pembelian/");
  await page.getByRole("button", { name: "Buka atau tutup PO belum difakturkan", exact: true }).click();
  const kartuCK = page.getByRole("table", { name: "PO belum difakturkan", exact: true });
  await expect(kartuCK.getByRole("columnheader", { name: "Aksi" })).toBeVisible();
  await expect(kartuCK.locator("thead .sr-only")).toHaveCount(0);
  await expect(kartuCK.getByRole("row").filter({ hasText: "PO-UJI-89" })).toBeVisible();

  await page.route("**/rest/v1/rpc/hrd_ringkasan_onboarding", (r) => r.fulfill({ json: { kelompok_tanpa_sop: [], berjalan: [{
    id: "P89-K", nama: "Karyawan Contoh", outlet_id: "01", outlet: "Outlet Uji", kelompok: "outlet",
    mulai: "2026-12-14T01:00:00Z", jumlah: 3, yang_ditunggu: "menunggu_hrd",
  }] } }));
  await page.route("**/rest/v1/rpc/hrd_perlu_pengganti", (r) => r.fulfill({ json: [] }));
  await page.route("**/rest/v1/rpc/hrd_daftar_karyawan", (r) => r.fulfill({ json: { karyawan: [], pengajuan: [], pengelola: [] } }));
  await page.goto("/head-office/data-karyawan/");
  await page.getByRole("tab", { name: /Onboarding/ }).click();
  await page.getByRole("button", { name: "Buka atau tutup Onboarding berjalan", exact: true }).click();
  const karyawan = page.getByRole("table", { name: "Onboarding berjalan", exact: true });
  await expect(karyawan.getByRole("columnheader", { name: "Aksi" })).toBeVisible();
  await expect(karyawan.locator("thead .sr-only")).toHaveCount(0);
  await expect(karyawan.getByRole("button", { name: "Buka Karyawan Contoh" })).toBeVisible();
});
