import { expect, type Locator, type Page } from "@playwright/test";

export async function cekKartuBarangHP(tabel: Locator) {
  await expect(tabel).toBeVisible();
  const wadah = tabel.locator("..");
  expect(await wadah.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  const baris = tabel.locator("tbody tr").filter({ has: tabel.page().locator("td:not([colspan])") }).first();
  await expect(baris).toHaveCSS("display", "grid");
}

export async function cekTabKartu(...kontrol: Locator[]) {
  const chromium = kontrol[0].page().context().browser()?.browserType().name() === "chromium";
  if (chromium) await kontrol[0].focus();
  for (let i = 1; i < kontrol.length; i++) {
    const [sebelum, sekarang] = await Promise.all([kontrol[i - 1].boundingBox(), kontrol[i].boundingBox()]);
    expect(sekarang!.y > sebelum!.y || (sekarang!.y === sebelum!.y && sekarang!.x > sebelum!.x)).toBe(true);
    if (chromium) {
      await kontrol[i].page().keyboard.press("Tab");
      await expect(kontrol[i]).toBeFocused();
    }
  }
}

export async function gambarKartu(page: Page, tabel: Locator, nama: string) {
  if (!process.env.P10I_GAMBAR || page.context().browser()?.browserType().name() !== "chromium") return;
  await tabel.evaluate((el) => el.scrollIntoView({ block: "start" }));
  await page.screenshot({
    path: "docs/modul/produksi-ck/qa-screenshot/p10i/" + nama + "-" + page.viewportSize()!.width + ".png",
    animations: "disabled", scale: "css",
  });
}
