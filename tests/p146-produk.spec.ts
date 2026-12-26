import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import type { DataProdukMuat } from "../apps/web/app/outlet/_bersama/data-produk";
import { storagePeran } from "./local-auth.mjs";

const folderQA = "docs/modul/outlet/qa-screenshot/p146-produk";

const dataProdukAwal: DataProdukMuat = {
  terhubung_bahan: true,
  sekarang_wib: "2026-12-26T09:00",
  outlets: [
    { id: "01", nama: "Loceret", status: "Buka" },
    { id: "02", nama: "Warujayeng", status: "Buka" },
    { id: "04", nama: "Pare", status: "Belum lengkap" },
  ],
  bahan: [
    {
      id: "bhn-1",
      sku: "OB-001",
      nama: "Bumbu Kuah Uji",
      status: "aktif",
      satuan: [
        { id: "sat-g", urutan: 1, satuan: "g", konversi_ke_dasar: 1, status: "aktif" },
        { id: "sat-kg", urutan: 2, satuan: "kg", konversi_ke_dasar: 1000, status: "aktif" },
      ],
      outlet_ids: ["01", "02", "04"],
      harga_modal: { "01": 100, "02": 150, "04": 120 },
    },
    {
      id: "bhn-2",
      sku: "OB-002",
      nama: "Kerupuk Khusus 02",
      status: "aktif",
      satuan: [{ id: "sat-k-g", urutan: 1, satuan: "g", konversi_ke_dasar: 1, status: "aktif" }],
      outlet_ids: ["02"],
      harga_modal: { "01": null, "02": 50, "04": null },
    },
  ],
  kategori: [{ id: "kat-1", nama: "Seblak", dipakai: 1 }],
  satuan: [{ id: "sat-p", nama: "Porsi", dipakai: 2 }],
  master_resep: [
    {
      id: "mr-1",
      status: "aktif",
      berlaku: {
        kode: "RS-001",
        nama: "Kuah Seblak Uji",
        hasil_jumlah: 2,
        satuan_id: "sat-p",
        satuan_nama: "Porsi",
        resep: { master: [], bahan: [{ bahan_id: "bhn-1", bahan_satuan_id: "sat-kg", jumlah: 0.1 }] },
      },
      draf: null,
      jadwal: null,
      riwayat: [],
    },
  ],
  ekstra: [
    {
      id: "ek-1",
      status: "aktif",
      berlaku: {
        nama: "Level Pedas",
        wajib: true,
        beberapa: false,
        jual_semua: true,
        outlet_ids: [],
        pilihan: [
          {
            id: "pil-1",
            nama: "Level 1",
            tipe: "baru",
            harga: { kasir: 0, grabfood: null, gofood: null, shopeefood: null, qpon: null, tiktok: null },
            resep: { master: [], bahan: [] },
          },
        ],
      },
      draf: null,
      jadwal: null,
      riwayat: [],
    },
  ],
  utama: [
    {
      id: "pu-1",
      tampil: true,
      terjual: false,
      berlaku: {
        sku: "PU-001",
        nama: "Seblak Ori Uji",
        deskripsi: "Produk uji",
        foto_path: null,
        kategori_id: "kat-1",
        kategori_nama: "Seblak",
        satuan_id: "sat-p",
        satuan_nama: "Porsi",
        harga: { kasir: 12000, grabfood: null, gofood: 0, shopeefood: null, qpon: null, tiktok: null },
        favorit: true,
        jual_semua: true,
        outlet_ids: [],
        ekstra_ids: ["ek-1"],
        resep: { master: [{ id: "mr-1", jumlah: 1 }], bahan: [] },
      },
      draf: null,
      jadwal: {
        waktu: "2027-01-01T10:00",
        gagal: null,
        versi: {
          sku: "PU-001",
          nama: "Seblak Ori Uji",
          deskripsi: "Produk uji",
          foto_path: null,
          kategori_id: "kat-1",
          kategori_nama: "Seblak",
          satuan_id: "sat-p",
          satuan_nama: "Porsi",
          harga: { kasir: 13000, grabfood: null, gofood: 0, shopeefood: null, qpon: null, tiktok: null },
          favorit: true,
          jual_semua: true,
          outlet_ids: [],
          ekstra_ids: ["ek-1"],
          resep: { master: [{ id: "mr-1", jumlah: 1 }], bahan: [] },
        },
      },
      riwayat: [],
    },
  ],
  paket: [
    {
      id: "pk-1",
      tampil: true,
      terjual: false,
      berlaku: {
        sku: "PP-001",
        nama: "Paket Hemat Uji",
        deskripsi: "Paket uji",
        foto_path: null,
        kategori_id: "kat-1",
        kategori_nama: "Seblak",
        harga: { kasir: 22000, grabfood: null, gofood: null, shopeefood: null, qpon: null, tiktok: null },
        favorit: false,
        jual_semua: true,
        outlet_ids: [],
        isi: [{ produk_utama_id: "pu-1", jumlah: 2 }],
      },
      draf: null,
      jadwal: null,
      riwayat: [],
    },
  ],
};

async function siapkanMockProduk(page: Page, peran?: string) {
  if (peran) {
    await page.route("**/rest/v1/rpc/peran_saya", (route) => route.fulfill({ json: peran }));
  }
  await page.route("**/rest/v1/rpc/outlet_pilihan", (route) =>
    route.fulfill({
      json: {
        mode: peran === "crew" ? "terkunci" : "semua",
        outlet_id: peran === "crew" ? "02" : null,
        pilihan: dataProdukAwal.outlets,
      },
    }),
  );
  await page.route("**/rest/v1/rpc/outlet_produk_muat", (route) =>
    route.fulfill({ json: dataProdukAwal }),
  );
}

async function cekTidakMeluber(page: Page) {
  const selisih = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(selisih).toBeLessThanOrEqual(1);
}

test.describe("P146 Produk · Owner", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  for (const tema of ["terang", "gelap"] as const) {
    test(`daftar dan form Produk Utama, HPP/margin, dan tangkapan layar · ${tema}`, async ({ page }) => {
      await page.addInitScript((gelap) => localStorage.setItem("ssn-theme", gelap ? "dark" : "light"), tema === "gelap");
      await siapkanMockProduk(page);
      await mkdir(folderQA, { recursive: true });
      const lebar = page.viewportSize()!.width;

      await page.goto("/outlet/produk-utama/");
      await expect(page.getByRole("heading", { name: "Produk Utama", exact: true })).toBeVisible();
      const tabel = page.getByRole("table", { name: "Produk Utama" });
      await expect(tabel).toContainText("Seblak Ori Uji");
      await expect(tabel).toContainText("Rp5.000 – Rp7.500");
      await cekTidakMeluber(page);
      await page.screenshot({ path: `${folderQA}/produk-utama-${lebar}-${tema}.png`, fullPage: true, animations: "disabled" });

      await tabel.getByRole("button", { name: "Ubah Seblak Ori Uji", exact: true }).click();
      if (lebar >= 1000) {
        await expect(page.getByText("Margin kotor", { exact: true })).toBeVisible();
      }
      await expect(page.getByText("Rp5.000 – Rp7.500").filter({ visible: true }).first()).toBeVisible();
      await cekTidakMeluber(page);
      await page.screenshot({ path: `${folderQA}/produk-utama-form-${lebar}-${tema}.png`, fullPage: true, animations: "disabled" });
    });
  }

  test("menu Master Resep menampilkan pilihan outlet navbar dan modal bahan", async ({ page }) => {
    await siapkanMockProduk(page);
    await page.goto("/outlet/master-resep/");
    await expect(page.getByRole("heading", { name: "Master Resep", exact: true })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Pilih outlet", exact: true })).toBeVisible();
    const tabel = page.getByRole("table", { name: "Master Resep" });
    await expect(tabel).toContainText("Kuah Seblak Uji");
    await expect(tabel).toContainText("Rp10.000 – Rp15.000");
    await cekTidakMeluber(page);
  });

  test("draf baru tetap terbuka sesudah jadwal gagal dan outlet lama dibuang dari kiriman", async ({ page }) => {
    await siapkanMockProduk(page);
    const data = structuredClone(dataProdukAwal);
    const item = data.utama[0]!;
    item.berlaku.jual_semua = false;
    item.berlaku.outlet_ids = ["01", "05", "hilang"];
    item.jadwal = {
      ...item.jadwal!,
      gagal: "Pilih minimal satu outlet.",
      versi: { ...item.jadwal!.versi, nama: "Nama jadwal gagal" },
    };
    await page.route("**/rest/v1/rpc/outlet_produk_muat", (route) => route.fulfill({ json: data }));
    await page.route("**/rest/v1/rpc/outlet_produk_simpan", async (route) => {
      const { data: kiriman } = route.request().postDataJSON();
      expect(kiriman.mode).toBe("simpan");
      expect(kiriman.versi.outlet_ids).toEqual(["01"]);
      item.draf = kiriman.versi;
      await route.fulfill({ json: { id: item.id } });
    });
    const ubah = () => page.getByRole("button", { name: "Ubah Seblak Ori Uji", exact: true }).click();
    const nama = page.getByRole("textbox", { name: "Nama produk" });

    await page.goto("/outlet/produk-utama/");
    await ubah();
    await expect(nama).toHaveValue("Seblak Ori Uji");
    await nama.fill("Nama draf koreksi");
    for (let i = 0; i < 4; i++) {
      await page.getByRole("button", { name: "Lanjut", exact: true }).click();
    }
    await page.getByRole("button", { name: "Tampilkan", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Tampilkan Nama draf koreksi?" });
    await dialog.getByText("Simpan tanpa ditampilkan", { exact: true }).click();
    await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(page.getByText("Nama draf koreksi disimpan tanpa ditampilkan.")).toBeVisible();
    await page.reload();
    await ubah();
    await expect(nama).toHaveValue("Nama draf koreksi");
  });

  test("menu Produk Ekstra dan Produk Paket merender daftar dengan HPP terhitung", async ({ page }) => {
    await siapkanMockProduk(page);
    await page.goto("/outlet/produk-ekstra/");
    await expect(page.getByRole("heading", { name: "Produk Ekstra", exact: true })).toBeVisible();
    await expect(page.getByRole("table", { name: "Produk Ekstra" })).toContainText("Level Pedas");
    await cekTidakMeluber(page);

    await page.goto("/outlet/produk-paket/");
    await expect(page.getByRole("heading", { name: "Produk Paket", exact: true })).toBeVisible();
    await expect(page.getByRole("table", { name: "Produk Paket" })).toContainText("Rp10.000 – Rp15.000");
    await cekTidakMeluber(page);
  });
});

test.describe("P146 Produk · Purchasing lihat saja", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("purchasing")) });

  test("Purchasing dapat melihat produk tetapi tombol ubah disembunyikan", async ({ page }) => {
    await siapkanMockProduk(page, "purchasing");
    await page.goto("/outlet/produk-utama/");
    await expect(page.getByRole("table", { name: "Produk Utama" })).toContainText("Seblak Ori Uji");
    await expect(page.getByRole("button", { name: "Buat produk utama", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Ubah Seblak Ori Uji", exact: true })).toHaveCount(0);
  });
});

test.describe("P146 Produk · Crew ditolak", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("Crew tidak bisa mengakses halaman Produk Utama", async ({ page }) => {
    await siapkanMockProduk(page, "crew");
    await page.route("**/rest/v1/rpc/hrd_team_outlet", (route) => route.fulfill({ json: true }));
    await page.goto("/outlet/produk-utama/");
    await expect(page.getByRole("heading", { name: "Produk Utama", exact: true })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu", exact: true })).toBeVisible();
  });
});

