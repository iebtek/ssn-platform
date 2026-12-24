import { expect, test, type Page } from "@playwright/test";
import { cekTabelGeser, gambarTabel } from "./cek-tabel-geser";
import { fixtureProduksi } from "./fixture-produksi-db";
import { storagePeran } from "./local-auth.mjs";
import { fotoContoh } from "./p5-foto-fixture.mjs";

const menu = [
  { jalur: "purchase-order", peran: "purchasing" as const, tabel: "Barang Dipesan", pemilih: "Pilih barang" },
  { jalur: "faktur-pembelian", peran: "inventory" as const, tabel: "Penerimaan Faktur", pemilih: "Pilih barang" },
  { jalur: "stok-opname", peran: "inventory" as const, tabel: "Rincian Barang", pemilih: "Pilihan barang" },
  { jalur: "stok-terbuang", peran: "inventory" as const, tabel: "Rincian Barang", pemilih: "Pilihan barang" },
];

const hp = (page: Page) => page.viewportSize()!.width < 640;

for (const m of menu) {
  test.describe("P136 " + m.jalur, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(m.peran)) });
    test("tabel pemilih dan isian bisa digeser", async ({ page }) => {
      await fixtureProduksi();
      await page.goto("/central-kitchen/" + m.jalur + "/");
      await page.getByRole("button", { name: /^Buat dokumen$/i }).click();
      await page.getByRole("button", { name: "Atur Barang", exact: true }).click();
      const dialog = page.getByRole("dialog");
      const pilihan = dialog.getByRole("table", { name: m.pemilih });
      await dialog.getByRole("row").filter({ has: page.getByRole("cell") }).getByRole("checkbox").first().check();
      if (hp(page)) {
        await cekTabelGeser(pilihan);
        await gambarTabel(page, pilihan, m.jalur + "-pemilih");
      }
      await dialog.getByRole("button", { name: "Terapkan", exact: true }).click();
      await expect(dialog).toHaveCount(0);

      const tabel = page.getByRole("table", { name: m.tabel });
      if (hp(page)) await cekTabelGeser(tabel);
      await gambarTabel(page, tabel, m.jalur);

      if (m.jalur === "stok-terbuang") {
        await tabel.getByRole("textbox", { name: "Jumlah", exact: true }).fill("999999999");
        await tabel.getByRole("combobox", { name: "Alasan" }).click();
        await page.getByRole("option", { name: "Rusak", exact: true }).click();
        await tabel.getByLabel(/^Ambil\/Pilih foto /).setInputFiles(fotoContoh);
        await page.getByRole("button", { name: "Ajukan", exact: true }).click();
        await page.getByRole("alertdialog").getByRole("button", { name: "Ajukan", exact: true }).click();
        const galat = tabel.locator("p.border-destructive").first();
        await expect(galat).toBeInViewport({ ratio: 1 });
        await gambarTabel(page, tabel, m.jalur + "-galat");
      }

      const hapus = tabel.getByRole("button", { name: /^Hapus / }).first();
      if (hp(page)) {
        const kotak = (await hapus.boundingBox())!;
        expect(Math.min(kotak.width, kotak.height)).toBeGreaterThanOrEqual(44);
      }
      await hapus.click();
      await expect(tabel.getByRole("button", { name: /^Hapus / })).toHaveCount(0);
    });
  });
}
