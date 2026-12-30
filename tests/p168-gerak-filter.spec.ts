import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

async function siapkan(page: Page, tema: "light" | "dark" = "light") {
  await page.route("**/rest/v1/rpc/**", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/**", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/peran_saya", (route) => route.fulfill({ json: "crew" }));
  await page.route("**/rpc/hrd_team_outlet", (route) => route.fulfill({ json: true }));
  await page.route("**/rpc/hrd_boleh_ajukan_kompensasi", (route) => route.fulfill({ json: true }));
  await page.route("**/rpc/hrd_outlet", (route) => route.fulfill({ json: [{ id: "01", nama: "Outlet Uji" }] }));
  await page.route("**/rpc/hrd_daftar_karyawan", (route) => route.fulfill({ json: { karyawan: [], pengajuan: [] } }));
  await page.route("**/rpc/hrd_pengumuman", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/hrd_pemberitahuan", (route) => route.fulfill({ json: { pesan: [], belum: 0 } }));
  await page.route("**/rpc/hrd_m2_konteks", (route) => route.fulfill({ json: {
    id: "uji-p168", nama: "Karyawan Uji", outlet_id: "01", jabatan: "Staff", hari_ini: "2026-12-26",
    batas_sesudah: 1, batas_mendadak: 3, kuota_sakit: 2, nominal_kompensasi: 40000, tenggat_banding: null,
    sakit: {}, rekan: [],
  } }));
  await page.route("**/rpc/hrd_m2_daftar", (route) => route.fulfill({ json: [] }));
  await page.addInitScript((nilai) => {
    localStorage.setItem("ssn-theme", nilai);
    localStorage.setItem("ssn-sidebar-aplikasi", "terbuka");
  }, tema);
  await page.goto("/outlet/pengajuan-saya/");
  await page.emulateMedia({ reducedMotion: "no-preference" });
}

async function ukurGerak(page: Page, panel: string, durasi: string) {
  const elemen = page.locator(panel).last();
  await expect(elemen).toBeVisible();
  await expect.poll(async () => elemen.evaluate((el) => {
    const gaya = getComputedStyle(el);
    return [gaya.animationName, gaya.animationDuration];
  })).toEqual(["ssn-dropdown-masuk", durasi]);
}

async function pakaiPeran(page: Page, peran: string) {
  await page.route("**/rest/v1/rpc/peran_saya", (route) => route.fulfill({ json: peran }));
  await page.route("**/rpc/peran_saya", (route) => route.fulfill({ json: peran }));
}

test("panel filter dan pagar panel bersama bergerak saat dibuka", async ({ page }) => {
  await siapkan(page);

  const tombolLaci = page.locator('header [data-sidebar="trigger"]');
  if (page.viewportSize()!.width < 768) {
    if (await tombolLaci.getAttribute("aria-expanded") !== "true") await tombolLaci.click();
    await expect(tombolLaci).toHaveAttribute("aria-expanded", "true");
    await page.getByRole("button", { name: "Tutup menu", exact: true }).click();
  }

  await page.getByRole("button", { name: "Filter Jenis", exact: true }).click();
  await ukurGerak(page, '[data-slot="faceted-content"]', "0.12s");
  await expect(page.getByRole("button", { name: "Filter Jenis", exact: true })).toHaveCSS("border-style", "solid");
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Bulan", exact: true }).click();
  await ukurGerak(page, '[data-slot="popover-content"]', "0.12s");
  await page.keyboard.press("Escape");

  const filterTampil = page.locator('button[aria-label^="Filter "]');
  for (let i = 0; i < await filterTampil.count(); i++) {
    await expect(filterTampil.nth(i)).toHaveCSS("border-style", "solid");
  }

  if (page.viewportSize()!.width < 768) {
    await tombolLaci.click();
    const laci = page.locator('[data-slot="sheet-content"][data-sidebar="sidebar"]');
    await expect(laci).toHaveCSS("animation-name", "ssn-laci-masuk");
    await expect(laci).toHaveCSS("animation-duration", "0.2s");
    await expect(page.locator('[data-slot="sheet-overlay"]')).toHaveCSS("animation-name", "ssn-latar-masuk");
  }
});

test("dialog lembar bawah selain Pengajuan memakai gerak baru", async ({ page }) => {
  await siapkan(page);
  await page.route("**/rest/v1/rpc/hrd_daftar_dokumen", (route) => route.fulfill({ json: {
    folder_url: null, dokumen: [{ id: "dok-p168", judul: "Dokumen Uji", kategori: "Aturan", target: "semua",
      template_spk: false, wajib: false, ikut_onboarding: false, sinkron_pada: "2026-12-26T00:00:00+07:00",
      versi_terbaru_id: "versi-p168", berubah: false, status: "Tampil" }],
  } }));
  await page.route("**/rest/v1/rpc/hrd_ringkasan_onboarding", (route) => route.fulfill({ json: { bacaan_kosong: [], berjalan: [] } }));
  await pakaiPeran(page, "owner");
  await page.goto("/head-office/dokumen/");
  await page.getByRole("button", { name: "Atur Dokumen Uji", exact: true }).click();
  const dialog = page.locator('[data-slot="dialog-content"][class~="max-sm:bottom-0"]');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS("animation-name", page.viewportSize()!.width < 640 ? "ssn-lembar-masuk" : "ssn-dialog-masuk");
  await expect(dialog).toHaveCSS("animation-duration", page.viewportSize()!.width < 640 ? "0.2s" : "0.16s");
  await page.getByRole("button", { name: "Batal", exact: true }).click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Atur Dokumen Uji", exact: true }).click();
  await expect(dialog).toHaveCSS("animation-name", "none");
});

test("dropdown, dialog lembar bawah, dan select memakai gerak bersama", async ({ page }) => {
  await siapkan(page);

  await page.getByRole("button", { name: "Buat pengajuan", exact: true }).click();
  const dropdown = page.locator('[data-slot="dropdown-menu-content"]').last();
  await expect(dropdown).toBeVisible();
  await expect(dropdown).toHaveCSS("animation-name", "ssn-dropdown-masuk");
  await expect(dropdown).toHaveCSS("animation-duration", "0.14s");
  await page.getByRole("menuitem", { name: /Perizinan/ }).click();
  const dialog = page.locator('[data-slot="dialog-content"][data-popup-pengajuan]');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS("animation-name", page.viewportSize()!.width < 640 ? "ssn-lembar-masuk" : "ssn-dialog-masuk");
  await expect(dialog).toHaveCSS("animation-duration", page.viewportSize()!.width < 640 ? "0.2s" : "0.16s");
  await page.getByRole("button", { name: "Tutup", exact: true }).click();

  await pakaiPeran(page, "owner");
  await page.route("**/rpc/outlet_pilihan", (route) => route.fulfill({ json: {
    mode: "semua", outlet_id: null, pilihan: [{ id: "01", nama: "Outlet Uji" }],
  } }));
  await page.route("**/rest/v1/rpc/outlet_pilihan", (route) => route.fulfill({ json: {
    mode: "semua", outlet_id: null, pilihan: [{ id: "01", nama: "Outlet Uji" }],
  } }));
  await page.goto("/outlet/bahan-baku/");
  const pilihOutlet = page.getByRole("button", { name: /^Pilih outlet(?::|$)/ });
  await expect(pilihOutlet).toBeVisible();
  await pilihOutlet.click();
  const select = page.locator('[data-slot="popover-content"]').filter({ has: page.getByRole("combobox", { name: /^Cari outlet$/i }) });
  await expect(select).toBeVisible();
  await expect(select).toHaveCSS("animation-name", "ssn-dropdown-masuk");
  await expect(select).toHaveCSS("animation-duration", "0.12s");
});

test("reduced motion mematikan lembar bawah dan laci HP", async ({ page }) => {
  await siapkan(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Buat pengajuan", exact: true }).click();
  await page.getByRole("menuitem", { name: /Perizinan/ }).click();
  await expect(page.locator('[data-slot="dialog-content"][data-popup-pengajuan]')).toHaveCSS("animation-name", "none");
  await page.getByRole("button", { name: "Tutup", exact: true }).click();
  if (page.viewportSize()!.width < 768) {
    const tombol = page.locator('header [data-sidebar="trigger"]');
    if (await tombol.getAttribute("aria-expanded") !== "true") await tombol.click();
    const laci = page.locator('[data-slot="sheet-content"][data-sidebar="sidebar"]');
    await expect(laci).toHaveCSS("animation-name", "none");
    await expect(page.locator('[data-slot="sheet-overlay"]')).toHaveCSS("animation-name", "none");
  }
});

async function mockPurchaseOrder(page: Page) {
  const daftar = [{ id: "po-p168", nomor: "PO-UJI-168", status: "Draf", tanggal: "2026-12-26", dibuat_pada: "2026-12-26T05:00:00Z", supplier_id: "supplier-p168", total: 0 }];
  const sumber = {
    ck_purchase_order: daftar,
    ck_supplier: [{ id: "supplier-p168", nama: "Supplier Uji", status: "aktif" }],
    ck_bahan: [], ck_kategori: [], ck_bahan_satuan: [],
  };
  await page.route(/\/rest\/v1\/ck_(purchase_order|supplier|bahan|kategori|bahan_satuan)\?/, (route) => {
    const nama = new URL(route.request().url()).pathname.split("/").at(-1) as keyof typeof sumber;
    return route.fulfill({ json: sumber[nama] });
  });
}

function jalurTangkapan(info: TestInfo, nama: string) {
  return process.env.SSN_TANGKAPAN === "1"
    ? `docs/modul/ui/qa-screenshot/p168/${nama}`
    : info.outputPath(nama);
}

for (const tema of ["light", "dark"] as const) {
  test("tangkapan filter Pengajuan dan Purchase Order " + tema, async ({ page }, info) => {
    await siapkan(page, tema);
    await expect(page.getByRole("heading", { name: "Pengajuan saya", exact: true })).toBeVisible();
    await page.screenshot({ path: jalurTangkapan(info, `pengajuan-${tema}-${page.viewportSize()!.width}.png`), animations: "disabled", scale: "css" });
    await pakaiPeran(page, "owner");
    await mockPurchaseOrder(page);
    await page.goto("/central-kitchen/purchase-order/");
    await expect(page.getByRole("heading", { name: "Purchase Order", exact: true })).toBeVisible();
    const filterTampil = page.locator('button[aria-label^="Filter "]');
    for (let i = 0; i < await filterTampil.count(); i++) {
      await expect(filterTampil.nth(i)).toHaveCSS("border-style", "solid");
    }
    await page.screenshot({ path: jalurTangkapan(info, `purchase-order-${tema}-${page.viewportSize()!.width}.png`), animations: "disabled", scale: "css" });
  });
}

test("gerak panel filter mati saat reduced motion aktif", async ({ page }) => {
  await siapkan(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Filter Status", exact: true }).click();
  await expect(page.locator('[data-slot="faceted-content"]').last()).toHaveCSS("animation-name", "none");
});
