import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

export async function tungguTampilanStabil(page: Page) {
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

type Temuan = Awaited<ReturnType<AxeBuilder["analyze"]>>["violations"];

export async function tanpaPengecualianSnara(page: Page, violations: Temuan) {
  if (!await page.locator('[data-merek="snara"]').count()) return violations;
  return violations.flatMap((temuan) => {
    if (temuan.id !== "color-contrast") return [temuan];
    const nodes = temuan.nodes.filter((simpul) => !(simpul.any.length && simpul.any.every(({ data }) =>
      data?.fgColor?.toLowerCase() === "#ffffff" && data?.bgColor?.toLowerCase() === "#fd5720")));
    return nodes.length ? [{ ...temuan, nodes }] : [];
  });
}

export async function auditAksesibilitas(page: Page) {
  await tungguTampilanStabil(page);
  // Base UI memakai tombol tersembunyi sebagai penjaga fokus VoiceOver di WebKit.
  const hasil = await new AxeBuilder({ page }).exclude("[data-base-ui-focus-guard][role='button']").analyze();
  return { ...hasil, violations: await tanpaPengecualianSnara(page, hasil.violations) };
}
