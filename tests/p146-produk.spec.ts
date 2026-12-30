import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { DataProdukMuat } from "../apps/web/app/outlet/_bersama/data-produk";
import { storagePeran } from "./local-auth.mjs";

const folderQA = process.env.P146_QA_DIR ?? "docs/modul/outlet/qa-screenshot/p146-produk";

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

async function aksiProduk(page: Page, aksi: "Ubah" | "Hapus", nama: string) {
  const menu = page.getByRole("button", { name: `Aksi ${nama}`, exact: true });
  const langsung = page.getByRole("button", { name: `${aksi} ${nama}`, exact: true });
  await expect(menu.or(langsung)).toBeVisible();
  if (await menu.isVisible()) {
    await menu.click();
    await page.getByRole("menuitem", { name: aksi, exact: true }).click();
  } else {
    await langsung.click();
  }
}

async function buktiP171(page: Page, ...nomor: number[]) {
  const folder = process.env.P171_QA_DIR;
  if (!folder || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folder, { recursive: true });
  const lebar = page.viewportSize()!.width;
  for (const n of nomor) await page.screenshot({ path: `${folder}/${n}-${lebar}.png`, animations: "disabled" });
}

async function buktiBug99(page: Page, nama: string, tema: "terang" | "gelap") {
  const folder = process.env.BUG99_QA_DIR;
  if (!folder || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folder, { recursive: true });
  const lebar = page.viewportSize()!.width;
  await page.screenshot({ path: `${folder}/${nama}-${lebar}-${tema}.png`, fullPage: true, animations: "disabled" });
}

async function tempelKeInput(input: Locator, teks: string) {
  await input.focus();
  await input.evaluate((el, data) => {
    const dt = new DataTransfer();
    dt.setData("text/plain", data);
    el.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: dt }));
  }, teks);
}

async function cekTataLetakHargaSaluran(
  page: Page,
  { namaTabel, denganNamaPilihan = false }: { namaTabel: string; denganNamaPilihan?: boolean },
) {
  const lebar = page.viewportSize()!.width;
  const kasir = page.getByRole("textbox", { name: /Harga Kasir/ });
  const sakelar = page.getByRole("switch", { name: "Harga saluran", exact: true });
  const labelSakelar = page.locator("label", { hasText: /^Harga saluran$/ });
  const tabel = page.getByRole("table", { name: namaTabel, exact: true });

  await expect(tabel).toBeVisible();
  await expect(tabel.getByRole("columnheader", { name: "Saluran", exact: true })).toBeVisible();
  await expect(tabel.getByRole("columnheader", { name: "Harga", exact: true })).toBeVisible();
  await expect(tabel.locator("tbody tr")).toHaveCount(5);

  const [kasirEl, sakelarEl, labelEl, tabelEl] = await Promise.all([
    kasir.elementHandle(),
    sakelar.elementHandle(),
    labelSakelar.elementHandle(),
    tabel.elementHandle(),
  ]);
  const namaEl = denganNamaPilihan
    ? await page.getByRole("textbox", { name: "Nama pilihan" }).elementHandle()
    : null;
  const { kasirBox, sakelarBox, labelBox, tabelBox, namaBox } = await page.evaluate(
    ([k, s, l, t, n]) => {
      const r = (el: Element | null) => {
        if (!el) return null;
        const b = el.getBoundingClientRect();
        return { x: b.x, y: b.y, width: b.width, height: b.height };
      };
      return { kasirBox: r(k)!, sakelarBox: r(s)!, labelBox: r(l)!, tabelBox: r(t)!, namaBox: r(n) };
    },
    [kasirEl, sakelarEl, labelEl, tabelEl, namaEl],
  );

  expect(kasirBox.height).toBe(36);
  expect(sakelarBox.height).toBe(36);
  expect(labelBox.x).toBeGreaterThanOrEqual(sakelarBox.x + sakelarBox.width - 1);
  expect(labelBox.x - (sakelarBox.x + sakelarBox.width)).toBeLessThanOrEqual(20);

  const rpKasir = kasir.locator("..").getByText("Rp", { exact: true });
  await expect(rpKasir).toBeVisible();
  expect(await kasir.evaluate((el) => (el as HTMLInputElement).validity.valid)).toBe(true);

  if (lebar >= 1000) {
    expect(Math.abs(kasirBox.y - sakelarBox.y)).toBeLessThanOrEqual(4);
    expect(tabelBox.y).toBeGreaterThanOrEqual(kasirBox.y + kasirBox.height - 1);
    if (denganNamaPilihan && namaBox) {
      expect(namaBox.width).toBeGreaterThanOrEqual(150);
      expect(namaBox.x + namaBox.width).toBeLessThanOrEqual(kasirBox.x + 1);
      expect(kasirBox.x + kasirBox.width).toBeLessThanOrEqual(sakelarBox.x + 1);
    }
  } else {
    expect(sakelarBox.y).toBeGreaterThanOrEqual(kasirBox.y + kasirBox.height - 1);
    expect(tabelBox.y).toBeGreaterThanOrEqual(sakelarBox.y + sakelarBox.height - 1);
    if (denganNamaPilihan && namaBox) {
      expect(kasirBox.y).toBeGreaterThanOrEqual(namaBox.y + namaBox.height - 1);
    }
  }

  for (const kanal of ["GrabFood", "GoFood", "ShopeeFood", "QPON", "TikTok"]) {
    const baris = tabel.getByRole("row").filter({ hasText: kanal });
    const input = baris.getByRole("textbox", { name: `Harga ${kanal}`, exact: true });
    const rp = baris.getByText("Rp", { exact: true });
    await expect(input).toHaveAttribute("placeholder", "Ikuti Kasir");
    await expect(rp).toBeVisible();
    expect(await input.evaluate((el) => (el as HTMLInputElement).validity.valid)).toBe(true);
    const rpBox = (await rp.boundingBox())!;
    const inputBox = (await input.boundingBox())!;
    const padKiri = await input.evaluate((el) => parseFloat(getComputedStyle(el).paddingLeft));
    expect(rpBox.x + rpBox.width).toBeLessThanOrEqual(inputBox.x + padKiri + 1);
  }

  await cekTidakMeluber(page);
}

function langkahProduk(page: Page, judul: string) {
  return page.getByRole("list", { name: "Bagian formulir" }).getByRole("button", { name: new RegExp(`^Buka ${judul},`) });
}

async function cekTinggiHarga(page: Page) {
  const harga = page.getByRole("textbox", { name: /Harga Kasir/ });
  const saluran = page.getByRole("switch", { name: "Harga saluran", exact: true });
  expect((await harga.boundingBox())?.height).toBe(36);
  expect((await saluran.boundingBox())?.height).toBe(36);
}

async function cekAturKategori(page: Page, nomor: number) {
  await page.locator("#kategori-produk-outlet").click();
  await page.getByRole("combobox", { name: "Cari Kategori", exact: true }).fill("Tidak cocok");
  await page.getByRole("option", { name: "Atur kategori…" }).click();
  const dialog = page.getByRole("dialog", { name: "Atur Kategori" });
  await expect(dialog).toContainText("Kategori untuk Produk Utama dan Produk Paket.");
  await buktiP171(page, nomor);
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

      await aksiProduk(page, "Ubah", "Seblak Ori Uji");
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
    await expect(page.getByRole("button", { name: /^Pilih outlet(?::|$)/ })).toBeVisible();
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
    const ubah = () => aksiProduk(page, "Ubah", "Seblak Ori Uji");
    const nama = page.getByRole("textbox", { name: "Nama produk" });

    await page.goto("/outlet/produk-utama/");
    await ubah();
    await expect(nama).toHaveValue("Seblak Ori Uji");
    await nama.fill("Nama draf koreksi");
    for (let i = 0; i < 4; i++) {
      await page.getByRole("button", { name: /^(Lanjut|Lewati)$/ }).click();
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

  test("P171-A: Master Resep memilih banyak bahan dan menjelaskan pemakai", async ({ page }) => {
    await siapkanMockProduk(page);
    await page.goto("/outlet/master-resep/");
    await aksiProduk(page, "Hapus", "Kuah Seblak Uji");
    const hapus = page.getByRole("alertdialog");
    await expect(hapus).toContainText("Seblak Ori Uji");
    await expect(hapus.getByRole("button", { name: "Hapus", exact: true })).toHaveCount(0);
    await buktiP171(page, 12);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Buat master resep" }).click();
    await expect(page.getByRole("table", { name: "Bahan resep" })).toBeVisible();
    await buktiP171(page, 42);
    await page.getByRole("button", { name: "Tambah bahan", exact: true }).click();
    const pilih = page.getByRole("dialog", { name: "Tambah bahan" });
    await expect(pilih.getByRole("searchbox", { name: "Cari bahan" })).toBeVisible();
    await pilih.getByRole("checkbox", { name: "Pilih Bumbu Kuah Uji" }).click();
    await pilih.getByRole("checkbox", { name: "Pilih Kerupuk Khusus 02" }).click();
    await buktiP171(page, 10);
    await pilih.getByRole("button", { name: "Terapkan (2)" }).click();
    await expect(page.getByRole("table", { name: "Bahan resep" }).getByRole("row")).toHaveCount(3);
    await page.getByRole("button", { name: "Tambah bahan", exact: true }).click();
    await expect(pilih.getByRole("checkbox", { name: "Pilih Bumbu Kuah Uji" })).toBeChecked();

    await page.goto("/outlet/master-resep/");
    await aksiProduk(page, "Ubah", "Kuah Seblak Uji");
    const takaran = page.getByRole("textbox", { name: "Takaran Bumbu Kuah Uji" });
    await takaran.clear();
    await takaran.pressSequentially("0,2");
    await expect(takaran).toHaveValue("0,2");
    await page.getByRole("button", { name: "Terapkan", exact: true }).click();
    const dampak = page.getByRole("dialog").getByRole("row").filter({ hasText: "Seblak Ori Uji" });
    await expect(dampak).toContainText("Rp5.000 – Rp7.500");
    await expect(dampak).toContainText("Rp10.000 – Rp15.000");
    await buktiP171(page, 43);
  });

  test("P171-A: Ekstra kosong, validasi pilihan, kesiapan outlet, dan salin", async ({ page }) => {
    await siapkanMockProduk(page);
    await page.goto("/outlet/produk-ekstra/");
    await expect(page.getByRole("columnheader", { name: "Dipasang di" })).toBeVisible();
    await buktiP171(page, 70);
    await aksiProduk(page, "Hapus", "Level Pedas");
    await expect(page.getByRole("alertdialog")).toContainText("Seblak Ori Uji");
    await buktiP171(page, 18);
    await page.keyboard.press("Escape");
    await aksiProduk(page, "Ubah", "Level Pedas");
    await page.getByRole("textbox", { name: "Nama kelompok" }).fill("Kelompok uji berubah");
    const salin = page.getByRole("button", { name: "Salin kelompok" });
    if (await salin.isVisible()) await salin.click();
    else {
      await page.getByRole("button", { name: "Lainnya" }).click();
      await page.getByRole("menuitem", { name: "Salin kelompok" }).click();
    }
    await expect(page.getByRole("alertdialog", { name: "Buang perubahan?" })).toBeVisible();
    await buktiP171(page, 33);

    await page.goto("/outlet/produk-ekstra/");
    await page.getByRole("button", { name: "Buat produk ekstra" }).click();
    await expect(page.getByText(/Belum ada pilihan\. Tambahkan/)).toBeVisible();
    await buktiP171(page, 13);
    await page.getByRole("button", { name: "Lanjut", exact: true }).click();
    const nama = page.getByRole("textbox", { name: "Nama kelompok" });
    await expect(nama).toBeFocused();
    await buktiP171(page, 28);
    await nama.fill("Kelompok uji inventori");
    await page.getByRole("button", { name: "Tambah pilihan" }).click();
    await page.getByRole("radio", { name: "Pilih dari inventori", exact: true }).click();
    await page.getByRole("textbox", { name: "Nama pilihan" }).fill("Kerupuk pilihan");
    await page.getByRole("textbox", { name: /Harga Kasir/ }).fill("1000");
    await cekTinggiHarga(page);
    await buktiP171(page, 45);
    await page.getByRole("button", { name: "Lanjut", exact: true }).click();
    await expect(page.locator("#pesan-produk")).toContainText("Tambahkan minimal satu bahan");
    await buktiP171(page, 16);
    await page.getByRole("button", { name: "Tambah master resep" }).click();
    await expect(page.getByRole("dialog", { name: "Pilih master resep" })).toBeVisible();
    await buktiP171(page, 15);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Tambah bahan", exact: true }).click();
    const pilih = page.getByRole("dialog", { name: "Tambah bahan" });
    await pilih.getByRole("checkbox", { name: "Pilih Kerupuk Khusus 02" }).click();
    await buktiP171(page, 14);
    await pilih.getByRole("button", { name: "Terapkan (1)" }).click();
    await buktiP171(page, 44);
    await langkahProduk(page, "Pilih Outlet").click();
    await expect(page.getByRole("row", { name: /01 Loceret/ })).toContainText("Kerupuk Khusus 02");
    await buktiP171(page, 17);
    await langkahProduk(page, "Periksa dan tampilkan").click();
    await expect(page.getByRole("switch", { name: "Tampil di kasir" })).toHaveCount(0);
    await page.getByRole("button", { name: "Terbitkan", exact: true }).click();
    const terbit = page.getByRole("dialog");
    await expect(terbit).toContainText("Kerupuk Khusus 02");
    await expect(terbit.getByRole("radio", { name: /Terbitkan sekarang/ })).toBeDisabled();
  });

  test("P171-A: Produk Utama menguji langkah, resep, tinggi harga dan dua popup jadwal", async ({ page }) => {
    await siapkanMockProduk(page);
    await page.goto("/outlet/produk-utama/");
    if (page.viewportSize()!.width === 360) {
      await page.getByRole("button", { name: "Aksi Seblak Ori Uji" }).click();
      await expect(page.getByRole("menuitem", { name: "Ubah" })).toBeVisible();
      await buktiP171(page, 57);
      await page.keyboard.press("Escape");
    } else await buktiP171(page, 57);
    await aksiProduk(page, "Hapus", "Seblak Ori Uji");
    await expect(page.getByRole("alertdialog")).toContainText("Paket Hemat Uji");
    await buktiP171(page, 23);
    await page.keyboard.press("Escape");
    await aksiProduk(page, "Ubah", "Seblak Ori Uji");
    await page.locator("[data-label-terbit]").click();
    await expect(page.getByRole("dialog")).toContainText("Yang akan berubah");
    await expect(page.getByRole("dialog")).toContainText("Rp13.000");
    await page.keyboard.press("Escape");
    await expect(langkahProduk(page, "Harga dan resep")).toHaveAccessibleName(/Harga dan resep, Selesai/);
    await buktiP171(page, 51);
    await langkahProduk(page, "Harga dan resep").click();
    await cekTinggiHarga(page);
    await expect(page.getByText("Harga modal per outlet", { exact: true })).toBeVisible();
    await buktiP171(page, 46, 47);
    await page.getByRole("button", { name: "Tambah master resep" }).click();
    await expect(page.getByRole("dialog")).toContainText("Kuah Seblak Uji");
    await buktiP171(page, 21);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Tambah bahan", exact: true }).click();
    const pilih = page.getByRole("dialog", { name: "Tambah bahan" });
    await pilih.getByRole("checkbox", { name: "Pilih Kerupuk Khusus 02" }).click();
    await buktiP171(page, 20);
    await pilih.getByRole("button", { name: "Terapkan (1)" }).click();
    await langkahProduk(page, "Pilih Outlet").click();
    await expect(page.getByRole("row", { name: /01 Loceret/ })).toContainText("Kerupuk Khusus 02");
    await buktiP171(page, 22);
    await langkahProduk(page, "Informasi").click();
    await cekAturKategori(page, 75);

    const data = structuredClone(dataProdukAwal);
    data.utama[0]!.tampil = false;
    await page.route("**/rest/v1/rpc/outlet_produk_muat", (route) => route.fulfill({ json: data }));
    await page.goto("/outlet/produk-utama/");
    await aksiProduk(page, "Ubah", "Seblak Ori Uji");
    await page.locator("[data-label-terbit]").click();
    await expect(page.getByRole("dialog")).toContainText("Produk rilis");

    await page.goto("/outlet/produk-utama/");
    await page.getByRole("button", { name: "Buat produk utama" }).click();
    await page.getByRole("button", { name: "Lanjut", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Nama produk" })).toBeFocused();
    await buktiP171(page, 29);
  });

  test("P171-A: Produk Paket memisahkan isi dan harga dalam lima langkah", async ({ page }) => {
    await siapkanMockProduk(page);
    await page.goto("/outlet/produk-paket/");
    if (page.viewportSize()!.width === 360) {
      await page.getByRole("button", { name: "Aksi Paket Hemat Uji" }).click();
      await expect(page.getByRole("menuitem", { name: "Hapus" })).toBeVisible();
      await buktiP171(page, 58);
      await page.keyboard.press("Escape");
    } else await buktiP171(page, 58);
    await page.getByRole("button", { name: "Buat produk paket" }).click();
    await expect(page.getByRole("list", { name: "Bagian formulir" }).getByRole("button")).toHaveCount(5);
    await expect(page.getByRole("textbox", { name: "Deskripsi" })).toBeVisible();
    await buktiP171(page, 25);
    await langkahProduk(page, "Isi paket").click();
    await buktiP171(page, 24);
    await langkahProduk(page, "Informasi").click();
    await page.getByRole("button", { name: "Lanjut", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Nama paket" })).toBeFocused();
    await buktiP171(page, 30);
    await cekAturKategori(page, 76);

    const data = structuredClone(dataProdukAwal);
    data.utama[0]!.berlaku.resep.bahan.push({ bahan_id: "bhn-2", bahan_satuan_id: "sat-k-g", jumlah: 1 });
    await page.route("**/rest/v1/rpc/outlet_produk_muat", (route) => route.fulfill({ json: data }));
    await page.goto("/outlet/produk-paket/");
    await aksiProduk(page, "Ubah", "Paket Hemat Uji");
    await langkahProduk(page, "Isi paket").click();
    await expect(page.locator("[data-langkah]")).toBeFocused();
    const isi = page.getByRole("table", { name: "Isi paket" });
    const jumlah = isi.getByRole("textbox");
    if (page.viewportSize()!.width === 360) expect((await jumlah.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await buktiP171(page, 50);
    await jumlah.clear();
    await expect(jumlah).toHaveValue("");
    await page.getByRole("button", { name: "Lanjut", exact: true }).click();
    await expect(page.locator("#pesan-produk")).toContainText("Jumlah harus berupa bilangan bulat minimal 1.");
    await buktiP171(page, 26);
    await jumlah.fill("2");
    await page.getByRole("button", { name: "Lanjut", exact: true }).click();
    await cekTinggiHarga(page);
    await expect(page.getByText("Total harga satuan", { exact: true })).toBeVisible();
    await buktiP171(page, 48, 49);
    await langkahProduk(page, "Pilih Outlet").click();
    await expect(page.getByRole("row", { name: /01 Loceret/ })).toContainText("Kerupuk Khusus 02");
    await buktiP171(page, 27);
  });

  test("P171-A: isi Paket yang dihapus dan ditambah lagi kembali ke jumlah 1", async ({ page }) => {
    await siapkanMockProduk(page);
    await page.goto("/outlet/produk-paket/");
    await aksiProduk(page, "Ubah", "Paket Hemat Uji");
    await langkahProduk(page, "Isi paket").click();
    await expect(page.locator("[data-langkah]")).toBeFocused();
    const jumlah = page.getByRole("table", { name: "Isi paket" }).getByRole("textbox");
    const tambah = page.getByRole("button", { name: "Tambah produk", exact: true });
    const popup = page.getByRole("dialog", { name: "Tambah produk" });
    const pilih = popup.getByRole("checkbox", { name: "Pilih Seblak Ori Uji" });
    for (const cara of ["tombol hapus", "popup"] as const) {
      await jumlah.fill("5");
      await expect(jumlah).toHaveValue("5");
      if (cara === "tombol hapus") {
        await page.getByRole("button", { name: "Hapus Seblak Ori Uji", exact: true }).click();
      } else {
        await tambah.click();
        await pilih.click();
        await popup.getByRole("button", { name: "Terapkan (0)", exact: true }).click();
      }
      await expect(jumlah).toHaveCount(0);
      await tambah.click();
      await pilih.click();
      await popup.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
      await expect(jumlah).toHaveValue("1");
    }
    await page.route("**/rest/v1/rpc/outlet_produk_simpan", async (route) => {
      const { data } = route.request().postDataJSON();
      expect(data.versi.isi).toEqual([{ produk_utama_id: "pu-1", jumlah: 1 }]);
      await route.fulfill({ json: { id: "pk-1" } });
    });
    await page.getByRole("button", { name: "Tampilkan", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Tampilkan sekarang", exact: true }).click();
    await expect(page.getByText("Paket Hemat Uji ditampilkan.")).toBeVisible();
  });

  test("P171-A: status Ekstra mengikuti produk pemakai dan galat daftar tetap di tabel", async ({ page }) => {
    await siapkanMockProduk(page);
    const data = structuredClone(dataProdukAwal);
    data.ekstra.push({ ...structuredClone(data.ekstra[0]!), id: "ek-lepas", berlaku: { ...data.ekstra[0]!.berlaku, nama: "Kelompok tanpa pemakai" } });
    let galat = false;
    await page.route("**/rest/v1/rpc/outlet_produk_muat", (route) =>
      galat ? route.fulfill({ status: 500, json: { message: "Gagal memuat data uji" } }) : route.fulfill({ json: data }),
    );
    await page.goto("/outlet/produk-ekstra/");
    await expect(page.getByRole("row").filter({ hasText: "Level Pedas" }).getByText("Tampil", { exact: true })).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: "Kelompok tanpa pemakai" }).getByText("Tidak tampil", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Filter Status", exact: true }).click();
    await page.getByRole("option", { name: "Tidak tampil", exact: true }).click();
    await expect(page.getByRole("row").filter({ hasText: "Level Pedas" })).toHaveCount(0);
    await expect(page.getByRole("row").filter({ hasText: "Kelompok tanpa pemakai" })).toHaveCount(1);

    data.utama[0]!.berlaku.jual_semua = false;
    data.utama[0]!.berlaku.outlet_ids = ["01"];
    data.paket[0]!.berlaku.jual_semua = false;
    data.paket[0]!.berlaku.outlet_ids = ["01"];
    const daftar = [
      ["master-resep", "Master Resep", 73],
      ["produk-ekstra", "Produk Ekstra", 74],
      ["produk-utama", "Produk Utama", 53],
      ["produk-paket", "Produk Paket", 54],
    ] as const;
    for (const [slug, judul, nomor] of daftar) {
      galat = true;
      await page.goto(`/outlet/${slug}/`);
      const tabel = page.getByRole("table", { name: judul });
      await expect(tabel).toContainText(`Data ${judul.toLowerCase()} gagal dimuat.`);
      await expect(tabel.getByRole("button", { name: "Coba lagi" })).toBeInViewport({ ratio: 1 });
      await buktiP171(page, nomor);
      if (slug === "produk-utama" || slug === "produk-paket") {
        galat = false;
        await page.reload();
        await expect(tabel.getByRole("row").nth(1)).toContainText("1 outlet");
        await page.getByRole("button", { name: "Pilih outlet" }).click();
        await page.getByRole("option", { name: /Warujayeng/ }).click();
        await expect(tabel).toContainText(/Belum ada produk (utama|paket) di 02 Warujayeng/i);
        await buktiP171(page, slug === "produk-utama" ? 71 : 72);
        await page.getByRole("button", { name: "Pilih outlet" }).click();
        await page.getByRole("combobox", { name: /^Cari outlet$/i }).fill("semua");
        await page.getByRole("option", { name: /Semua Outlet/i }).click();
      }
    }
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

test.describe("BUG-99 Harga Saluran tiga form · Owner", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  for (const tema of ["terang", "gelap"] as const) {
    test(`tata letak Harga Saluran pada Produk Utama, Paket, dan Ekstra · ${tema}`, async ({ page }) => {
      await page.addInitScript((gelap) => localStorage.setItem("ssn-theme", gelap ? "dark" : "light"), tema === "gelap");
      await siapkanMockProduk(page);
      const data = structuredClone(dataProdukAwal);
      data.utama[0]!.berlaku.harga_saluran_aktif = true;
      data.utama[0]!.berlaku.harga = { kasir: 12000, grabfood: null, gofood: 0, shopeefood: null, qpon: null, tiktok: 25000 };
      data.utama[0]!.jadwal = null;
      data.paket[0]!.berlaku.harga_saluran_aktif = true;
      data.paket[0]!.berlaku.harga = { kasir: 22000, grabfood: 26000, gofood: 0, shopeefood: null, qpon: null, tiktok: null };
      data.ekstra[0]!.berlaku.pilihan[0]!.harga_saluran_aktif = true;
      data.ekstra[0]!.berlaku.pilihan[0]!.harga = { kasir: 4000, grabfood: 5000, gofood: 0, shopeefood: null, qpon: null, tiktok: null };
      await page.route("**/rest/v1/rpc/outlet_produk_muat", (route) => route.fulfill({ json: data }));

      await page.goto("/outlet/produk-utama/");
      await aksiProduk(page, "Ubah", "Seblak Ori Uji");
      await langkahProduk(page, "Harga dan resep").click();
      await cekTataLetakHargaSaluran(page, { namaTabel: "Harga saluran Produk Utama" });
      await buktiBug99(page, "produk-utama", tema);

      await page.goto("/outlet/produk-paket/");
      await aksiProduk(page, "Ubah", "Paket Hemat Uji");
      await langkahProduk(page, "Harga").click();
      await cekTataLetakHargaSaluran(page, { namaTabel: "Harga saluran Produk Paket" });
      await buktiBug99(page, "produk-paket", tema);

      await page.goto("/outlet/produk-ekstra/");
      await aksiProduk(page, "Ubah", "Level Pedas");
      await page.getByRole("button", { name: /Level 1/ }).click();
      await cekTataLetakHargaSaluran(page, { namaTabel: "Harga saluran Level 1", denganNamaPilihan: true });
      await page.getByRole("textbox", { name: "Nama pilihan" }).evaluate((el) => el.scrollIntoView({ block: "start" }));
      await buktiBug99(page, "produk-ekstra", tema);
    });
  }

  test("Off menyembunyikan tabel; kosong, 0, isi ulang, Batal, dan simpan tetap konsisten", async ({ page }) => {
    await siapkanMockProduk(page);
    const data = structuredClone(dataProdukAwal);
    data.utama[0]!.jadwal = null;
    data.utama[0]!.berlaku.harga_saluran_aktif = true;
    data.utama[0]!.berlaku.harga = { kasir: 12000, grabfood: 18000, gofood: 0, shopeefood: null, qpon: null, tiktok: null };
    let kirimanTerakhir: Record<string, unknown> | null = null;
    await page.route("**/rest/v1/rpc/outlet_produk_muat", (route) => route.fulfill({ json: data }));
    await page.route("**/rest/v1/rpc/outlet_produk_simpan", async (route) => {
      kirimanTerakhir = route.request().postDataJSON().data;
      await route.fulfill({ json: { id: "pu-1" } });
    });

    await page.goto("/outlet/produk-utama/");
    await aksiProduk(page, "Ubah", "Seblak Ori Uji");
    await langkahProduk(page, "Harga dan resep").click();

    const sakelar = page.getByRole("switch", { name: "Harga saluran", exact: true });
    const tabel = page.getByRole("table", { name: "Harga saluran Produk Utama", exact: true });
    const grab = tabel.getByRole("textbox", { name: "Harga GrabFood", exact: true });
    const gofood = tabel.getByRole("textbox", { name: "Harga GoFood", exact: true });
    const shopee = tabel.getByRole("textbox", { name: "Harga ShopeeFood", exact: true });
    const peringatan = page.getByText(/Harga jual di bawah harga modal/);

    await expect(tabel).toBeVisible();
    await expect(peringatan).toBeVisible();
    await expect(grab).toHaveValue("18.000");
    await expect(gofood).toHaveValue("0");
    await expect(shopee).toHaveValue("");

    // Off menyembunyikan tabel dan memakai Harga Kasir
    await sakelar.click();
    await expect(tabel).toHaveCount(0);
    await expect(peringatan).toHaveCount(0);

    // On memunculkan kembali nilai sebelumnya
    await sakelar.click();
    await expect(grab).toHaveValue("18.000");
    await expect(gofood).toHaveValue("0");

    // Ubah: kosong, 0, dan isi ulang lalu uji Batal membuang perubahan
    await grab.clear();
    await shopee.fill("28000");
    await shopee.blur();
    await expect(grab).toHaveValue("");
    await expect(shopee).toHaveValue("28.000");

    await page.getByRole("link", { name: "Kembali ke Produk Utama" }).click();
    const buang = page.getByRole("alertdialog", { name: "Buang perubahan?" });
    await expect(buang).toBeVisible();
    await buang.getByRole("button", { name: "Buang", exact: true }).click();
    await expect(page.getByRole("table", { name: "Produk Utama" })).toBeVisible();

    // Buka lagi: perubahan lama tidak tersimpan; isi ulang lalu simpan
    await aksiProduk(page, "Ubah", "Seblak Ori Uji");
    await langkahProduk(page, "Harga dan resep").click();
    await expect(grab).toHaveValue("18.000");
    await grab.clear();
    await gofood.fill("0");
    await shopee.fill("28000");
    await shopee.blur();

    await page.getByRole("button", { name: "Tampilkan", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Tampilkan Seblak Ori Uji?" });
    await dialog.getByText("Simpan tanpa ditampilkan", { exact: true }).click();
    await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(page.getByText("Seblak Ori Uji disimpan tanpa ditampilkan.")).toBeVisible();

    expect(kirimanTerakhir).toMatchObject({
      versi: {
        harga_saluran_aktif: true,
        harga: { kasir: 12000, grabfood: null, gofood: 0, shopeefood: 28000, qpon: null, tiktok: null },
      },
    });
  });

  test("validasi angka, paste awalan Rp, alur Off ke On, dan simpan Produk Paket", async ({ page }) => {
    await siapkanMockProduk(page);
    const data = structuredClone(dataProdukAwal);
    let kirimanTerakhir: Record<string, unknown> | null = null;
    await page.route("**/rest/v1/rpc/outlet_produk_muat", (route) => route.fulfill({ json: data }));
    await page.route("**/rest/v1/rpc/outlet_produk_simpan", async (route) => {
      kirimanTerakhir = route.request().postDataJSON().data;
      await route.fulfill({ json: { id: "pk-1" } });
    });

    await page.goto("/outlet/produk-paket/");
    await aksiProduk(page, "Ubah", "Paket Hemat Uji");
    await langkahProduk(page, "Harga").click();

    const kasir = page.getByRole("textbox", { name: /Harga Kasir/ });
    const sakelar = page.getByRole("switch", { name: "Harga saluran", exact: true });
    const tabel = page.getByRole("table", { name: "Harga saluran Produk Paket", exact: true });

    await expect(sakelar).not.toBeChecked();
    await expect(tabel).toHaveCount(0);
    expect(await kasir.evaluate((el) => (el as HTMLInputElement).validity.valid)).toBe(true);

    await sakelar.click();
    await expect(sakelar).toBeChecked();
    await expect(tabel).toBeVisible();

    const grab = tabel.getByRole("textbox", { name: "Harga GrabFood", exact: true });
    const gofood = tabel.getByRole("textbox", { name: "Harga GoFood", exact: true });
    const shopee = tabel.getByRole("textbox", { name: "Harga ShopeeFood", exact: true });
    const qpon = tabel.getByRole("textbox", { name: "Harga QPON", exact: true });
    const tiktok = tabel.getByRole("textbox", { name: "Harga TikTok", exact: true });

    await tempelKeInput(grab, "Rp25.000");
    await tempelKeInput(shopee, "Rp 25.000");
    await tempelKeInput(tiktok, "Rp25000");
    await gofood.fill("0");
    await gofood.blur();

    await expect(grab).toHaveValue("25.000");
    await expect(shopee).toHaveValue("25.000");
    await expect(tiktok).toHaveValue("25.000");
    await expect(gofood).toHaveValue("0");
    await expect(qpon).toHaveValue("");

    for (const teksDitolak of ["abc", "-25000", "Rp -25.000", "Rp"]) {
      await tempelKeInput(tiktok, teksDitolak);
      await expect(tiktok).toHaveValue("25.000");
      await tempelKeInput(qpon, teksDitolak);
      await expect(qpon).toHaveValue("");
    }

    for (const input of [kasir, grab, gofood, shopee, qpon, tiktok]) {
      expect(await input.evaluate((el) => (el as HTMLInputElement).validity.valid)).toBe(true);
      await expect(input.locator("..").getByText("Rp", { exact: true })).toHaveCount(1);
    }

    await page.getByRole("button", { name: "Tampilkan", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Tampilkan sekarang", exact: true }).click();
    await expect(page.getByText("Paket Hemat Uji ditampilkan.")).toBeVisible();

    expect(kirimanTerakhir).toMatchObject({
      versi: {
        harga_saluran_aktif: true,
        harga: { kasir: 22000, grabfood: 25000, gofood: 0, shopeefood: 25000, qpon: null, tiktok: 25000 },
      },
    });
  });
});

test.describe("BUG-99 Harga Saluran · Purchasing baca saja dan Manager ubah", () => {
  test.describe("Purchasing", () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("purchasing")) });

    test("Purchasing hanya bisa membaca Harga Saluran pada ketiga form", async ({ page }) => {
      await siapkanMockProduk(page, "purchasing");
      const data = structuredClone(dataProdukAwal);
      data.utama[0]!.jadwal = null;
      data.utama[0]!.berlaku.harga_saluran_aktif = true;
      data.utama[0]!.berlaku.harga = { kasir: 12000, grabfood: null, gofood: 0, shopeefood: null, qpon: null, tiktok: 25000 };
      data.paket[0]!.berlaku.harga_saluran_aktif = true;
      data.paket[0]!.berlaku.harga = { kasir: 22000, grabfood: 26000, gofood: 0, shopeefood: null, qpon: null, tiktok: null };
      data.ekstra[0]!.berlaku.pilihan[0]!.harga_saluran_aktif = true;
      data.ekstra[0]!.berlaku.pilihan[0]!.harga = { kasir: 4000, grabfood: 5000, gofood: 0, shopeefood: null, qpon: null, tiktok: null };
      await page.route("**/rest/v1/rpc/outlet_produk_muat", (route) => route.fulfill({ json: data }));

      for (const [slug, lihat, langkah, namaTabel, cekTeks] of [
        ["produk-utama", "Lihat Seblak Ori Uji", "Harga dan resep", "Harga saluran Produk Utama", "Rp25.000"],
        ["produk-paket", "Lihat Paket Hemat Uji", "Harga", "Harga saluran Produk Paket", "Rp26.000"],
        ["produk-ekstra", "Lihat Level Pedas", "", "Harga saluran Level 1", "Rp5.000"],
      ] as const) {
        await page.goto(`/outlet/${slug}/`);
        await page.getByRole("button", { name: lihat, exact: true }).click();
        if (langkah) await langkahProduk(page, langkah).click();
        else await page.getByRole("button", { name: /Level 1/ }).click();

        const sakelar = page.getByRole("switch", { name: "Harga saluran", exact: true });
        const tabel = page.getByRole("table", { name: namaTabel, exact: true });
        await expect(sakelar).toBeChecked();
        await expect(sakelar).toBeDisabled();
        await expect(tabel).toBeVisible();
        await expect(tabel.getByRole("textbox")).toHaveCount(0);
        await expect(tabel.getByText(cekTeks, { exact: true })).toBeVisible();
        await expect(tabel.getByText("Rp0", { exact: true })).toBeVisible();
        await expect(tabel.getByText("Ikuti Kasir", { exact: true })).toHaveCount(3);
        await cekTidakMeluber(page);
      }
    });
  });

  test.describe("Manager", () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

    test("Manager dapat menyalakan dan mengubah Harga Saluran", async ({ page }) => {
      await siapkanMockProduk(page, "manager");
      await page.goto("/outlet/produk-utama/");
      await aksiProduk(page, "Ubah", "Seblak Ori Uji");
      await langkahProduk(page, "Harga dan resep").click();
      const sakelar = page.getByRole("switch", { name: "Harga saluran", exact: true });
      await expect(sakelar).toBeEnabled();
      await sakelar.click();
      const grab = page.getByRole("textbox", { name: "Harga GrabFood", exact: true });
      await grab.fill("19500");
      await grab.blur();
      await expect(grab).toHaveValue("19.500");
    });
  });
});

