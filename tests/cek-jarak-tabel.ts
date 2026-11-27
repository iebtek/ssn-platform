import { expect, type Locator, type TestInfo } from "@playwright/test";

export async function cekJarakTabel(tabel: Locator) {
  await expect(tabel).toBeVisible();
  for (const baris of [
    tabel.locator("thead tr").first(),
    tabel.locator("tbody tr").first(),
  ]) {
    const sel = baris.locator(":scope > :is(td, th)");
    expect(await sel.count()).toBeGreaterThan(0);
    await expect(sel.first()).toHaveCSS("padding-left", "16px");
    await expect(sel.last()).toHaveCSS("padding-right", "16px");
    if (await sel.count() > 1) {
      await expect(sel.first()).toHaveCSS("padding-right", "6px");
      await expect(sel.nth(1)).toHaveCSS("padding-left", "6px");
    }
  }
}

export async function buktiJarakTabel(tabel: Locator, info: TestInfo, nama: string, keKanan = false) {
  if (!process.env.P3_U19_SCREENSHOTS || !info.project.name.startsWith("chromium")) return;
  const wadah = tabel.locator("..");
  await wadah.evaluate((el, keKanan) => {
    el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    if (keKanan) el.scrollLeft = el.scrollWidth - el.clientWidth;
  }, keKanan);
  await wadah.screenshot({
    animations: "disabled",
    path: "docs/modul/produksi-ck/qa-screenshot/p3/" + info.project.name + "-u19-" + nama + ".png",
  });
}
