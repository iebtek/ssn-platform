import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const folderQA = "docs/modul/produksi-ck/qa-screenshot/p14u";
const acuan = "docs/modul/produksi-ck/referensi-maskot";

async function bukti(page: Page, nama: string, ambil: boolean, sembunyikanAkun = false) {
  if (!ambil || process.env.P14U_GAMBAR !== "1") return;
  await mkdir(folderQA, { recursive: true });
  await page.screenshot({ path: join(folderQA, nama + ".png"), animations: "disabled", scale: "css",
    mask: sembunyikanAkun ? [page.getByRole("button", { name: /Menu akun/ }).locator(".truncate")] : [],
    maskColor: "#888888" });
}

test.describe("P14u · Masuk tanpa sesi", () => {
  test.use({ storageState: { cookies: [], origins: [] }, colorScheme: "light" });

  test("Masuk memakai maskot dan logo bersih sesuai acuan", async ({ page }, info) => {
    await page.goto("/masuk/");
    const logo = page.getByRole("img", { name: "Seblak Ngambek" });
    await expect(logo).toHaveJSProperty("naturalWidth", 920);
    await expect(logo).toHaveJSProperty("naturalHeight", 470);
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "/brand/maskot.png");
    for (const aset of ["maskot", "logo"]) {
      const respons = await page.request.get(`/brand/${aset}.png`);
      expect(respons.ok()).toBe(true);
      expect((await respons.body()).equals(await readFile(join(acuan, aset + "-bersih.png")))).toBe(true);
    }
    await bukti(page, "masuk-1280", info.project.name === "chromium-1280");
  });
});

test.describe("P14u · Logo menu samping", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")), colorScheme: "light" });

  test("Menu samping memakai logo lengkap dan maskot ciut", async ({ page }, info) => {
    await page.goto("/head-office/");
    await expect(page.getByRole("heading", { name: "Dashboard Head Office", exact: true })).toBeVisible();
    const hp = page.viewportSize()?.width === 360;
    const toggle = page.locator('[data-sidebar="trigger"]');
    const logo = page.getByRole("img", { name: "Seblak Ngambek", exact: true });
    if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
    await expect(logo).toHaveJSProperty("naturalWidth", 920);
    await expect(logo).toBeVisible();

    if (!hp) {
      await bukti(page, "menu-samping-terbuka-1280-terang", true, true);
      await toggle.click();
      const maskot = page.getByRole("img", { name: "Kepala maskot Seblak Ngambek" });
      await expect(maskot).toBeVisible();
      await expect(maskot).toHaveCSS("width", "32px");
      await expect(maskot).toHaveJSProperty("naturalWidth", 192);
      return;
    }

    const ambil = info.project.name === "chromium-360";
    await bukti(page, "menu-samping-360-terang", ambil, true);
    await page.evaluate(() => localStorage.setItem("ssn-theme", "dark"));
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
    await expect(logo).toBeVisible();
    await bukti(page, "menu-samping-360-gelap", ambil, true);
  });
});
