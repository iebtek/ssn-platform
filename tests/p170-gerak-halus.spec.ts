import { expect, test, type Page } from "@playwright/test";
import type { DataProdukMuat } from "../apps/web/app/outlet/_bersama/data-produk";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const dataProduk: DataProdukMuat = {
  terhubung_bahan: true,
  sekarang_wib: "2026-12-27T09:00",
  outlets: [{ id: "01", nama: "Outlet Uji", status: "Buka" }],
  bahan: [{
    id: "bahan-p170", sku: "P170-01", nama: "Bahan Uji P170", status: "aktif",
    satuan: [{ id: "satuan-p170", urutan: 1, satuan: "kg", konversi_ke_dasar: 1, status: "aktif" }],
    outlet_ids: ["01"], harga_modal: { "01": 1000 },
  }],
  kategori: [{ id: "kategori-p170", nama: "Kategori Uji", dipakai: 0 }],
  satuan: [{ id: "satuan-produk-p170", nama: "Porsi", dipakai: 0 }],
  master_resep: [{
    id: "master-p170", status: "aktif",
    berlaku: {
      kode: "MR-P170", nama: "Master Resep Uji", hasil_jumlah: 1,
      satuan_id: "satuan-produk-p170", satuan_nama: "Porsi",
      resep: { master: [], bahan: [] },
    },
    draf: null, jadwal: null, riwayat: [],
  }],
  ekstra: [],
  utama: [],
  paket: [],
};

async function siapkanProduk(page: Page) {
  await page.route("**/rest/v1/rpc/peran_saya", (route) => route.fulfill({ json: "owner" }));
  await page.route("**/rest/v1/rpc/outlet_pilihan", (route) => route.fulfill({ json: {
    mode: "semua", outlet_id: null, pilihan: dataProduk.outlets,
  } }));
  await page.route("**/rest/v1/rpc/outlet_produk_muat", (route) => route.fulfill({ json: dataProduk }));
  await page.route("**/rest/v1/rpc/hrd_pengumuman", (route) => route.fulfill({ json: [] }));
  await page.route("**/rest/v1/rpc/hrd_pemberitahuan", (route) => route.fulfill({ json: { pesan: [], belum: 0 } }));
  await page.addInitScript(() => localStorage.setItem("ssn-sidebar-aplikasi", "terbuka"));
}

async function tungguAnimasi(locator: ReturnType<Page["locator"]>) {
  await locator.evaluate(async (el) => {
    await Promise.all(el.getAnimations({ subtree: true }).map((animasi) => animasi.finished));
  });
}

test("P170 menu desktop mengukur nilai tengah, akhir, dan reduced motion", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 768, "Animasi menu desktop hanya ada di laptop.");
  await siapkanProduk(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/outlet/produk-utama/");
  await expect(page.locator(".workspace-logo-full")).toBeVisible();

  const panel = page.locator(".ssn-sidebar-motion").last();
  const awal = await page.evaluate(() => ({
    panel: document.querySelector<HTMLElement>('[data-sidebar="sidebar"]')!.getBoundingClientRect().width,
    logo: document.querySelector<HTMLElement>(".workspace-logo-full")!.getBoundingClientRect().height,
  }));
  await page.locator('header [data-sidebar="trigger"]').click();
  await page.waitForTimeout(140);
  const tengah = await page.evaluate(() => ({
    panel: document.querySelector<HTMLElement>('[data-sidebar="sidebar"]')!.getBoundingClientRect().width,
    logo: document.querySelector<HTMLElement>(".workspace-logo-full")!.getBoundingClientRect().height,
  }));
  await tungguAnimasi(panel);
  const akhir = await page.evaluate(() => ({
    panel: document.querySelector<HTMLElement>('[data-sidebar="sidebar"]')!.getBoundingClientRect().width,
    logo: document.querySelector<HTMLElement>(".workspace-logo-full")!.getBoundingClientRect().height,
  }));
  expect(tengah.panel).toBeLessThan(awal.panel);
  expect(tengah.panel).toBeGreaterThan(akhir.panel);
  expect(tengah.logo).toBeLessThan(awal.logo);
  expect(tengah.logo).toBeGreaterThanOrEqual(akhir.logo);
  await expect(panel).toHaveCSS("transition-duration", "0.28s");
  await expect(panel).toHaveCSS("transition-timing-function", "cubic-bezier(0.4, 0, 0.2, 1)");
  if (process.env.SSN_TANGKAPAN === "1") {
    await page.screenshot({ path: "docs/modul/ui/qa-screenshot/p170/menu-ciut-1280.png" });
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator('header [data-sidebar="trigger"]').click();
  await expect.poll(() => page.locator('[data-sidebar="sidebar"]').evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  await expect(panel).toHaveCSS("transition-duration", "0s");
});

test("P170 kolom rincian bergerak ke lebar akhir", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/rpc/outlet_pilihan", (route) => route.fulfill({ json: { mode: "semua", outlet_id: null, pilihan: [{ id: "01", nama: "Outlet Uji" }] } }));
  await page.route("**/rpc/outlet_rekap_stok", (route) => route.fulfill({ json: [{
    id: "stok-p170", outlet_id: "01", outlet_nama: "Outlet Uji", bahan_id: "bahan-p170",
    nama: "Bahan Uji P170", sku: "P170-01", satuan_dasar: "kg", min_stok: 1,
    awal: 1, masuk: 2, faktur: 2, terima_mutasi: 0, keluar: 1, terbuang: 0, kirim_mutasi: 0,
    selisih_opname: 0, selisih_hitung: 0, telat_input: 0, saldo_akhir: 2, status_stok: "Normal",
  }] }));
  await page.route("**/rpc/outlet_daftar_bahan", (route) => route.fulfill({ json: [{
    id: "bahan-p170", sku: "P170-01", nama: "Bahan Uji P170", status: "aktif", monitor: true,
    min_stok: 1, frekuensi_opname: null, sumber: "Supplier luar", tautan_ck: null,
    satuan: [{ satuan: "kg", konversi_ke_dasar: 1, status: "aktif" }], outlet: [],
  }] }));
  await page.goto("/outlet/inventori-stok/");
  const rincian = page.locator("th.p170-rincian").filter({ hasText: "Faktur" }).first();
  const awal = (await rincian.boundingBox())!.width;
  if (page.viewportSize()!.width < 768) {
    await page.getByRole("button", { name: "Kolom", exact: true }).click();
    await page.getByRole("switch", { name: "Masuk", exact: true }).press("Space");
  } else {
    await page.getByRole("button", { name: "Rincian Masuk", exact: true }).click();
  }
  await page.waitForTimeout(140);
  const tengah = (await rincian.boundingBox())!.width;
  await tungguAnimasi(rincian);
  const akhir = (await rincian.boundingBox())!.width;
  expect(tengah).toBeGreaterThan(awal);
  expect(tengah).toBeLessThan(akhir);
  if (process.env.SSN_TANGKAPAN === "1") {
    await page.keyboard.press("Escape");
    await page.screenshot({ path: `docs/modul/ui/qa-screenshot/p170/inventori-outlet-${page.viewportSize()!.width}.png` });
  }
});

for (const sempit of [false, true]) {
test(`P170 dropdown resep berisi terbuka di Produk Utama dan Master Resep ${sempit ? "1000 px" : "lebar proyek"}`, async ({ page }, info) => {
  test.skip(sempit && page.viewportSize()!.width < 768, "Lebar browser samping memakai profil desktop.");
  if (sempit) await page.setViewportSize({ width: 1000, height: 900 });
  await siapkanProduk(page);
  await page.goto("/outlet/produk-utama/");
  await page.getByRole("button", { name: "Buat produk utama", exact: true }).click();
  await page.getByRole("button", { name: "Lanjut", exact: true }).click();
  async function periksa(name: string, opsi: string, layar: string) {
    const trigger = page.getByRole("combobox", { name, exact: true });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const popup = page.locator('[data-slot="select-content"]:visible').last();
    await expect(popup).toBeVisible();
    await expect(popup.getByRole("option", { name: new RegExp(opsi) })).toBeVisible();
    const detail = await popup.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const tengah = document.elementFromPoint(box.left + box.width / 2, box.top + Math.min(box.height / 2, 20));
      return { lebar: box.width, tinggi: box.height, z: getComputedStyle(el).zIndex,
        zWadah: getComputedStyle(el.parentElement!).zIndex, tertutup: !el.contains(tengah) };
    });
    expect(detail.lebar).toBeGreaterThan(0);
    expect(detail.tinggi).toBeGreaterThan(0);
    expect(Number(detail.z)).toBeGreaterThanOrEqual(50);
    expect(detail.tertutup).toBe(false);
    await info.attach(layar + "-" + name, { body: JSON.stringify(detail), contentType: "application/json" });
    if (process.env.SSN_TANGKAPAN === "1") {
      await page.screenshot({ path: `docs/modul/ui/qa-screenshot/p170/${layar}-${name.replaceAll(" ", "-").toLowerCase()}-${page.viewportSize()!.width}.png` });
    }
    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  }

  await periksa("Tambah Bahan", "Bahan Uji P170", "produk-utama");
  await periksa("Tambah Master Resep", "Master Resep Uji", "produk-utama");
  await page.goto("/outlet/master-resep/");
  await page.getByRole("button", { name: "Buat master resep", exact: true }).click();
  await periksa("Tambah Bahan", "Bahan Uji P170", "master-resep");
});
}

test("P170 dropdown resep kosong menampilkan pesan", async ({ page }) => {
  await siapkanProduk(page);
  await page.route("**/rest/v1/rpc/outlet_produk_muat", (route) =>
    route.fulfill({ json: { ...dataProduk, bahan: [], master_resep: [] } }));
  await page.goto("/outlet/produk-utama/");
  await page.getByRole("button", { name: "Buat produk utama", exact: true }).click();
  await page.getByRole("button", { name: "Lanjut", exact: true }).click();
  for (const [nama, pesan] of [
    ["Tambah Bahan", "Belum ada bahan baku. Tambah di menu Bahan Baku."],
    ["Tambah Master Resep", "Belum ada Master Resep."],
  ]) {
    const trigger = page.getByRole("combobox", { name: nama, exact: true });
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("option", { name: pesan, exact: true })).toBeDisabled();
    await page.keyboard.press("Escape");
  }
});
