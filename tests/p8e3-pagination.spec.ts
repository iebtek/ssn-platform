import { tungguDaftarLog } from "./siap-daftar-log";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

const menu = [
  "bahan-baku", "supplier", "purchase-order", "faktur-pembelian", "inventori-stok", "stok-opname",
  "stok-terbuang", "acuan-produksi", "acuan-packing", "rencana-produksi", "log-produksi",
  "penjualan-ke-outlet", "contoh-komponen",
];

for (const slug of menu) {
  test("P8e3 · pagination satu baris di " + slug, async ({ page }, info) => {
    await page.goto("/central-kitchen/" + slug + "/");
    if (slug === "log-produksi") await tungguDaftarLog(page);
    const pagination = page.getByRole("navigation", { name: "Pagination tabel" });
    const pilih = pagination.getByRole("combobox", { name: "Baris per halaman" });
    const berikut = pagination.getByRole("button", { name: "Halaman berikutnya" });
    const tabel = page.getByRole("main").getByRole("table");
    await expect(tabel).toBeVisible();
    await expect(tabel).not.toHaveAttribute("aria-busy", "true");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
    if (!await pagination.count()) {
      expect(await tabel.locator("tbody tr > td:first-child:not([colspan])").count()).toBeLessThanOrEqual(25);
      return;
    }
    await expect(pilih.locator("[data-slot=select-value]")).toHaveText("25");
    await expect(berikut).toBeVisible();
    await expect(tabel).toBeVisible();
    await expect(tabel).not.toHaveAttribute("aria-busy", "true");
    const lebar = page.viewportSize()!.width;
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
    const ukuran = await pagination.evaluate((nav) => {
      const batas = nav.getBoundingClientRect();
      const tombol = Array.from(nav.querySelectorAll("button")).filter((el) => el.getClientRects().length)
        .map((el) => el.getBoundingClientRect());
      return {
        tinggi: batas.height,
        tombol,
        atas: batas.top,
        bawahTabel: nav.previousElementSibling!.getBoundingClientRect().bottom,
        lebarMuat: nav.scrollWidth <= nav.clientWidth,
      };
    });
    expect(ukuran.lebarMuat).toBe(true);
    expect(ukuran.tombol).toHaveLength(lebar >= 1024 ? 5 : 3);
    for (const tombol of ukuran.tombol) {
      expect(Math.abs(ukuran.tinggi - tombol.height)).toBeLessThanOrEqual(1);
      expect(Math.abs(ukuran.atas - tombol.top)).toBeLessThanOrEqual(1);
    }
    expect(ukuran.atas).toBeGreaterThanOrEqual(ukuran.bawahTabel);
    if (lebar >= 1024) {
      const baris = tabel.locator("tbody tr").last();
      await baris.scrollIntoViewIfNeeded();
      const kotakBaris = (await baris.boundingBox())!;
      expect((await pagination.boundingBox())!.y).toBeGreaterThanOrEqual(kotakBaris.y + kotakBaris.height - 1);
    }
    if (process.env.P8E3_GAMBAR && info.project.name.startsWith("chromium")) {
      await pagination.scrollIntoViewIfNeeded();
      await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8e3/pagination-" + slug + "-" + lebar + ".png",
        animations: "disabled", scale: "css" });
    }
  });
}
