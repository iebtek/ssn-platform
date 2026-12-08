import { mkdir } from "node:fs/promises";
import { expect, type Locator, type Page } from "@playwright/test";

export async function cekTabelKartu(tabel: Locator) {
  const baris = tabel.locator("tbody tr");
  await expect(baris.first()).toBeVisible();
  expect(await baris.evaluateAll((rows) => rows.map((row) => ({
    tinggi: row.getBoundingClientRect().height,
    nama: getComputedStyle(row.firstElementChild!).fontWeight,
  })))).toEqual(Array.from({ length: await baris.count() }, () => ({ tinggi: 40, nama: "600" })));
}

export async function buktiKartu(page: Page, kartu: Locator, nama: string) {
  const folder = process.env.P22C_BUKTI;
  if (!folder || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folder, { recursive: true });
  const html = page.locator("html");
  const awalGelap = await html.evaluate((el) => el.classList.contains("dark"));
  try {
    for (const gelap of [false, true]) {
      await html.evaluate((el, gelap) => el.classList.toggle("dark", gelap), gelap);
      await kartu.screenshot({
        path: folder + "/" + nama + "-" + page.viewportSize()!.width + "-" + (gelap ? "gelap" : "terang") + ".png",
        animations: "disabled",
        style: "[data-sonner-toaster] { visibility: hidden }",
      });
    }
  } finally {
    await html.evaluate((el, gelap) => el.classList.toggle("dark", gelap), awalGelap);
  }
}
