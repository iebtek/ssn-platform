import { expect, test } from "@playwright/test";
import { cekJarakTabel, buktiJarakTabel } from "./cek-jarak-tabel";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, lanjut) => lanjut(await storagePeran("owner")) });

test("U19 · jarak tepi beberapa tabel CK", async ({ page }, info) => {
  const baris = { id: "u19", nama: "Contoh CK", sku: "U19", status: "aktif", telepon: "Uji" };
  await page.route("**/rest/v1/ck_*", (r) => {
    const view = new URL(r.request().url()).pathname.split("/").pop();
    return r.fulfill({ json: ["ck_bahan", "ck_supplier"].includes(view ?? "") ? [baris] : [] });
  });
  for (const slug of ["bahan-baku", "supplier", "contoh-komponen"]) {
    await page.goto("/central-kitchen/" + slug + "/");
    const tabel = page.getByRole("table");
    await expect(tabel.locator("tbody tr").first()).toBeVisible();
    await expect(tabel.locator("[data-kerangka]")).toHaveCount(0);
    await cekJarakTabel(tabel);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
    await buktiJarakTabel(tabel, info, slug);
  }
});
