import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { tanpaPengecualianSnara, tungguTampilanStabil } from "./audit-aksesibilitas";

for (const [grup, slug, judul] of [
  ["Data Utama", "bahan-baku", "Bahan Baku"],
  ["Pembelian", "purchase-order", "Purchase Order"],
  ["Stok", "inventori-stok", "Inventori Stok"],
]) {
  test("Tema gelap CK · " + grup, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("ssn-theme", "dark"));
    await page.goto("/central-kitchen/" + slug + "/");
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    const utama = page.getByRole("main");
    await expect(utama.getByRole("heading", { name: judul, exact: true })).toBeVisible();
    await expect(utama.getByRole("table")).toBeVisible({ timeout: 20_000 });
    await expect(utama.locator("[data-kerangka]")).toHaveCount(0, { timeout: 20_000 });
    await tungguTampilanStabil(page);
    const { violations } = await new AxeBuilder({ page }).include("main").withRules(["color-contrast"]).analyze();
    expect((await tanpaPengecualianSnara(page, violations)).map(({ nodes }) => nodes.map(({ target }) => target))).toEqual([]);
  });
}
