import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { buktiKartu, cekTabelKartu } from "./p22c-bukti";
import { hariProduksi } from "./fixture-produksi-db";

test.describe("Faktur tanpa tab", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

  test("PO tanpa hak cek harga memakai gradasi dan aksi kartu", async ({ page, viewport }) => {
    await page.route("**/rest/v1/rpc/ck_po_belum_difaktur", (r) => r.fulfill({ json: {
      tanggal: hariProduksi, lebih_lama: 2,
      baris: [{ id: "po-uji", nomor: "PO-UJI-001", supplier: "Supplier Contoh", tanggal: hariProduksi,
        umur: 0, barang_diterima: 0, barang_total: 3, status: "Menunggu", draf_faktur_id: null }],
    } }));
    await page.goto("/central-kitchen/faktur-pembelian/");
    const kartu = page.getByRole("region", { name: "PO belum difakturkan", exact: true });
    const lipat = kartu.getByRole("button", { name: "Buka atau tutup PO belum difakturkan" });
    await expect(lipat).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("tablist", { name: "Ringkasan Faktur" })).toHaveCount(0);
    await expect.poll(() => kartu.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain("linear-gradient");
    await buktiKartu(page, kartu, "po-tutup");
    await lipat.click();
    const buat = kartu.getByRole("link", { name: "Buat faktur" });
    await expect(buat).toHaveAttribute("href", /\?po=po-uji$/);
    if (viewport!.width === 1280) await cekTabelKartu(kartu.getByRole("table"));
    if (viewport!.width === 360) expect((await buat.boundingBox())!.height).toBeGreaterThanOrEqual(36);
    await buktiKartu(page, kartu, "po-buka");
  });
});

test.describe("Ringkasan pembayaran", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("Jatuh tempo dan Dibayar tanpa rincian memiliki gradasi dan keadaan kosong", async ({ page }) => {
    let kosong = false;
    await page.route("**/rest/v1/ck_faktur?*", (r) => r.fulfill({ json: kosong ? [] : [{
      id: "faktur-uji", nomor: "FP-UJI-001", tanggal: hariProduksi, dibuat_pada: hariProduksi + "T00:00:00Z",
      status: "Diterima", status_bayar: "siap_bayar", jatuh_tempo: hariProduksi, total: 1250000,
    }] }));
    await page.route("**/rest/v1/rpc/fin_laporan_pembayaran", (r) => r.fulfill({ json: [] }));
    await page.goto("/head-office/pembayaran-supplier/");
    const jatuh = page.getByRole("region", { name: "Jatuh tempo", exact: true });
    await expect(jatuh.getByText("Rp1.250.000 1 Faktur", { exact: true })).toBeVisible();
    await expect.poll(() => jatuh.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain("linear-gradient");
    await expect(jatuh.getByRole("button")).toHaveCount(0);
    await buktiKartu(page, jatuh, "jatuh-tempo");
    kosong = true;
    await page.reload();
    await expect(jatuh.getByText("Rp0 0 Faktur", { exact: true })).toBeVisible();
    await expect(jatuh.getByRole("img").locator(":scope > span")).toHaveCount(1);
    await page.goto("/head-office/laporan-pembayaran/");
    const dibayar = page.getByRole("region", { name: "Dibayar", exact: true });
    await expect(page.getByRole("heading", { name: "Pembayaran Supplier" })).toBeVisible();
    await expect(dibayar.getByText("Rp0 0 pembayaran", { exact: true })).toBeVisible();
    await expect(dibayar.getByRole("button")).toHaveCount(0);
    await expect(dibayar.getByRole("img").locator(":scope > span")).toHaveCount(1);
    await buktiKartu(page, dibayar, "dibayar");
  });
});
