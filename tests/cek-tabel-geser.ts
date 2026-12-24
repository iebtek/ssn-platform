import { expect, type Locator, type Page } from "@playwright/test";

export async function cekTabelGeser(tabel: Locator) {
  const page = tabel.page();
  const layar = page.viewportSize()!;
  const html = page.locator("html");
  const awalGelap = await html.evaluate((root) => root.classList.contains("dark"));
  for (const gelap of [false, true]) {
    await html.evaluate((root, nyala) => root.classList.toggle("dark", nyala), gelap);
    for (const width of [390, 360]) {
      await page.setViewportSize({ width, height: layar.height });
      await periksa(tabel);
    }
  }
  await html.evaluate((root, nyala) => root.classList.toggle("dark", nyala), awalGelap);
  await page.setViewportSize(layar);
}

async function periksa(tabel: Locator) {
  await expect(tabel).toBeVisible();
  await expect(tabel.locator("xpath=ancestor::*[@data-tabel-geser]")).toHaveCount(1);
  const hasil = await tabel.evaluate((el) => {
    const wadah = el.closest<HTMLElement>("[data-slot=table-container]")!;
    const jenis = el.closest("[data-tabel-geser]")!.getAttribute("data-tabel-geser");
    const punyaHapus = el.closest("[data-tabel-geser]")!.hasAttribute("data-hapus");
    const baris = [...el.querySelectorAll("tbody tr")]
      .map((baris) => [...baris.children] as HTMLElement[])
      .filter((isi) => isi.length > 1 && !isi.some((s) => s.hasAttribute("colspan")));
    const sel = baris.find((isi) => isi[1].querySelector("input:not([type=checkbox])")) ?? baris[0];
    wadah.scrollLeft = 0;
    const beku = jenis === "pemilih" ? sel.slice(0, 2) : sel.slice(0, 1);
    const awal = beku.map((s) => s.getBoundingClientRect().left);
    const bingkai = wadah.getBoundingClientRect();
    const isian = sel[1].querySelector("input:not([type=checkbox])")?.getBoundingClientRect();
    const batasKanan = punyaHapus ? sel[sel.length - 1].getBoundingClientRect().left : bingkai.right;
    const bekuKanan = beku[beku.length - 1].getBoundingClientRect().right;
    wadah.scrollLeft = wadah.scrollWidth;
    const geser = wadah.scrollLeft;
    const diam = beku.every((s, i) => Math.abs(s.getBoundingClientRect().left - awal[i]) <= 1);
    const hapusKanan = punyaHapus ? bingkai.right - sel[sel.length - 1].getBoundingClientRect().right : 0;
    wadah.scrollLeft = 0;
    return {
      geser, diam, hapusKanan,
      isian: isian ? { kiri: isian.left - bekuKanan, kanan: batasKanan - isian.right } : null,
      halaman: document.documentElement.scrollWidth - window.innerWidth,
    };
  });
  expect(hasil.geser).toBeGreaterThan(0);
  expect(hasil.diam).toBe(true);
  expect(Math.abs(hasil.hapusKanan)).toBeLessThanOrEqual(2);
  expect(hasil.halaman).toBeLessThanOrEqual(0);
  if (hasil.isian) {
    expect(hasil.isian.kiri).toBeGreaterThanOrEqual(-1);
    expect(hasil.isian.kanan).toBeGreaterThanOrEqual(-1);
  }
}

export async function cekTabTabel(...kontrol: Locator[]) {
  const chromium = kontrol[0].page().context().browser()?.browserType().name() === "chromium";
  await kontrol[0].focus();
  await expect(kontrol[0]).toBeFocused();
  const letak = (k: Locator) => k.evaluate((el) => {
    const sel = el.closest("td")!;
    return (sel.parentElement as HTMLTableRowElement).rowIndex * 100 + sel.cellIndex;
  });
  for (let i = 1; i < kontrol.length; i++) {
    expect(await letak(kontrol[i])).toBeGreaterThan(await letak(kontrol[i - 1]));
    if (chromium) await kontrol[i].page().keyboard.press("Tab");
    else await kontrol[i].focus();
    await expect(kontrol[i]).toBeFocused();
  }
}

export async function gambarTabel(page: Page, tabel: Locator, nama: string) {
  if (!process.env.P136_GAMBAR || page.context().browser()?.browserType().name() !== "chromium") return;
  await tabel.evaluate(async (el) => {
    (document.activeElement as HTMLElement | null)?.blur();
    el.scrollIntoView({ block: "center" });
    el.closest<HTMLElement>("[data-slot=table-container]")!.scrollLeft = 0;
    await new Promise((selesai) => requestAnimationFrame(() => requestAnimationFrame(selesai)));
  });
  await page.screenshot({
    path: "docs/modul/central-kitchen/qa-screenshot/p136/" + nama + "-" + page.viewportSize()!.width + ".png",
    animations: "disabled", scale: "css",
  });
}
