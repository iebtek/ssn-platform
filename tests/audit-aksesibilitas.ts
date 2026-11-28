import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

async function tungguTampilanStabil(page: Page) {
  await page.evaluate(async () => {
    const frame = () => new Promise<void>((selesai) => requestAnimationFrame(() => selesai()));
    for (let tenang = 0; tenang < 2;) {
      await frame();
      const berjalan = document.getAnimations().filter((animasi) =>
        (animasi.pending || animasi.playState === "running") &&
        Number.isFinite(animasi.effect?.getComputedTiming().endTime));
      if (berjalan.length) {
        tenang = 0;
        await Promise.allSettled(berjalan.map((animasi) => animasi.finished));
      } else {
        tenang++;
      }
    }
  });
}

export async function auditAksesibilitas(page: Page) {
  await tungguTampilanStabil(page);
  // Base UI memakai tombol tersembunyi sebagai penjaga fokus VoiceOver di WebKit.
  return new AxeBuilder({ page }).exclude("[data-base-ui-focus-guard][role='button']").analyze();
}
