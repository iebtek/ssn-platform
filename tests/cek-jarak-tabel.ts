import { expect, type Locator } from "@playwright/test";

export async function cekJarakTabel(tabel: Locator) {
  await expect(tabel).toBeVisible();
  for (const baris of [
    tabel.locator("thead tr").first(),
    tabel.locator("tbody tr").first(),
  ]) {
    const sel = baris.locator(":scope > :is(td, th)");
    expect(await sel.count()).toBeGreaterThan(0);
    await expect(sel.first()).toHaveCSS("padding-left", "16px");
    await expect(sel.last()).toHaveCSS("padding-right", "16px");
    if (await sel.count() > 1) {
      await expect(sel.first()).toHaveCSS("padding-right", "6px");
      await expect(sel.nth(1)).toHaveCSS("padding-left", "6px");
    }
  }
}
