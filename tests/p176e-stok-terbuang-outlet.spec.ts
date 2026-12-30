import { expect, test, type Page, type Route } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const alamat = "/outlet/stok-terbuang/";
const id = "176e0000-0000-4000-8000-000000000001";
const bahan = "176e0000-0000-4000-8000-000000000002";
const nomor = "TB-02-2612-0001";
const pilihan = [{ id: "02", nama: "Outlet Uji", aktif: true, status: "Buka" }];
const baris = [{ id: "baris-uji", bahan_id: bahan, nama: "Bahan Terbuang Uji", satuan_id: "satuan-uji", satuan_dasar: "gram", satuan: "gram", konversi: 1, qty: 5, qty_dasar: 5, alasan: "Rusak", catatan: "" }];
const rpc = (page: Page, nama: string, handler: (route: Route) => Promise<void>) => page.route("**/rest/v1/rpc/" + nama, handler);
const json = (page: Page, nama: string, data: unknown) => rpc(page, nama, (route) => route.fulfill({ json: data }));

test.describe("P176-E Stok Terbuang Outlet", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("status Menunggu, keputusan Setujui, dan tabel HP", async ({ page }) => {
    let status = "Menunggu persetujuan";
    const dok = () => ({ id, nomor, tanggal: "2026-12-30", outlet_id: "02", outlet_nama: "Outlet Uji", status,
      revisi: 2, catatan: "Uji", pernah_ditolak: false, barang: [baris[0].nama], total_barang: 1, baris,
      riwayat: [{ status: "Menunggu persetujuan", peran: "owner", waktu: "2026-12-30T00:00:00Z", alasan: null }] });
    await page.addInitScript(() => { localStorage.setItem("ssn-outlet-aktif", "semua"); localStorage.setItem("ssn-theme", "light"); });
    await json(page, "outlet_pilihan", { mode: "semua", outlet_id: null, pilihan });
    await json(page, "outlet_daftar_terbuang", [dok()]);
    await json(page, "outlet_detail_terbuang", dok());
    await rpc(page, "outlet_aksi_terbuang", async (route) => {
      status = "Disetujui";
      await route.fulfill({ json: { id, nomor, status, revisi: 3 } });
    });
    await page.goto(alamat);
    const tabel = page.getByRole("table", { name: "Stok Terbuang", exact: true });
    await expect(tabel.getByText(nomor, { exact: true })).toBeVisible();
    await page.screenshot({ path: "docs/modul/outlet/qa-screenshot/P176-E/daftar-" + page.viewportSize()!.width + "-terang.png", fullPage: true });
    await expect(tabel.getByRole("columnheader").nth(-2)).toHaveText("Status");
    await expect(tabel.getByRole("columnheader").last()).toHaveText("Aksi");
    await tabel.getByRole("button", { name: "Aksi " + nomor }).click();
    await page.getByRole("menuitem", { name: "Lihat detail", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Stok Terbuang", exact: true })).toBeVisible();
    await page.screenshot({ path: "docs/modul/outlet/qa-screenshot/P176-E/detail-" + page.viewportSize()!.width + "-terang.png", fullPage: true });
    await expect(page.getByRole("button", { name: "Setujui", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Setujui", exact: true }).click();
    const aksi = page.waitForResponse((response) => response.url().includes("/rest/v1/rpc/outlet_aksi_terbuang"));
    await page.getByRole("alertdialog", { name: "Setujui dokumen?" }).getByRole("button", { name: "Setujui", exact: true }).click();
    await aksi;
    await expect(page.getByText("Dokumen disetujui.", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  });
});
