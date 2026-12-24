import { mkdir } from "node:fs/promises";
import { expect, type Locator, type Page } from "@playwright/test";
import { periksaStatusKanan } from "./status-kanan";

export async function periksaTabelKartuHP(page: Page, tabel: Locator, nama: string, status = false) {
  await expect(tabel).toBeVisible();
  if (page.viewportSize()!.width === 360) {
    const area = tabel.locator("xpath=../..");
    if (status) await periksaStatusKanan(tabel);
    const ukuran = await area.evaluate((el) => {
      const pertama = el.querySelector("tbody tr td:first-child")!;
      const aksi = el.querySelector("tbody tr td:last-child a, tbody tr td:last-child button");
      const selAksi = aksi?.closest("td");
      const sebelum = pertama.getBoundingClientRect().left;
      const kanan = selAksi?.getBoundingClientRect().right;
      const ruang = el.scrollWidth - el.clientWidth;
      el.scrollLeft = ruang;
      const hasil = {
        gulir: el.scrollLeft,
        geserNama: Math.abs(pertama.getBoundingClientRect().left - sebelum),
        geserAksi: selAksi && kanan !== undefined ? Math.abs(selAksi.getBoundingClientRect().right - kanan) : 0,
        tinggiAksi: aksi?.getBoundingClientRect().height,
        ikon: !aksi || !!aksi.querySelector(":scope > svg"),
        nowrap: getComputedStyle(pertama).whiteSpace,
      };
      el.scrollLeft = 0;
      return hasil;
    });
    expect(ukuran.gulir).toBeGreaterThan(0);
    expect(ukuran.geserNama).toBeLessThanOrEqual(1);
    expect(ukuran.geserAksi).toBeLessThanOrEqual(1);
    expect(ukuran.ikon).toBe(true);
    if (ukuran.tinggiAksi !== undefined) expect(ukuran.tinggiAksi).toBeGreaterThanOrEqual(36);
    expect(ukuran.nowrap).toBe("nowrap");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  }
  const dir = process.env.P35_GAMBAR;
  if (!dir || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(dir, { recursive: true });
  const kartu = tabel.locator('xpath=ancestor::*[@data-slot="card"][1]');
  await kartu.screenshot({ path: dir + "/" + nama + "-" + page.viewportSize()!.width + ".png",
    animations: "disabled", style: "[data-sonner-toaster] { visibility:hidden }" });
}
