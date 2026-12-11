import type { Locator, Page } from "@playwright/test";

export async function buktiP45(page: Page, nama: string, sasaran?: Locator) {
  const folder = process.env.P45_BUKTI;
  if (!folder || page.context().browser()?.browserType().name() !== "chromium") return;
  await sasaran?.scrollIntoViewIfNeeded();
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + ".png",
    animations: "disabled", scale: "css" });
}
