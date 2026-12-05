import { expect, type Locator } from "@playwright/test";

export async function ukurBilah(bilahAktif: Locator) {
  await expect(bilahAktif).toBeVisible();
  await expect.poll(() => bilahAktif.evaluate((el) => {
    let gulir = el.parentElement;
    while (gulir && !/auto|scroll/.test(getComputedStyle(gulir).overflowY)) gulir = gulir.parentElement;
    const bawah = gulir?.getBoundingClientRect().bottom ?? innerHeight;
    return Math.abs(el.getBoundingClientRect().bottom - bawah);
  })).toBeLessThanOrEqual(1);
}
