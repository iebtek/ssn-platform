import { expect, test, type Page } from "@playwright/test";
import { cekTabelGeser, gambarTabel } from "./cek-tabel-geser";
import { fixtureProduksi, hariProduksi } from "./fixture-produksi-db";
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
      const fixture = await fixtureProduksi();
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
      await dialog.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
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
      if (hp(page) && m.jalur === "purchase-order") {
        const namaBahan = tabel.locator("[data-nama-bahan] [data-slot=select-value]").first();
        await expect(namaBahan).toHaveCSS("-webkit-line-clamp", "2");
        expect((await namaBahan.boundingBox())!.height).toBeLessThanOrEqual(40);
      }
      if (m.jalur === "purchase-order") {
        await page.getByRole("combobox", { name: /Supplier/ }).click();
        await page.getByRole("option", { name: "Pemasok " + fixture.kode, exact: true }).click();
        await page.getByRole("button", { name: "Simpan Final", exact: true }).click();
        const jumlah = tabel.getByRole("textbox", { name: "Jumlah", exact: true }).first();
        await expect(jumlah).toHaveAttribute("aria-invalid", "true");
        await expect(page.getByText("Periksa jumlah barang.")).toBeVisible();
        await expect(jumlah).toBeInViewport({ ratio: 1 });
      }
      if (m.jalur === "stok-opname") {
        await page.route("**/rest/v1/rpc/ck_simpan_opname", (rute) => rute.fulfill({
          status: 400,
          json: {
            code: "P0001",
            message: "Periksa barang opname.",
            details: JSON.stringify((rute.request().postDataJSON().data.baris as { item_id: string }[])
              .map(({ item_id }) => ({ item_id, galat: [{ message: "Stok fisik perlu dihitung ulang." }] }))),
          },
        }));
        await tabel.locator("tbody tr input:not([disabled]):not([aria-label^=Catatan])").first().fill("1");
        await page.getByRole("button", { name: "Simpan Final", exact: true }).click();
        await page.getByRole("alertdialog").getByRole("button", { name: "Ya, simpan", exact: true }).click();
        const galat = tabel.locator("p.border-destructive").first();
        await expect(galat).toBeInViewport({ ratio: 1 });
        await gambarTabel(page, tabel, m.jalur + "-galat");
      }
      if (hp(page)) {
        const kotak = (await hapus.boundingBox())!;
        expect(Math.min(kotak.width, kotak.height)).toBeGreaterThanOrEqual(44);
      }
      await hapus.click();
      await expect(tabel.getByRole("button", { name: /^Hapus / })).toHaveCount(0);
    });
  });
}

test.describe("P136 faktur galat baris", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });
  test("diterima melebihi sisa terbaca tanpa geser", async ({ page }) => {
    const { rpc, bahan, kode } = await fixtureProduksi();
    const supplier = await rpc<string>("ck_simpan_supplier", { nama: "Pemasok P136 " + kode, telepon: "uji" });
    const po = await rpc<{ id: string }>("ck_simpan_po", {
      tanggal: hariProduksi, supplier_id: supplier,
      baris: [{ bahan_id: bahan, satuan: "g", qty: 5, harga_satuan: 10 }],
    });
    await page.goto("/central-kitchen/faktur-pembelian/?po=" + po.id);
    const tabel = page.getByRole("table", { name: "Penerimaan Faktur" });
    await tabel.getByRole("textbox", { name: "Diterima", exact: true }).fill("9");
    const galat = tabel.getByText("Diterima melebihi sisa.");
    if (hp(page)) {
      const namaBahan = tabel.locator("[data-nama-bahan] .truncate.font-medium").first();
      await expect(namaBahan).toHaveCSS("-webkit-line-clamp", "2");
      expect((await namaBahan.boundingBox())!.height).toBeLessThanOrEqual(40);
    }
    await expect(galat).toBeVisible();
    const kotak = (await galat.boundingBox())!;
    expect(kotak.x).toBeGreaterThanOrEqual(0);
    expect(kotak.x + kotak.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    await gambarTabel(page, tabel, "faktur-pembelian-galat");
  });
});
