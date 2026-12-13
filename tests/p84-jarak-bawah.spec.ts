import { expect, test } from "@playwright/test";
import { contohPagination } from "./p21f-fixture-pagination";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

test("P84 · jarak bawah tabel bersama mengikuti Inventori Stok", async ({ page }) => {
  let acuan: number | undefined;
  for (const slug of ["inventori-stok", "supplier"]) {
    const lepas = await contohPagination(page, slug);
    try {
      await page.goto("/central-kitchen/" + slug + "/");
      const nav = page.getByRole("navigation", { name: "Pagination tabel", exact: true });
      await expect(nav).toBeVisible();
      const jarak = await nav.evaluate((el) => {
        let wadah = el.parentElement;
        while (wadah && getComputedStyle(wadah).overflowY !== "auto") wadah = wadah.parentElement;
        if (!wadah) throw new Error("Wadah gulir halaman tidak ditemukan.");
        return wadah.getBoundingClientRect().top + wadah.scrollHeight - wadah.scrollTop - el.getBoundingClientRect().bottom;
      });
      expect(jarak, slug).toBeGreaterThanOrEqual(15.5);
      acuan ??= jarak;
      expect(Math.abs(jarak - acuan), slug).toBeLessThanOrEqual(2);
    } finally {
      await lepas();
    }
  }
});
