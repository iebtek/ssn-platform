import { randomUUID } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const lokasi = "docs/modul/produksi-ck/qa-screenshot/p12d";
async function bukti(page: Page, nama: string) {
  if (process.env.QA_SCREENSHOT !== "p12d") return;
  await mkdir(lokasi, { recursive: true });
  await page.screenshot({ path: lokasi + "/" + nama + "-" + page.viewportSize()?.width + ".png", animations: "disabled" });
}

async function unduh(page: Page, dialog: Locator, jenis: "data-awal" | "resep") {
  return test.step("Unduh template " + jenis, async () => {
    const tombol = dialog.getByRole("button", { name: "Unduh template (.xlsx)", exact: true });
    await expect(tombol).toBeEnabled();
    const [hasil] = await Promise.all([
      page.waitForEvent("download", { timeout: 30_000 }),
      tombol.click({ timeout: 15_000 }),
    ]);
    expect(hasil.suggestedFilename()).toBe("template-import-" + jenis + ".xlsx");
    return readFile((await hasil.path())!);
  }, { timeout: 45_000 });
}

test("P12d · isi ulang template data awal dan resep lalu import", async ({ page }) => {
  const kode = randomUUID().slice(0, 8);
  const nama = { bahan: "Tepung Uji " + kode, produk: "CK-Roti Uji " + kode, supplier: "Mitra Uji " + kode };
  const xlsx = await import("../apps/web/node_modules/xlsx/xlsx.mjs");
  const berkas = (buku: ReturnType<typeof xlsx.read>) => ({
    name: "data-fiktif.xlsx",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: xlsx.write(buku, { bookType: "xlsx", type: "buffer" }),
  });

  await page.goto("/central-kitchen/bahan-baku/");
  await page.getByRole("button", { name: "Import data awal", exact: true }).click();
  const awal = page.getByRole("dialog", { name: "Import data awal" });
  await expect(awal.getByRole("button", { name: "Unduh template (.xlsx)" })).toBeVisible();
  await bukti(page, "import-data-awal");
  const data = xlsx.read(await unduh(page, awal, "data-awal"));
  expect(data.SheetNames).toEqual(["Stock Master-CK", "HPP Database", "Supplier", "Petunjuk"]);
  expect(xlsx.utils.sheet_to_csv(data.Sheets.Petunjuk)).toContain("30 karakter");
  const stok = data.Sheets["Stock Master-CK"];
  Object.assign(stok.A3, { v: nama.bahan, w: undefined });
  Object.assign(stok.B3, { v: "P12D-" + kode, w: undefined });
  const hpp = data.Sheets["HPP Database"];
  Object.assign(hpp.C3, { v: nama.produk, w: undefined });
  Object.assign(hpp.D3, { v: nama.bahan, w: undefined });
  Object.assign(data.Sheets.Supplier.A2, { v: nama.supplier, w: undefined });
  await awal.locator('input[aria-label="Berkas stok (.xlsx)"]').setInputFiles(berkas(data));
  await awal.getByRole("button", { name: "Periksa berkas" }).click();
  await expect(awal.getByRole("status")).toHaveText("1 bahan · 1 produk · 1 supplier");
  await expect(awal.getByText("Catatan pemeriksaan (0)")).toBeVisible();
  await expect(awal.getByRole("alert")).toHaveCount(0);
  await awal.getByRole("button", { name: "Konfirmasi import" }).click();
  await expect(awal.getByRole("status")).toHaveText("Dibuat 3 · Diperbarui 0 · Dilewati 0");

  await page.goto("/central-kitchen/acuan-produksi/");
  await page.getByRole("button", { name: "Import resep", exact: true }).click();
  const resep = page.getByRole("dialog", { name: "Import resep" });
  await expect(resep.getByRole("button", { name: "Unduh template (.xlsx)" })).toBeVisible();
  await bukti(page, "import-resep");
  const bukuResep = xlsx.read(await unduh(page, resep, "resep"));
  expect(bukuResep.SheetNames).toEqual(["HPP Database", "Petunjuk"]);
  const resepHpp = bukuResep.Sheets["HPP Database"];
  Object.assign(resepHpp.C3, { v: nama.produk, w: undefined });
  Object.assign(resepHpp.D3, { v: nama.bahan, w: undefined });
  await resep.locator('input[aria-label="Berkas resep (.xlsx)"]').setInputFiles(berkas(bukuResep));
  await resep.getByRole("button", { name: "Periksa", exact: true }).click();
  await expect(resep.getByRole("status")).toHaveText("Dibuat 1 · Dilewati 0 · Perlu ditinjau 1");
  await expect(resep.getByRole("alert")).toHaveCount(0);
  await resep.getByRole("button", { name: "Import", exact: true }).click();
  await expect(resep.getByText("Hasil penyimpanan draf resep.")).toBeVisible();
  await expect(resep.getByRole("status")).toHaveText("Dibuat 1 · Dilewati 0 · Perlu ditinjau 1");
  await resep.getByRole("button", { name: "Selesai", exact: true }).click();
  await page.getByRole("searchbox", { name: "Cari produk atau bahan" }).fill(nama.produk);
  await expect(page.getByRole("row").filter({ hasText: nama.produk })).toContainText("Draf");
});
