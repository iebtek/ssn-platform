import { expect, test } from "@playwright/test";

test("Daftar Stok menampilkan data sesi sambil mengambil saldo terbaru", async ({ page }) => {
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
  await page.route("**/rest/v1/rpc/ck_rekap_stok", async (route) => {
    if (kunjunganUlang) await tungguRefresh;
    await route.fulfill({ json: [] });
  });

  const bahan = page.getByRole("cell", { name: "Tepung Sesi Uji", exact: true });
  await page.goto("/central-kitchen/daftar-stok/");
  await expect(bahan).toBeVisible();

  async function navigasi(nama: string, grup?: string) {
    await page.getByRole("button", { name: "Buka atau tutup menu", exact: true }).click();
    const menu = page.getByRole("navigation", { name: "Menu Central Kitchen", exact: true });
    if (grup) {
      const tombol = menu.getByRole("button", { name: grup, exact: true });
      if (await tombol.getAttribute("aria-expanded") !== "true") await tombol.click();
    }
    await menu.getByRole("link", { name: nama, exact: true }).click();
  }
  await navigasi("Beranda Central Kitchen");
  await expect(page.getByRole("heading", { name: "Beranda Central Kitchen" })).toBeVisible();
  kunjunganUlang = true;
  try {
    await navigasi("Daftar Stok", "Stok");
    await expect(bahan).toBeVisible();
    const status = page.getByRole("status").filter({ hasText: "Memuat dokumen" });
    await expect(status).toBeAttached();
    const garis = status.locator("xpath=following-sibling::div[1]/div");
    await expect(garis).toBeVisible();
    expect(bahanDibaca).toBe(1);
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
