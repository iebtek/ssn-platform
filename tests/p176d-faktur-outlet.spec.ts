import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
const alamat = "/outlet/faktur-pembelian/";
const bahan = { id: "d176-bahan", nama: "Bahan Sintetis", sku: "D176-BHN", satuan: [{ id: "d176-unit", nama: "kg", sku: null, faktor: 1, harga_luar: 1000, harga_ck: 1500, alasan_harga: null }] };
const outlet = [{ id: "02", nama: "Outlet Uji", status: "Buka" }];
const dok = { id: "d176-faktur", outlet_id: "02", outlet_nama: "Outlet Uji", nomor: "FP-02-2612-001", tanggal: "2026-12-28", supplier_nama: "Supplier Sintetis", nomor_nota: null, status: "Draf", cek: null, total: 0, barang: ["Bahan Sintetis"], nomor_po: null, revisi: 1, alasan_tanpa_nota: null, foto: [], catatan: "", baris: [], riwayat: [], boleh_cek: false };
const poTerbuka = { id: "d176-po", nomor: "PO-02-2612-001", tanggal: "2026-12-27", supplier_nama: "Supplier Sintetis", outlet_id: "02", status: "Menunggu", umur_hari: 1, barang_diterima: 0, barang_total: 1, jumlah_barang: 1, faktur_draf_id: null };
const opsiPo = { id: "d176-po", nomor: "PO-02-2612-001", outlet_id: "02", supplier_id: "d176-supplier", sumber: "supplier_luar", faktur_draf_id: null, baris: [{ po_baris_id: "d176-po-baris", bahan_id: "d176-bahan", nama: "Bahan Sintetis", satuan: "kg", konversi: 1, sisa_dasar: 3 }] };
async function pasang(page: Page) {
  await page.addInitScript(() => localStorage.setItem("ssn-outlet-aktif", "02"));
  await page.route("**/rest/v1/rpc/outlet_daftar_faktur", r => r.fulfill({ json: { daftar: [dok], total: 1, status: { Draf: 1 }, perlu_cek: [] } }));
  await page.route("**/rest/v1/rpc/outlet_po_belum_difaktur", r => r.fulfill({ json: { baris: [poTerbuka] } }));
  await page.route("**/rest/v1/rpc/outlet_opsi_faktur", r => {
    const body = r.request().postDataJSON() as { data?: { po_id?: string } } | null;
    return r.fulfill({ json: { outlet, supplier: [{ id: "d176-supplier", nama: "Supplier Sintetis", status: "aktif" }], bahan: [bahan], daftar_po: [poTerbuka], po: body?.data?.po_id ? opsiPo : null } });
  });
  await page.route("**/rest/v1/rpc/outlet_detail_faktur", r => r.fulfill({ json: dok }));
}
test.describe("Faktur Outlet", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
  test("daftar menampilkan kartu PO, status, dan aksi", async ({ page }) => {
    await pasang(page); await page.goto(alamat);
    await expect(page).toHaveURL(/\/outlet\/faktur-pembelian\//);
    await expect(page.getByText("PO belum difakturkan", { exact: true })).toBeVisible();
    const tabel = page.getByRole("table", { name: "Faktur Pembelian", exact: true });
    await expect(tabel.getByText(dok.nomor, { exact: true })).toBeVisible();
    await expect(tabel.getByRole("columnheader", { name: "Status" })).toBeVisible();
    await expect(tabel.getByRole("button", { name: "Aksi " + dok.nomor })).toBeVisible();
    const lebar = page.viewportSize()!.width;
    await page.screenshot({ path: "docs/modul/outlet/qa-screenshot/p176-d/daftar-" + lebar + ".png", fullPage: true });
  });
  test("form menerima angka ribuan dan desimal Indonesia", async ({ page }) => {
    let kiriman: Record<string, unknown> | undefined;
    await pasang(page);
    await page.route("**/rest/v1/rpc/outlet_simpan_faktur", async r => {
      kiriman = (r.request().postDataJSON() as { data: Record<string, unknown> }).data;
      await r.fulfill({ json: { id: "d176-faktur", nomor: dok.nomor, status: "Draf", revisi: 1, cek: null } });
    });
    await page.goto(alamat);
    await page.getByRole("button", { name: "Buat Faktur", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Faktur Pembelian", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Bahan Sintetis", exact: true }).click();
    const lebar = page.viewportSize()!.width;
    const qty = page.getByLabel("Jumlah Bahan Sintetis").nth(lebar < 640 ? 1 : 0);
    const harga = page.getByLabel("Harga Bahan Sintetis").nth(lebar < 640 ? 1 : 0);
    await qty.fill("1,5");
    await harga.fill("1.000");
    await expect(page.getByText("Total Rp1.500", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Simpan Draf", exact: true }).click();
    await expect.poll(() => kiriman).toBeTruthy();
    expect(kiriman?.po_id).toBeNull();
    expect(kiriman?.supplier_id).toBeNull();
    expect((kiriman?.baris as { qty: string | null; harga_satuan: string | null }[])[0]).toMatchObject({ qty: "1.5", harga_satuan: "1000" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    await page.screenshot({ path: "docs/modul/outlet/qa-screenshot/p176-d/form-" + lebar + ".png", fullPage: true });
  });
  test("alur PO memuat baris dan detail Diterima menampilkan Cetak dan Cek harga", async ({ page }) => {
    let kirimanPo: Record<string, unknown> | undefined;
    let kirimanCek: Record<string, unknown> | undefined;
    const lebar = page.viewportSize()!.width;
    await pasang(page);
    await page.route("**/rest/v1/rpc/outlet_simpan_faktur", async r => {
      kirimanPo = (r.request().postDataJSON() as { data: Record<string, unknown> }).data;
      await r.fulfill({ json: { id: "d176-faktur", nomor: dok.nomor, status: "Draf", revisi: 1, cek: null } });
    });
    await page.route("**/rest/v1/rpc/outlet_aksi_faktur", async r => {
      kirimanCek = (r.request().postDataJSON() as { data: Record<string, unknown> }).data;
      await r.fulfill({ json: { id: "d176-faktur", status: "Diterima", revisi: 2, cek: "Harga sudah dicek" } });
    });
    await page.goto(alamat + "?po=d176-po");
    const qty = page.getByLabel("Jumlah Bahan Sintetis").nth(lebar < 640 ? 1 : 0);
    await expect(qty).toBeVisible();
    await qty.fill("1");
    await page.getByRole("button", { name: "Simpan Draf", exact: true }).click();
    await expect.poll(() => kirimanPo).toBeTruthy();
    expect(kirimanPo?.po_id).toBe("d176-po");
    expect((kirimanPo?.baris as { po_baris_id: string | null; qty: string | null }[])[0]).toMatchObject({ po_baris_id: "d176-po-baris", qty: "1" });
    const diterima = { ...dok, status: "Diterima", cek: "Perlu cek harga", boleh_cek: true, total: 1000, baris: [{ id: "b1", satuan_id: "d176-unit", po_baris_id: "d176-po-baris", bahan_id: "d176-bahan", nama: "Bahan Sintetis", satuan: "kg", konversi: 1, qty: 1, harga_awal: 1000, harga_satuan: 1000, subtotal: 1000, alasan_harga: null }] };
    await page.route("**/rest/v1/rpc/outlet_detail_faktur", r => r.fulfill({ json: diterima }));
    await page.goto(alamat + "?id=d176-faktur");
    await expect(page.getByRole("button", { name: "Cetak", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Cek harga", exact: true })).toBeVisible();
    await page.screenshot({ path: "docs/modul/outlet/qa-screenshot/p176-d/detail-" + lebar + ".png", fullPage: true });
    await page.getByRole("button", { name: "Cek harga", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Cek Harga", exact: true })).toBeVisible();
    await page.getByLabel("Harga baru Bahan Sintetis").fill("1.250");
    await page.getByPlaceholder("Isi alasan bila harga atau jumlah berbeda dari nota.").fill("Penyesuaian nota");
    await page.getByRole("button", { name: "Simpan Cek Harga", exact: true }).click();
    await expect.poll(() => kirimanCek).toBeTruthy();
    expect(kirimanCek).toMatchObject({ aksi: "cek", alasan: "Penyesuaian nota", harga: { b1: 1250 } });
  });
});
