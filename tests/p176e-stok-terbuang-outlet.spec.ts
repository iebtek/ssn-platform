import { expect, test, type Page, type Route } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { fotoContoh } from "./p5-foto-fixture.mjs";

const alamat = "/outlet/stok-terbuang/";
const id = "176e0000-0000-4000-8000-000000000001";
const bahan = "176e0000-0000-4000-8000-000000000002";
const nomor = "TB-02-2612-0001";
const pilihan = [
  { id: "02", nama: "Outlet Uji", aktif: true, status: "Buka" },
  { id: "03", nama: "Outlet Cabang", aktif: true, status: "Buka" },
];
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

  test("galat saldo menunjuk baris dan foto wajib tersedia di setiap baris", async ({ page }) => {
    await page.addInitScript(() => { localStorage.setItem("ssn-outlet-aktif", "semua"); localStorage.setItem("ssn-theme", "light"); });
    await json(page, "outlet_pilihan", { mode: "semua", outlet_id: null, pilihan });
    await json(page, "outlet_daftar_terbuang", []);
    await json(page, "outlet_opsi_terbuang", [{ id: bahan, nama: baris[0].nama, sku: "P176E-BHN", satuan_dasar: "gram", satuan: [{ id: "satuan-uji", nama: "gram", faktor: 1 }] }]);
    await page.route("**/storage/v1/object/**", (route) => route.fulfill({ status: 200, body: "{}" }));
    let simpan = 0;
    await rpc(page, "outlet_simpan_terbuang", async (route) => {
      simpan += 1;
      if (simpan === 1) return route.fulfill({ json: { id, nomor, status: "Draf", revisi: 1, baris: [{ id: "baris-uji", bahan_id: bahan, foto_path: null }] } });
      return route.fulfill({ status: 400, json: { code: "P0001", message: "Periksa barang yang ditandai.", details: JSON.stringify([{ bahan_id: bahan, pesan: "Stok tidak cukup." }]) } });
    });
    await page.goto(alamat);
    await page.getByRole("heading", { name: "Stok Terbuang", exact: true }).locator("..").getByRole("button", { name: "Buat dokumen", exact: true }).click();
    const opsiDimuat = page.waitForResponse((response) => response.url().includes("/rest/v1/rpc/outlet_opsi_terbuang"));
    const outlet = page.locator('button[aria-label="Outlet"]');
    await expect(outlet).toBeVisible();
    await outlet.click();
    await page.getByRole("option", { name: "02 Outlet Uji", exact: true }).click();
    await opsiDimuat;
    await expect(page.getByRole("button", { name: "Tambah barang", exact: true })).toBeEnabled();
    await page.getByRole("button", { name: "Tambah barang", exact: true }).click();
    const dialogBarang = page.getByRole("alertdialog", { name: "Tambah barang", exact: true });
    await dialogBarang.getByRole("button", { name: "Barang", exact: true }).click();
    await page.getByText("Bahan Terbuang Uji · P176E-BHN", { exact: true }).click();
    await dialogBarang.getByRole("button", { name: "Tambah", exact: true }).click();
    await page.getByLabel("Jumlah Bahan Terbuang Uji").fill("5");
    await page.getByLabel("Alasan Bahan Terbuang Uji").fill("Rusak");
    await page.getByLabel("Ambil/Pilih foto Bahan Terbuang Uji").setInputFiles(fotoContoh);
    await page.getByRole("button", { name: "Ajukan", exact: true }).click();
    await page.getByRole("alertdialog", { name: "Ajukan dokumen?" }).getByRole("button", { name: "Ajukan", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Periksa barang yang ditandai." })).toBeVisible();
    await expect(page.getByRole("alert").filter({ hasText: "Stok tidak cukup." })).toBeVisible();
    await expect(page.getByLabel("Jumlah Bahan Terbuang Uji")).toHaveValue("5");
  });

  test("ganti outlet mengosongkan baris dan kode galat RPC dipetakan", async ({ page }) => {
    await page.addInitScript(() => { localStorage.setItem("ssn-outlet-aktif", "semua"); localStorage.setItem("ssn-theme", "light"); });
    await json(page, "outlet_pilihan", { mode: "semua", outlet_id: null, pilihan });
    await json(page, "outlet_daftar_terbuang", []);
    await json(page, "outlet_opsi_terbuang", [{ id: bahan, nama: baris[0].nama, sku: "P176E-BHN", satuan_dasar: "gram", satuan: [{ id: "satuan-uji", nama: "gram", faktor: 1 }] }]);
    await rpc(page, "outlet_simpan_terbuang", (route) =>
      route.fulfill({ status: 400, json: { code: "P0001", message: "DOKUMEN_TERKUNCI" } }),
    );
    await page.goto(alamat);
    await page.getByRole("heading", { name: "Stok Terbuang", exact: true }).locator("..").getByRole("button", { name: "Buat dokumen", exact: true }).click();
    const outlet = page.locator('button[aria-label="Outlet"]');
    await expect(outlet).toBeVisible();
    let opsiDimuat = page.waitForResponse((r) => r.url().includes("/rest/v1/rpc/outlet_opsi_terbuang"));
    await outlet.click();
    await page.getByRole("option", { name: "02 Outlet Uji", exact: true }).click();
    await opsiDimuat;
    await page.getByRole("button", { name: "Tambah barang", exact: true }).click();
    const dialogBarang = page.getByRole("alertdialog", { name: "Tambah barang", exact: true });
    await dialogBarang.getByRole("button", { name: "Barang", exact: true }).click();
    await page.getByText("Bahan Terbuang Uji · P176E-BHN", { exact: true }).click();
    await dialogBarang.getByRole("button", { name: "Tambah", exact: true }).click();
    await expect(page.getByLabel("Jumlah Bahan Terbuang Uji")).toBeVisible();
    // Ganti outlet harus mengosongkan baris sebelumnya.
    opsiDimuat = page.waitForResponse((r) => r.url().includes("/rest/v1/rpc/outlet_opsi_terbuang"));
    await outlet.click();
    await page.getByRole("option", { name: "03 Outlet Cabang", exact: true }).click();
    await opsiDimuat;
    await expect(page.getByText("Pilih barang untuk mulai mencatat stok terbuang.", { exact: true })).toBeVisible();
    // Galat kode RPC mentah dipetakan ke bahasa Indonesia.
    await page.getByRole("button", { name: "Simpan Draf", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Dokumen sudah terkunci dan tidak bisa diubah atau dihapus." })).toBeVisible();
  });

  test("tema gelap daftar dan detail tanpa luapan horizontal", async ({ page }) => {
    const dok = { id, nomor, tanggal: "2026-12-30", outlet_id: "02", outlet_nama: "Outlet Uji", status: "Menunggu persetujuan",
      revisi: 2, catatan: "Uji tema gelap", pernah_ditolak: false, barang: [baris[0].nama], total_barang: 1, baris,
      riwayat: [{ status: "Menunggu persetujuan", peran: "owner", waktu: "2026-12-30T00:00:00Z", alasan: null }] };
    await page.addInitScript(() => { localStorage.setItem("ssn-outlet-aktif", "semua"); localStorage.setItem("ssn-theme", "dark"); });
    await json(page, "outlet_pilihan", { mode: "semua", outlet_id: null, pilihan });
    await json(page, "outlet_daftar_terbuang", [dok]);
    await json(page, "outlet_detail_terbuang", dok);
    await page.goto(alamat);
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    const tabel = page.getByRole("table", { name: "Stok Terbuang", exact: true });
    await expect(tabel.getByText(nomor, { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    await page.screenshot({ path: "docs/modul/outlet/qa-screenshot/P176-E/daftar-" + page.viewportSize()!.width + "-gelap.png", fullPage: true });
    await tabel.getByRole("button", { name: "Aksi " + nomor }).click();
    await page.getByRole("menuitem", { name: "Lihat detail", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Stok Terbuang", exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    await page.screenshot({ path: "docs/modul/outlet/qa-screenshot/P176-E/detail-" + page.viewportSize()!.width + "-gelap.png", fullPage: true });
  });
});
