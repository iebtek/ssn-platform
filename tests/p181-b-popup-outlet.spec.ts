import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { DataProdukMuat } from "../apps/web/app/outlet/_bersama/data-produk";
import { storagePeran } from "./local-auth.mjs";

const folderQA = process.env.P181B_QA_DIR;
const fase = process.env.P181B_FASE ?? "sesudah";
const outlet = [{ id: "02", nama: "Outlet Uji", aktif: true, status: "Buka" }];
const barang = [
  { id: "bhn-1", nama: "Bawang Putih", sku: "UJI-BB-002", satuan: "kg" },
  { id: "bhn-2", nama: "Cabai Rawit Merah Segar Pilihan", sku: "UJI-BB-003", satuan: "kg" },
  { id: "bhn-3", nama: "Minyak Goreng", sku: "UJI-BB-006", satuan: "liter" },
];
const harga = { kasir: 12000, grabfood: null, gofood: null, shopeefood: null, qpon: null, tiktok: null };
const resep = { master: [], bahan: [] };
const dasarVersi = { deskripsi: "", foto_path: null, favorit: false, jual_semua: true, outlet_ids: [], harga };
const dasarItem = { draf: null, jadwal: null, riwayat: [] };

const master = (id: string, kode: string, nama: string, status: "aktif" | "nonaktif") => ({
  ...dasarItem, id, status,
  berlaku: { kode, nama, hasil_jumlah: 2, satuan_id: "sat-p", satuan_nama: "Porsi", resep },
});
const ekstra = (id: string, nama: string, status: "aktif" | "nonaktif") => ({
  ...dasarItem, id, status,
  berlaku: {
    nama, wajib: true, beberapa: false, jual_semua: true, outlet_ids: [],
    pilihan: [{ id: id + "-p", nama: nama + " satu", tipe: "baru" as const, harga, resep }],
  },
});
const utama = (id: string, sku: string, nama: string, kategori: string, tampil: boolean) => ({
  ...dasarItem, id, tampil, terjual: false,
  berlaku: {
    ...dasarVersi, sku, nama, kategori_id: kategori, kategori_nama: kategori,
    satuan_id: "sat-p", satuan_nama: "Porsi", ekstra_ids: [], resep,
  },
});

const produk: DataProdukMuat = {
  terhubung_bahan: true,
  sekarang_wib: "2026-12-29T09:00",
  outlets: outlet as DataProdukMuat["outlets"],
  bahan: barang.map((b) => ({
    id: b.id, sku: b.sku, nama: b.nama, status: "aktif",
    satuan: [{ id: b.id + "-s", urutan: 1, satuan: b.satuan, konversi_ke_dasar: 1, status: "aktif" }],
    outlet_ids: ["02"], harga_modal: { "02": 1500 },
  })),
  kategori: [{ id: "Seblak", nama: "Seblak", dipakai: 1 }, { id: "Minuman", nama: "Minuman", dipakai: 1 }],
  satuan: [{ id: "sat-p", nama: "Porsi", dipakai: 2 }],
  master_resep: [master("mr-1", "UJI-RS-001", "Kuah Seblak Uji", "aktif"), master("mr-2", "UJI-RS-002", "Bumbu Dasar Uji", "nonaktif")],
  ekstra: [ekstra("ek-1", "Level Pedas", "aktif"), ekstra("ek-2", "Topping Uji", "nonaktif")],
  utama: [utama("pu-1", "UJI-PU-001", "Seblak Ori Uji", "Seblak", true), utama("pu-2", "UJI-PU-002", "Es Teh Uji", "Minuman", false)],
  paket: [],
};

const json = (page: Page, nama: string, data: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (r) => r.fulfill({ json: data }));

async function pilihOpsi(page: Page, label: string, opsi: string | RegExp) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: opsi }).click();
}

const bukaProduk = async (page: Page, menu: string, tombol: string) => {
  await json(page, "outlet_produk_muat", produk);
  await page.goto("/outlet/" + menu + "/");
  await page.getByRole("button", { name: tombol, exact: true }).click();
};
const langkah = (page: Page, judul: string) =>
  page.getByRole("list", { name: "Bagian formulir" }).getByRole("button", { name: new RegExp("^Buka " + judul + ",") }).click();

type Popup = {
  nama: string;
  judul: string;
  /** Kata cari yang hanya cocok dengan satu baris, lewat SKU. */
  sku: string;
  barisSku: string;
  buka: (page: Page) => Promise<void>;
};

const popup: Popup[] = [
  { nama: "po", judul: "Atur Barang", sku: "uji-bb-006", barisSku: "Pilih Minyak Goreng", buka: async (page) => {
    await json(page, "outlet_opsi_po", {
      supplier: [{ id: "sup-1", nama: "Supplier Sintetis", status: "aktif", sumber: "supplier_luar" }],
      bahan: barang.map((b) => ({ id: b.id, nama: b.nama, sku: b.sku,
        satuan: [{ id: b.id + "-s", nama: b.satuan, sku: null, faktor: 1, harga_luar: 1000, harga_ck: 1500, alasan_harga: null }] })),
    });
    await json(page, "outlet_pengambilan_po", { boleh_atur: true, boleh_putus: true, tanggal_otomatis: "2026-12-29",
      hari_ini: "2026-12-29", hari: [1], tujuan: outlet, pengecualian: {}, pengambilan: null });
    await json(page, "outlet_daftar_po", { daftar: [], total: 0, status: {} });
    await page.goto("/outlet/purchase-order/");
    await page.locator("main header").getByRole("button", { name: "Buat dokumen" }).click();
    await pilihOpsi(page, "Outlet tujuan", /Outlet Uji/);
    await pilihOpsi(page, "Supplier", "Supplier Sintetis");
    await page.getByRole("button", { name: "Atur Barang", exact: true }).click();
  } },
  { nama: "opname", judul: "Atur Barang", sku: "uji-bb-006", barisSku: "Pilih Minyak Goreng", buka: async (page) => {
    await json(page, "outlet_daftar_opname", []);
    await json(page, "outlet_jadwal_opname", { tanggal: "2026-12-29", draf: [], baris: [] });
    await json(page, "outlet_opsi_opname", barang.map((b) => ({ id: b.id, nama: b.nama, sku: b.sku, satuan_dasar: b.satuan,
      awal: false, satuan: [{ id: b.satuan, nama: b.satuan, faktor: 1 }] })));
    await page.goto("/outlet/stok-opname/");
    await page.getByRole("heading", { name: "Stok Opname", exact: true }).locator("..")
      .getByRole("button", { name: "Buat dokumen" }).click();
    await page.getByRole("button", { name: "Atur Barang", exact: true }).click();
  } },
  { nama: "paket", judul: "Tambah produk", sku: "uji-pu-002", barisSku: "Pilih Es Teh Uji", buka: async (page) => {
    await bukaProduk(page, "produk-paket", "Buat produk paket");
    await langkah(page, "Isi paket");
    await page.getByRole("button", { name: "Tambah produk", exact: true }).click();
  } },
];

test.describe("P181-B popup pemilih barang Outlet", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("ssn-outlet-aktif", "02");
      localStorage.setItem("ssn-theme", "light");
    });
    await json(page, "outlet_pilihan", { mode: "semua", outlet_id: null, pilihan: outlet });
  });

  for (const uji of popup) {
    test(uji.nama + ": kerangka bersama, Pilih di kiri, Batal tidak menyimpan", async ({ page }) => {
      await uji.buka(page);
      const dialog = page.getByRole("dialog", { name: uji.judul });
      await expect(dialog.getByRole("checkbox").first()).toBeVisible();
      await potret(page, uji.nama);
      await cekKerangka(page, dialog, uji);
    });
  }

  test("paket: saringan Kategori menyaring baris tanpa menghapus centang", async ({ page }) => {
    await popup.find((uji) => uji.nama === "paket")!.buka(page);
    const dialog = page.getByRole("dialog", { name: "Tambah produk" });
    await dialog.getByRole("checkbox", { name: "Pilih Seblak Ori Uji" }).check();
    await dialog.getByRole("button", { name: "Filter Kategori" }).click();
    await page.getByRole("option", { name: "Minuman" }).click();
    await page.keyboard.press("Escape");
    await expect(dialog.getByRole("checkbox")).toHaveCount(1);
    await expect(dialog.getByRole("checkbox", { name: "Pilih Es Teh Uji" })).toBeVisible();
    await dialog.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
    await expect(page.getByRole("table", { name: "Isi paket" })).toContainText("Seblak Ori Uji");
  });
});

async function potret(page: Page, nama: string) {
  if (!folderQA || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folderQA, { recursive: true });
  await page.screenshot({ path: folderQA + "/" + nama + "-" + fase + "-" + page.viewportSize()!.width + ".png", animations: "disabled" });
}

async function cekKerangka(page: Page, dialog: Locator, uji: Popup) {
  await expect(dialog.getByRole("columnheader").first()).toHaveText("Pilih");
  await expect(dialog.getByRole("checkbox", { name: /semua/i })).toHaveCount(0);
  const lebar = page.viewportSize()!.width;
  const kotak = (await dialog.boundingBox())!;
  expect(kotak.x).toBeGreaterThanOrEqual(0);
  expect(kotak.x + kotak.width).toBeLessThanOrEqual(lebar);
  const geser = await dialog.locator("[data-slot=table-container]").evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(geser).toBeLessThanOrEqual(1);

  const cari = dialog.getByRole("textbox", { name: /^Cari/ });
  await cari.fill(uji.sku);
  await expect(dialog.getByRole("checkbox")).toHaveCount(1);
  await expect(dialog.getByRole("button", { name: "Terapkan (0)", exact: true })).toBeVisible();
  await dialog.getByRole("checkbox", { name: uji.barisSku }).check();
  await cari.fill("");
  await expect(dialog.getByRole("button", { name: "Terapkan (1)", exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(dialog).toHaveCount(0);
}
