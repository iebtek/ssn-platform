import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const tombol = (page: Page | Locator, name: string) => page.getByRole("button", { name, exact: true });

async function ukurCari(input: Locator) {
  await expect(input).toHaveCSS("height", "36px");
  await expect(input.locator("..").locator("svg")).toHaveCount(1);
  await expect(input.locator("..").locator("[data-ikon-cari]")).toBeVisible();
}

async function tungguAnimasi(panel: Locator) {
  await expect(panel).toBeVisible();
  await panel.evaluate(async (el) => {
    await Promise.all(el.getAnimations({ subtree: true }).map((animasi) => animasi.finished));
  });
}

async function ukurPanel(page: Page, nama: string) {
  await tombol(page, nama).click();
  const panel = page.locator('[data-slot="faceted-content"]:visible');
  await tungguAnimasi(panel);
  const baris = panel.locator('[data-slot="faceted-item"]');
  await expect(baris.nth(1)).toBeVisible();
  const [awal, kedua] = await Promise.all([baris.first().boundingBox(), baris.nth(1).boundingBox()]);
  expect(awal!.height).toBe(34);
  expect(kedua!.y - awal!.y).toBeCloseTo(34, 0);
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
}

for (const tema of ["light", "dark"] as const) {
  test("P169 · filter dan Cari " + tema, async ({ page, browserName }) => {
    const lebar = page.viewportSize()!.width;
    await page.addInitScript((nilai) => localStorage.setItem("ssn-theme", nilai), tema);
    async function bukti(nama: string) {
      if (process.env.SSN_TANGKAPAN !== "1" || browserName !== "chromium") return;
      const folder = "docs/modul/ui/qa-screenshot/p169";
      await mkdir(folder, { recursive: true });
      await page.screenshot({ path: `${folder}/${nama}-${lebar}-${tema}.png`, animations: "disabled", scale: "css" });
    }

    await page.goto("/central-kitchen/purchase-order/");
    await ukurCari(page.getByRole("textbox", { name: "Cari dokumen", exact: true }));
    for (const nama of ["Filter Tanggal", "Filter Supplier", "Filter Status", "Kolom"]) {
      await expect(tombol(page, nama)).toHaveCSS("height", "36px");
    }
    await bukti("purchase-order");

    await page.goto("/central-kitchen/inventori-stok/");
    await ukurCari(page.getByRole("textbox", { name: "Cari barang", exact: true }));
    await expect(tombol(page, "Kolom")).toHaveCSS("height", "36px");
    await ukurPanel(page, "Filter Jenis");

    await page.goto("/central-kitchen/faktur-pembelian/");
    await expect(tombol(page, "Tanpa nota")).toHaveCSS("height", "36px");
    await tombol(page, "Tanpa nota").press("Enter");
    await expect(tombol(page, "Reset")).toHaveCSS("height", "36px");

    await page.goto("/central-kitchen/supplier/");
    await expect(tombol(page, "Metode bayar kosong")).toHaveCSS("height", "36px");

    await page.goto("/central-kitchen/stok-opname/");
    await tombol(page, "Buat dokumen").click();
    await tombol(page, "Atur Barang").click();
    const dialog = page.getByRole("dialog");
    await tungguAnimasi(dialog);
    await ukurCari(dialog.getByLabel("Cari nama atau SKU", { exact: true }));
    await bukti("opname-atur-barang");

    for (const [nama, json] of Object.entries({
      outlet_pilihan: { mode: "semua", outlet_id: null, pilihan: [{ id: "01", nama: "Outlet Uji A" }] },
      outlet_rekap_stok: [{
        id: "stok-p169", outlet_id: "01", outlet_nama: "Outlet Uji A", bahan_id: "bahan-p169",
        nama: "Tepung Uji", sku: "P169-01", satuan_dasar: "kg", min_stok: 5,
        awal: 2, masuk: 0, faktur: 0, terima_mutasi: 0, keluar: 0, terbuang: 0, kirim_mutasi: 0,
        selisih_opname: 0, selisih_hitung: 0, telat_input: 0, saldo_akhir: 2, status_stok: "Di bawah Min",
      }],
      outlet_daftar_bahan: [{
        id: "bahan-p169", sku: "P169-01", nama: "Tepung Uji", status: "aktif", monitor: true,
        min_stok: 5, frekuensi_opname: null, sumber: "Supplier luar", tautan_ck: null,
        satuan: [{ satuan: "kg", konversi_ke_dasar: 1, status: "aktif" }], outlet: [],
      }],
      outlet_pilihan_ck: [],
    })) await page.route("**/rpc/" + nama, (route) => route.fulfill({ json }));

    await page.goto("/outlet/inventori-stok/");
    await ukurCari(page.getByRole("textbox", { name: "Cari barang", exact: true }));
    const status = tombol(page, "Filter Status");
    await expect(status).toHaveCSS("height", "36px");
    await expect(status).toHaveCSS("font-size", "13px");
    await expect(status.locator("svg")).toHaveCSS("width", "14px");
    await expect(tombol(page, "Kolom")).toHaveCSS("height", "36px");
    await ukurPanel(page, "Filter Status");
    await expect(page.getByRole("row", { name: /Tepung Uji/ })).toBeVisible();
    await bukti("outlet-inventori");

    await page.goto("/outlet/bahan-baku/");
    await ukurCari(page.getByRole("searchbox", { name: "Cari bahan baku" }));
    await expect(tombol(page, "Filter Status")).toHaveCSS("height", "36px");
    await expect(page.getByRole("row", { name: /Tepung Uji/ })).toBeVisible();
    await bukti("outlet-bahan-baku");

    await page.route("**/rpc/hrd_daftar_maintenance", (route) => route.fulfill({ json: {
      sekarang: "2026-12-27T05:00:00Z", outlet: "01", aturan: null, bulan: [], laporan: [],
      outlet_pelapor: [{ id: "01", nama: "Outlet Uji A" }, { id: "02", nama: "Outlet Uji B" }],
    } }));
    await page.goto("/outlet/lapor-kerusakan/");
    await ukurCari(page.getByRole("searchbox", { name: "Cari laporan kerusakan" }));
    await expect(tombol(page, "Filter Outlet")).toHaveCSS("height", "36px");
    await expect(tombol(page, "Filter Outlet")).toContainText("Outlet Uji A");
    await ukurPanel(page, "Filter Outlet");
  });

  test("P169 · lebar Cari dan daftar Head Office " + tema, async ({ page }) => {
    await page.addInitScript((nilai) => localStorage.setItem("ssn-theme", nilai), tema);

    await page.goto("/central-kitchen/acuan-produksi/");
    await tombol(page, "Acuan Baru").click();
    await tombol(page, "Atur Kemasan").click();
    const dialog = page.getByRole("dialog", { name: "Atur Kemasan" });
    await tungguAnimasi(dialog);
    const pilihan = dialog.getByRole("searchbox", { name: "Cari pilihan" });
    await ukurCari(pilihan);
    const lebar = await pilihan.evaluate((input) => ({
      kotak: input.getBoundingClientRect().width,
      baris: input.parentElement!.parentElement!.getBoundingClientRect().width,
    }));
    expect(lebar.kotak).toBeCloseTo(lebar.baris, 0);

    await page.goto("/central-kitchen/penjualan-ke-outlet/");
    await tombol(page, "Buat dokumen").click();
    await tombol(page, "Atur Barang").click();
    const barang = page.getByRole("dialog", { name: "Atur Barang" });
    await tungguAnimasi(barang);
    const cariBarang = barang.getByRole("searchbox", { name: "Cari barang untuk dijual" });
    await ukurCari(cariBarang);
    const flex = await cariBarang.evaluate((input) => {
      const pembungkus = input.parentElement!;
      const baris = pembungkus.parentElement!;
      const kotak = input.getBoundingClientRect();
      const sebaris = Array.from(baris.children, (anak) => anak.getBoundingClientRect())
        .filter((rect) => rect.top < kotak.bottom && rect.bottom > kotak.top);
      const tepiKanan = Math.max(...sebaris.map((rect) => rect.right));
      return { lebar: kotak.width, sisa: baris.getBoundingClientRect().right - tepiKanan, grow: getComputedStyle(pembungkus).flexGrow };
    });
    const [jenis, kategori] = await Promise.all(["Filter Jenis", "Filter Kategori"].map((nama) => tombol(barang, nama).boundingBox()));
    expect(kategori!.x - jenis!.x - jenis!.width).toBeCloseTo(8, 0);
    expect(flex.grow).toBe("1");
    expect(flex.lebar).toBeGreaterThanOrEqual(112);
    expect(flex.sisa).toBeCloseTo(0, 0);

    await page.goto("/head-office/pengantaran-barang/");
    await ukurCari(page.getByLabel("Cari dokumen atau asal", { exact: true }));
    await page.goto("/head-office/komponen-gaji/?sub=karyawan");
    await ukurCari(page.getByRole("searchbox", { name: "Cari nama", exact: true }).filter({ visible: true }));
  });
}
