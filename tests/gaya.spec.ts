import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function checkWidth(page: Page) {
  const width = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(width[0]).toBe(width[1]);
  expect(width[1]).toBe(page.viewportSize()?.width);
}
async function checkAccessibility(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.map((v) => ({ rule: v.id, nodes: v.nodes.map((n) => [n.target, n.failureSummary]) })),
  ).toEqual([]);
}

test("Navigasi, pencarian menu dan pemilih empat workspace", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const width = page.viewportSize()!.width;
  const mobile = width === 360;
  const menu = page.locator("header").getByRole("button", { name: "Buka atau tutup menu" });
  const chooser = page.getByRole("button", { name: /^Pilih workspace/ });
  async function inspect() {
    await page.evaluate(async () => {
      await document.fonts.ready;
      const bergerak = document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity);
      await Promise.allSettled(bergerak.map((a) => a.finished));
    });
    await checkWidth(page);
    await checkAccessibility(page);
  }
  async function switchWorkspace(name: string) {
    if (mobile) await menu.click();
    await chooser.click();
    await page.getByRole("menuitem", { name: new RegExp("^" + name + " ") }).click();
    await expect(page.getByRole("navigation", { name: "Jejak halaman" })).toContainText(name);
  }
  async function searchMenu(term: string) {
    await page.getByRole("button", { name: "Cari menu" }).click();
    const dialog = page.getByRole("dialog", { name: "Cari menu" });
    await dialog.getByRole("combobox").fill(term);
    return dialog;
  }
  // Data pengumuman dari tes lain dapat mengubah tampilan saat audit navigasi berjalan.
  await page.route("**/rpc/hrd_pengumuman", (r) => r.fulfill({ json: [] }));
  await page.route("**/rpc/hrd_pemberitahuan", (r) => r.fulfill({ json: { pesan: [], belum: 0 } }));
  expect((await page.goto("/"))?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Beranda Head Office" })).toBeVisible();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  const toggle = page.getByRole("button", { name: "Ganti tema terang atau gelap" });
  await toggle.click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await toggle.click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  if (!mobile) {
    await expect(page.getByAltText("Kepala maskot Seblak Ngambek")).toBeVisible();
    const icon = chooser.locator(".workspace-icon");
    await expect(chooser).toHaveCSS("width", "36px");
    expect(await chooser.boundingBox()).toEqual(await icon.boundingBox());
    await inspect();
    await switchWorkspace("Central Kitchen");
    await expect(page.getByRole("navigation", { name: "Menu Central Kitchen" })
      .getByRole("link", { name: "Inventori Stok" })).toBeVisible();
    await menu.click();
  }
  if (!mobile) {
    for (const [breakpoint, side] of [
      [1199, "bottom"],
      [1200, "right"],
    ] as const) {
      await page.setViewportSize({ width: breakpoint, height: 900 });
      await chooser.click();
      await expect(page.getByRole("menu")).toHaveAttribute("data-side", side);
      await page.keyboard.press("Escape");
    }
    await page.setViewportSize({ width, height: 900 });
  }
  await inspect();
  if (mobile) await switchWorkspace("Central Kitchen");
  if (mobile) await menu.click();
  await expect(page.getByAltText("Snara Food", { exact: true })).toBeVisible();
  const stokLabel = page.getByRole("navigation", { name: "Menu Central Kitchen" })
    .locator("[data-sidebar=group-label]").filter({ hasText: /^Stok$/ });
  await expect(stokLabel).toBeVisible();
  await inspect();
  const card = await chooser.boundingBox();
  const panel = (await page.locator("aside").count())
    ? await page.locator("aside").locator("..").boundingBox()
    : null;
  await chooser.click();
  const popup = page.getByRole("menu").filter({ hasText: "Area kerja" });
  await expect(popup).toHaveAttribute("data-side", mobile ? "bottom" : "right");
  await expect(popup).toHaveCSS("width", "280px");
  await expect(popup.getByRole("menuitem")).toHaveText([
    "Crew Aktivitas karyawan",
    "Outlet Operasional outlet",
    "Central Kitchen Operasional dapur",
    "Head Office Operasional kantor",
  ]);
  await expect
    .poll(async () => {
      const box = await popup.boundingBox();
      if (!box || !card) return Infinity;
      return mobile
        ? Math.abs(box.y - card.y - card.height - 8)
        : Math.max(Math.abs(box.x - panel!.x - panel!.width - 12), Math.abs(box.y - card.y));
    })
    .toBeLessThan(2);
  await expect(popup.getByRole("menuitem", { name: /Central Kitchen/ })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await inspect();
  await popup.getByRole("menuitem", { name: /Crew/ }).hover();
  await checkAccessibility(page);
  await page.getByRole("menuitem", { name: "Crew Aktivitas karyawan" }).click();
  await expect(page.getByRole("heading", { name: /^Halo,/ })).toBeVisible();
  await inspect();
  const missing = await searchMenu("Faktur Pembelian");
  await expect(missing.getByText("Menu tidak ditemukan.")).toBeVisible();
  await missing.getByRole("combobox").fill("Data diri");
  await expect(missing.getByRole("option", { name: "Data diri", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await switchWorkspace("Head Office");
  await expect(page.getByRole("heading", { name: "Beranda Head Office" })).toBeVisible();
  await inspect();
  await expect(page.locator("main").getByRole("link", { name: "Request jemput barang" })).toHaveCount(0);
  const jemput = await searchMenu("Request jemput barang");
  await expect(jemput.getByText("Menu tidak ditemukan.")).toBeVisible();
  await page.keyboard.press("Escape");
  await switchWorkspace("Central Kitchen");
  if (!mobile) {
    const menuCK = page.getByRole("navigation", { name: "Menu Central Kitchen" });
    await expect(menuCK.locator("[data-sidebar=group-label]"))
      .toHaveText(["Ruang kerja", "Data Utama", "Stok", "Pembelian", "Produksi", "Penjualan"]);
    await expect(menuCK.getByRole("link", { name: "Acuan Produksi", exact: true }).locator("svg.lucide-notebook-text"))
      .toHaveCount(1);
  }
  const dialog = await searchMenu("Inventori Stok");
  await dialog.getByRole("option", { name: "Inventori Stok" }).click();
  await expect(page.getByRole("heading", { name: "Inventori Stok" })).toBeVisible();
  const crumbs = page.getByRole("navigation", { name: "Jejak halaman" });
  await expect(crumbs.locator("[data-slot=breadcrumb-item]")).toHaveText([
    "Central Kitchen",
    "Stok",
    "Inventori Stok",
  ]);
  await crumbs.getByRole("link", { name: "Central Kitchen" }).click();
  await expect(page.getByRole("heading", { name: "Beranda Central Kitchen" })).toBeVisible();
  if (mobile) await menu.click();
  const activeStock = page
    .getByRole("navigation", { name: "Menu Central Kitchen" })
    .getByRole("link", { name: "Inventori Stok" });
  await activeStock.click();
  if (mobile) await menu.click();
  await expect(activeStock).toHaveAttribute("aria-current", "page");
  await expect(stokLabel).toBeVisible();
  await page.mouse.move(0, 0);
  await inspect();
  if (mobile) await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/central-kitchen\/inventori-stok\/$/);
  await expect(page.getByRole("heading", { name: "Inventori Stok", level: 1, exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
