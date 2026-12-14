import { mkdir } from "node:fs/promises";
import type { Page } from "@playwright/test";

export async function gambarP89(page: Page, nama: string) {
  const folder = process.env.P89_GAMBAR;
  if (!folder || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folder, { recursive: true });
  for (const tema of ["terang", "gelap"]) {
    await page.evaluate((gelap) => document.documentElement.classList.toggle("dark", gelap), tema === "gelap");
    const { width, height } = page.viewportSize()!;
    await page.screenshot({ path: folder + "/" + nama + "-" + width + "x" + height + "-" + tema + ".png",
      animations: "disabled" });
  }
  await page.evaluate(() => document.documentElement.classList.remove("dark"));
}
