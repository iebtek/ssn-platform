import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const mockup = pathToFileURL(
  resolve("docs/modul/produksi-ck/referensi-owner-tinjauan-28nov/mockup-revisi-28nov.html"),
).href;

for (const tema of ["light", "dark"]) {
  test("Putaran C · Data Utama dan breadcrumb CK · " + tema, async ({ page, browser }, info) => {
    const acuan = await browser.newPage({ viewport: page.viewportSize()! });
    await acuan.goto(mockup);
    const menuAcuan = acuan.locator(".topbar [role=menu]");
    await expect(menuAcuan.locator(".cur")).toHaveText("Daftar Stok");
    const daftarStok = await menuAcuan.locator("div").allTextContents();

    await page.addInitScript((nilai) => localStorage.setItem("ssn-theme", nilai), tema);
    await acuan.evaluate((nilai) => {
      document.documentElement.dataset.theme = nilai;
    }, tema);
    await page.goto("/central-kitchen/daftar-stok/");
    await expect(page.locator("html")).toHaveClass(tema === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b)/);

    const jejak = page.getByRole("navigation", { name: "Jejak halaman" });
    const beranda = jejak.getByRole("link", { name: "Central Kitchen", exact: true });
    const stok = jejak.getByRole("button", { name: "Stok", exact: true });
    await expect(beranda).toHaveAttribute("href", "/central-kitchen/");
    await beranda.focus();
    await expect(beranda).toHaveCSS("text-decoration-line", "underline");
    await stok.focus();
    await expect(stok).toHaveCSS("text-decoration-line", "underline");
    await page.keyboard.press("Enter");
    const menu = page.getByRole("menu");
    await expect(menu.getByRole("menuitem")).toHaveText(daftarStok);
    const aktif = menu.getByRole("menuitem", { name: "Daftar Stok" });
    await expect(aktif).toHaveAttribute("aria-current", "page");
    await expect(aktif).toHaveCSS("font-weight", "600");
    if (
      process.env.P4_SCREENSHOTS &&
      info.project.name.startsWith("chromium") &&
      (tema === "light" || info.project.name === "chromium-1280")
    ) {
      await page.screenshot({
        path: `docs/modul/produksi-ck/qa-screenshot/p4/putaran-c-${info.project.name}-${tema}-breadcrumb.png`,
        animations: "disabled",
      });
    }
    await expect(aktif).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(menu.getByRole("menuitem", { name: "Stok Opname" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/stok-opname\/$/);

    await page.goto("/central-kitchen/bahan-baku/");
    await expect(jejak.locator("[data-slot=breadcrumb-item]")).toHaveText([
      "Central Kitchen",
      "Data Utama",
      "Bahan Baku",
    ]);
    await jejak.getByRole("button", { name: "Data Utama" }).click();
    await expect(menu.getByRole("menuitem")).toHaveText(["Bahan Baku", "Supplier"]);
    await menu.getByRole("menuitem", { name: "Supplier" }).click();
    await expect(page).toHaveURL(/\/supplier\/$/);
    await expect(jejak).toContainText("Data Utama");

    const sidebar = page.getByRole("button", { name: "Buka atau tutup menu", exact: true });
    if ((await sidebar.getAttribute("aria-expanded")) === "false") await sidebar.click();
    const navigasi = page.getByRole("navigation", { name: "Menu Central Kitchen", exact: true });
    const grup = navigasi.locator(":scope > ul > li");
    await expect(grup.nth(0)).toContainText("Beranda Central Kitchen");
    await expect(grup.nth(1)).toContainText("Data Utama");
    await expect(navigasi.getByRole("link", { name: "Supplier", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await navigasi.getByRole("button", { name: "Pembelian", exact: true }).click();
    await expect(navigasi.getByRole("link", { name: "Supplier", exact: true })).toHaveCount(1);
    await expect(navigasi.getByText("Contoh gaya", { exact: true })).toHaveCount(0);
    await expect(navigasi.getByText(/Contoh (stok|faktur|komponen)/i)).toHaveCount(0);
    if (
      process.env.P4_SCREENSHOTS &&
      info.project.name.startsWith("chromium") &&
      (tema === "light" || info.project.name === "chromium-1280")
    ) {
      await page.screenshot({
        path: `docs/modul/produksi-ck/qa-screenshot/p4/putaran-c-${info.project.name}-${tema}-data-utama.png`,
        animations: "disabled",
      });
    }
    if (page.viewportSize()!.width === 360) {
      await page.keyboard.press("Escape");
      await expect(navigasi).toBeHidden();
    }
    await beranda.click();
    await expect(page).toHaveURL(/\/central-kitchen\/$/);
    await acuan.close();
  });
}
