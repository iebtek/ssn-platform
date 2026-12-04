import { expect, type Locator, type Page } from "@playwright/test";

export const tombolBilah = (page: Page) => page.locator("[data-tombol-bilah]");
export const lainnyaBilah = (page: Page) => tombolBilah(page).getByRole("button", { name: "Lainnya", exact: true });

export async function bukaAksiBilah(page: Page, nama: string) {
  const bilah = tombolBilah(page);
  const tombol = bilah.getByRole("button", { name: nama, exact: true });
  await expect(bilah).toBeVisible();
  if ((page.viewportSize()?.width ?? 0) >= 640) return tombol;
  const tertanam = bilah.locator("button").filter({ hasText: nama }).filter({ visible: false });
  await expect.poll(async () => await tombol.isVisible() || (await tertanam.count()) > 0).toBe(true);
  if (await tombol.isVisible()) return tombol;
  await lainnyaBilah(page).click();
  return page.getByRole("menuitem", { name: nama, exact: true });
}

export async function klikAksiBilah(page: Page, nama: string) {
  await (await bukaAksiBilah(page, nama)).click();
}

export async function periksaAksiBilah(page: Page, nama: string, cek: (lokasi: Locator) => Promise<void>) {
  const aksi = await bukaAksiBilah(page, nama);
  try {
    await cek(aksi);
  } finally {
    const menu = page.getByRole("menu");
    if (await menu.isVisible()) {
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
    }
  }
}

export async function ukurPasanganBilah(bilah: Locator) {
  await expect(bilah).toBeVisible();
  const { lebar, tepi, tombol } = await bilah.evaluate((el) => {
    const kotak = el.getBoundingClientRect();
    return { lebar: kotak.width, tepi: kotak.right, tombol: [...el.querySelectorAll("button")]
      .filter((b) => Boolean(b.getClientRects().length))
      .map((b) => {
        const r = b.getBoundingClientRect();
        return { label: b.textContent, x: r.x, y: r.y, w: r.width, kanan: r.right };
      }) };
  });
  expect(tombol.length).toBeGreaterThan(0);
  for (const a of tombol) {
    expect(a.kanan, a.label ?? undefined).toBeLessThanOrEqual(tepi + 1);
    if (Math.abs(a.w - lebar) <= 1) continue;
    const pasangan = tombol.find((b) => b !== a && Math.abs(a.y - b.y) <= 1 && Math.abs(a.w - b.w) <= 1 &&
      (b.x >= a.kanan - 1 || a.x >= b.kanan - 1));
    expect(pasangan, a.label + " harus berpasangan atau selebar bilah").toBeDefined();
  }
}
