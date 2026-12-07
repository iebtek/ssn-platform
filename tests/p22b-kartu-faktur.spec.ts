import { expect, test, type Locator } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

test("Ringkasan Faktur memakai tabel, aksi dan catatan yang sama", async ({ page }, info) => {
  const saatIni = new Date();
  const tanggal = saatIni.toISOString().slice(0, 10);
  const nomor = "FP-CONTOH-001";
  let faktur = [{
    id: "faktur-contoh", nomor, tanggal, dibuat_pada: saatIni.toISOString(), status: "Diterima",
    status_bayar: "perlu_cek", total: 12000, supplier_id: "supplier-contoh", ringkasan_cek: "Harga berbeda", selisih_cek: 5000,
  }];
  await page.route((url) => url.pathname.endsWith("/rest/v1/ck_faktur"), (route) => route.fulfill({ json: faktur }));
  await page.route("**/rest/v1/rpc/ck_po_belum_difaktur", (route) => route.fulfill({ json: { tanggal, lebih_lama: 2,
    baris: [{ id: "po-contoh", nomor: "PO-CONTOH-001", supplier: "Supplier Contoh", tanggal, umur: 8,
      barang_diterima: 0, barang_total: 2, status: "Menunggu", draf_faktur_id: null }],
  } }));
  await page.goto("/central-kitchen/faktur-pembelian/");
  const kartu = page.getByRole("region", { name: "Ringkasan Faktur", exact: true });
  const folder = process.env.P22B_BUKTI;
  async function bukti(nama: string, bagian: Locator = kartu) {
    if (!folder || !info.project.name.startsWith("chromium")) return;
    await mkdir(folder, { recursive: true });
    await bagian.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + ".png", animations: "disabled" });
  }
  const lipat = kartu.getByRole("button", { name: "Buka atau tutup PO belum difakturkan" });
  await expect(lipat).toHaveAttribute("aria-expanded", "false");
  await expect(kartu.getByText(/PO lebih dari 10 hari/)).toHaveCount(0);
  await bukti("faktur-tutup");
  await lipat.click();
  await expect(kartu.getByRole("link", { name: "Buat faktur" })).toHaveAttribute("href", /\?po=po-contoh$/);
  await expect(kartu.getByText(/PO lebih dari 10 hari/)).toBeVisible();
  await bukti("faktur-buka");
  const tabCek = kartu.getByRole("tab", { name: /Cek harga/i });
  await tabCek.click();
  await expect(kartu.getByRole("link", { name: "Cek harga " + nomor })).toHaveAttribute("href", /\?cek=faktur-contoh$/);
  await bukti("faktur-cek");
  faktur = [];
  const baca = page.waitForResponse((r) => r.url().includes("/rest/v1/ck_faktur?") && r.ok());
  await page.reload();
  await baca;
  await expect(tabCek).toHaveAttribute("aria-selected", "true");
  await expect(kartu.getByText("0 Faktur", { exact: true })).toBeVisible();
  await expect(kartu.getByRole("button", { name: "Buka atau tutup Perlu cek harga" })).toHaveCount(0);
});
