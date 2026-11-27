import type { Page, TestInfo } from "@playwright/test";

export async function buktiPutaranB(page: Page, info: TestInfo, nama: string) {
  if (!process.env.P3B_SCREENSHOTS || !info.project.name.startsWith("chromium")) return;
  const revisi = nama.startsWith("revisi-");
  if (process.env.P3B_SCREENSHOTS === "revisi" ? !revisi || !nama.endsWith("-terang") : revisi) return;
  await page.screenshot({
    path: "docs/modul/produksi-ck/qa-screenshot/p3/" + info.project.name + "-putaran-b-" + nama + ".png",
    animations: "disabled",
  });
}
