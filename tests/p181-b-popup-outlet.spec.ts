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

const banyak = Array.from({ length: 40 }, (_, i) => String(i + 1).padStart(2, "0"));
const barangPanjang = banyak.map((no) => ({ id: "bhn-" + no, nama: "Bahan Uji " + no, sku: "UJI-BB-1" + no, satuan: "kg" }));
const produkPanjang: DataProdukMuat = {
  ...produk,
  bahan: barangPanjang.map((b) => ({ ...produk.bahan[0], id: b.id, sku: b.sku, nama: b.nama })),
  master_resep: banyak.map((no) => master("mr-" + no, "UJI-RS-1" + no, "Resep Uji " + no, "aktif")),
  ekstra: banyak.map((no) => ekstra("ek-" + no, "Ekstra Uji " + no, "aktif")),
  utama: banyak.map((no) => utama("pu-" + no, "UJI-PU-1" + no, "Menu Uji " + no, "Seblak", true)),
};

const json = (page: Page, nama: string, data: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (r) => r.fulfill({ json: data }));

async function pilihOpsi(page: Page, label: string, opsi: string | RegExp) {
  await page.getByRole("button", { name: new RegExp("^" + label + "(?::|$)") }).click();
  await page.getByRole("option", { name: opsi }).click();
}

const bukaProduk = async (page: Page, menu: string, tombol: string, panjang?: boolean) => {
  await json(page, "outlet_produk_muat", panjang ? produkPanjang : produk);
  await page.goto("/outlet/" + menu + "/");
  await page.getByRole("button", { name: tombol, exact: true }).click();
};
const langkah = (page: Page, judul: string) =>
  page.getByRole("list", { name: "Bagian formulir" }).getByRole("button", { name: new RegExp("^Buka " + judul + ",") }).click();

type Popup = {
  nama: string;
  judul: string;
  kataCari: string;
  centang: string;
  pemicu?: string;
  terkunci?: string;
  tabelGeser?: boolean;
  buka: (page: Page, panjang?: boolean) => Promise<void>;
};

const popup: Popup[] = [
  { nama: "po", judul: "Atur Barang", kataCari: "uji-bb-006", centang: "Pilih Minyak Goreng", buka: async (page, panjang) => {
    await json(page, "outlet_opsi_po", {
      supplier: [{ id: "sup-1", nama: "Supplier Sintetis", status: "aktif", sumber: "supplier_luar" }],
      bahan: (panjang ? barangPanjang : barang).map((b) => ({ id: b.id, nama: b.nama, sku: b.sku,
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
  { nama: "opname", judul: "Atur Barang", kataCari: "uji-bb-006", centang: "Pilih Minyak Goreng", buka: async (page, panjang) => {
    await json(page, "outlet_daftar_opname", []);
    await json(page, "outlet_jadwal_opname", { tanggal: "2026-12-29", draf: [], baris: [] });
    await json(page, "outlet_opsi_opname", (panjang ? barangPanjang : barang).map((b) => ({ id: b.id, nama: b.nama, sku: b.sku, satuan_dasar: b.satuan,
      awal: false, satuan: [{ id: b.satuan, nama: b.satuan, faktor: 1 }] })));
    await page.goto("/outlet/stok-opname/");
    await page.getByRole("heading", { name: "Stok Opname", exact: true }).locator("..")
      .getByRole("button", { name: "Buat dokumen" }).click();
    await page.getByRole("button", { name: "Atur Barang", exact: true }).click();
  } },
  { nama: "faktur", judul: "Atur Barang", kataCari: "uji-bb-006", centang: "Pilih Minyak Goreng", buka: async (page, panjang) => {
    await json(page, "outlet_daftar_faktur", { daftar: [], total: 0, status: {}, perlu_cek: [] });
    await json(page, "outlet_po_belum_difaktur", { baris: [] });
    await json(page, "outlet_opsi_faktur", { outlet, supplier: [], daftar_po: [], po: null,
      bahan: (panjang ? barangPanjang : barang).map((b) => ({ id: b.id, nama: b.nama, sku: b.sku,
        satuan: [{ id: b.id + "-s", nama: b.satuan, sku: null, faktor: 1, harga_luar: 1000, harga_ck: 1500, alasan_harga: null }] })) });
    await page.goto("/outlet/faktur-pembelian/");
    await page.locator("main header").getByRole("button", { name: "Buat dokumen", exact: true }).click();
    await page.getByRole("button", { name: "Atur Barang", exact: true }).click();
  } },
  { nama: "paket", judul: "Tambah produk", kataCari: "uji-pu-002", centang: "Pilih Es Teh Uji", buka: async (page, panjang) => {
    await bukaProduk(page, "produk-paket", "Buat produk paket", panjang);
    await langkah(page, "Isi paket");
    await page.getByRole("button", { name: "Tambah produk", exact: true }).click();
  } },
  { nama: "ekstra", judul: "Pilih kelompok ekstra", kataCari: "pedas satu", centang: "Pilih Level Pedas",
    terkunci: "Pilih Topping Uji", buka: async (page, panjang) => {
      await bukaProduk(page, "produk-utama", "Buat produk utama", panjang);
      await langkah(page, "Ekstra");
      await page.getByRole("button", { name: "Pilih kelompok ekstra", exact: true }).click();
    } },
  { nama: "resep-bahan", judul: "Tambah bahan", kataCari: "uji-bb-006", centang: "Pilih Minyak Goreng",
    tabelGeser: true, buka: async (page, panjang) => {
      await bukaProduk(page, "master-resep", "Buat master resep", panjang);
      await page.getByRole("button", { name: "Tambah bahan", exact: true }).click();
    } },
  { nama: "resep-master", judul: "Pilih master resep", kataCari: "uji-rs-001", centang: "Pilih Kuah Seblak Uji",
    pemicu: "Tambah master resep", terkunci: "Pilih Bumbu Dasar Uji", tabelGeser: true, buka: async (page, panjang) => {
      await bukaProduk(page, "produk-utama", "Buat produk utama", panjang);
      await langkah(page, "Harga dan resep");
      await page.getByRole("button", { name: "Tambah master resep", exact: true }).click();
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

  for (const uji of popup) {
    test(uji.nama + ": daftar panjang bergulir sampai baris terakhir", async ({ page }) => {
      await uji.buka(page, true);
      const dialog = page.getByRole("dialog", { name: uji.judul });
      const centang = dialog.getByRole("checkbox");
      await expect(centang).toHaveCount(banyak.length);
      await expect(centang.last()).not.toBeInViewport();
      const wadah = dialog.locator("[data-slot=table-container]");
      const gulir = await wadah.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
        return { cara: getComputedStyle(el).overflowY, jarak: el.scrollTop };
      });
      expect(gulir.cara).toMatch(/^(auto|scroll)$/);
      expect(gulir.jarak).toBeGreaterThan(100);
      await expect(centang.last()).toBeInViewport({ ratio: 1 });
      await expect(dialog.getByRole("columnheader").first()).toBeInViewport({ ratio: 1 });
      const terapkan = dialog.getByRole("button", { name: "Terapkan (0)", exact: true });
      await expect(terapkan).toBeInViewport({ ratio: 1 });
      const tabel = (await wadah.boundingBox())!;
      expect(tabel.y + tabel.height).toBeLessThanOrEqual((await terapkan.boundingBox())!.y);
      await centang.last().check();
      await expect(dialog.getByRole("button", { name: "Terapkan (1)", exact: true })).toBeVisible();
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
  const wadah = dialog.locator("[data-slot=table-container]");
  if (uji.tabelGeser && lebar < 640) {
    await wadah.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
    await expect(dialog.getByRole("checkbox").first()).toBeInViewport();
    await wadah.evaluate((el) => { el.scrollLeft = 0; });
  } else {
    const lebarTambah = await wadah.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(lebarTambah).toBeLessThanOrEqual(1);
  }
  if (uji.terkunci) await expect(dialog.getByRole("checkbox", { name: uji.terkunci })).toBeDisabled();

  const cari = dialog.getByRole("searchbox", { name: /^Cari/ });
  await cari.fill(uji.kataCari);
  await expect(dialog.getByRole("checkbox")).toHaveCount(1);
  await expect(dialog.getByRole("button", { name: "Terapkan (0)", exact: true })).toBeVisible();
  const centang = dialog.getByRole("checkbox", { name: uji.centang, exact: true });
  await centang.check();
  await cari.fill("");
  await expect(dialog.getByRole("button", { name: "Terapkan (1)", exact: true })).toBeVisible();
  if (uji.nama === "faktur") await expect(dialog.getByText("1 dipilih", { exact: true })).toBeVisible();
  if (uji.nama === "ekstra") {
    await cari.fill("tidak cocok");
    await dialog.getByRole("button", { name: "Hapus pencarian dan filter" }).click();
    await expect(centang).toBeChecked();
  }
  await dialog.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button", { name: uji.pemicu ?? uji.judul, exact: true }).click();
  await expect(centang).not.toBeChecked();
}
