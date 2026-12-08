import { cariBarang } from "./inventori-stok-fixture";
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { sesiUji, storagePeran } from "./local-auth.mjs";

test("Inventori Stok menampilkan data sesi sambil mengambil saldo terbaru", async ({ page }) => {
  // Isolasi daftar agar salinan satu bahan selalu tampil pada halaman pertama.
  await page.route("**/rest/v1/ck_produk?*", (route) => route.fulfill({ json: [] }));
  let bahanDibaca = 0;
  await page.route("**/rest/v1/ck_bahan?*", (route) => {
    bahanDibaca++;
    return route.fulfill({ json: [{
      id: "stok-sesi-uji",
      nama: "Tepung Sesi Uji",
      sku: "P6K-SESI",
      status: "aktif",
      monitor: true,
    }] });
  });
  let lepasRefresh: () => void = () => {};
  const tungguRefresh = new Promise<void>((resolve) => { lepasRefresh = resolve; });
  let kunjunganUlang = false;
  const rekap = "**/rest/v1/rpc/ck_rekap_stok*";
  await page.route(rekap, async (route) => {
    if (kunjunganUlang) await tungguRefresh;
    await route.fulfill({ json: [] });
  });

  const bahan = page.getByRole("cell", { name: "Tepung Sesi Uji", exact: true });
  await page.goto("/central-kitchen/inventori-stok/");
  await expect(bahan).toBeVisible();

  async function navigasi(nama: string, grup?: string) {
    const sidebar = page.getByRole("button", { name: "Buka atau tutup menu", exact: true });
    if (await sidebar.getAttribute("aria-expanded") !== "true") await sidebar.click();
    const menu = page.getByRole("navigation", { name: "Menu Central Kitchen", exact: true });
    if (grup) {
      const tombol = menu.getByRole("button", { name: grup, exact: true });
      if (await tombol.getAttribute("aria-expanded") !== "true") await tombol.click();
    }
    await menu.getByRole("link", { name: nama, exact: true }).click();
  }
  await navigasi("Beranda Central Kitchen");
  await expect(page.getByRole("heading", { name: "Beranda Central Kitchen" })).toBeVisible();
  const dibacaSebelum = bahanDibaca;
  kunjunganUlang = true;
  try {
    const bacaRekap = page.waitForRequest(rekap);
    await navigasi("Inventori Stok", "Stok");
    await bacaRekap;
    await expect(bahan).toBeVisible();
    const status = page.getByRole("status").filter({ hasText: "Memuat dokumen" });
    await expect(status).toBeAttached();
    const garis = status.locator("xpath=following-sibling::div[1]/div");
    await expect(garis).toBeVisible();
    await expect.poll(() => bahanDibaca).toBeGreaterThan(dibacaSebelum);
    if (process.env.P6K_SCREENSHOTS) {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(garis).toHaveCSS("animation-name", "none");
      await page.screenshot({
        path: "docs/modul/produksi-ck/qa-screenshot/p6k/stok-menyegarkan-chromium-360.png",
        animations: "disabled",
      });
    }
  } finally {
    lepasRefresh();
  }
  await expect(page.getByRole("status").filter({ hasText: "Memuat dokumen" })).toHaveCount(0);
  await expect(bahan).toBeVisible();
});

test.describe("Penyegaran data induk", () => {
  test.use({ storageState: async ({}, lanjut) => lanjut(await storagePeran("purchasing")) });

  test("Bahan yang ditambah Manager muncul di pemilih PO Purchasing tanpa muat ulang", async ({ page, request }) => {
    const manager = await sesiUji("qa-p6k-master-manager", "manager", true);
    const api = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const headers = {
      apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      Authorization: "Bearer " + manager.access_token,
    };
    const kode = randomUUID().slice(0, 8);
    const nama = "Tepung Segar " + kode;
    const sku = "P6K-" + kode;

    await page.goto("/central-kitchen/purchase-order/");
    const buat = page.getByRole("button", { name: /Buat Dokumen/i });
    await expect(buat).toBeEnabled();
    let muatUlang = 0;
    page.on("domcontentloaded", () => muatUlang++);

    const simpan = await request.post(api + "/rest/v1/rpc/ck_simpan_bahan", {
      headers,
      data: { data: {
        nama,
        sku,
        satuan: [{ satuan: "g", sku: sku + "-G", konversi_ke_dasar: 1 }],
      } },
    });
    expect(simpan.ok()).toBeTruthy();
    const id = await simpan.json();

    let lepas: () => void = () => {};
    const tunggu = new Promise<void>((resolve) => { lepas = resolve; });
    const polaBahan = "**/rest/v1/ck_bahan?*";
    await page.route(polaBahan, async (route) => {
      await tunggu;
      await route.continue();
    });
    try {
      // Tab pilihan juga menunggu satuan dari daftar yang dimuat beberapa halaman.
      const bacaSatuan = page.waitForResponse(async (r) => {
        if (new URL(r.url()).pathname !== "/rest/v1/ck_bahan_satuan" || !r.ok()) return false;
        const rows: { bahan_id: string }[] = await r.json();
        return rows.some((row) => row.bahan_id === id);
      });
      const bacaMaster = page.waitForRequest(polaBahan);
      await buat.click();
      await bacaMaster;
      await page.getByRole("button", { name: "Atur Barang" }).click();
      const dialog = page.getByRole("dialog");
      await cariBarang(dialog.getByRole("textbox", { name: /Cari/ }), nama);
      const pilihan = dialog.getByRole("checkbox", { name: new RegExp(nama) });
      await expect(pilihan).toHaveCount(0);
      lepas();
      await bacaSatuan;
      await expect(pilihan).toBeVisible({ timeout: 25_000 });
      expect(muatUlang).toBe(0);
    } finally {
      lepas();
      await request.post(api + "/rest/v1/rpc/ck_hapus_bahan", { headers, data: { data: { id } } });
    }
  });
});
