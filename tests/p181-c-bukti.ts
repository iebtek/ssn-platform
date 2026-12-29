import { expect, type Locator } from "@playwright/test";

export async function buktiPopupCK(dialog: Locator, nama: string) {
  const page = dialog.page();
  const lebar = page.viewportSize()!.width;
  await expect(dialog).toBeVisible();
  const kotak = (await dialog.boundingBox())!;
  expect(kotak.x).toBeGreaterThanOrEqual(-1);
  expect(kotak.x + kotak.width).toBeLessThanOrEqual(lebar + 1);
  if (process.env.P181_C_BUKTI && page.context().browser()?.browserType().name() === "chromium") {
    await dialog.locator("[data-slot=table-container]").first().evaluate((tabel) => { tabel.scrollTop = 0; });
    await page.screenshot({
      path: "docs/modul/central-kitchen/qa-screenshot/p181-c/" + nama + "-" + lebar + ".png",
      animations: "disabled",
      scale: "css",
    });
  }
}
