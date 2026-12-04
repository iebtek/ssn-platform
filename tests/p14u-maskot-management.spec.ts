import { mkdir, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const folderQA = "docs/modul/produksi-ck/qa-screenshot/p14u";

async function bukti(page: Page, nama: string, ambil: boolean, mask = false) {
  if (!ambil || process.env.P14U_GAMBAR !== "1") return;
  await mkdir(folderQA, { recursive: true });
  const privasi = mask ? [page.locator("tbody td:first-child > span"),
    page.getByRole("button", { name: /Menu akun/ }).locator(".truncate")] : [];
  await page.screenshot({ path: join(folderQA, nama + ".png"), animations: "disabled", scale: "css",
    mask: privasi, maskColor: "#888888" });
}

test("P14u · sumber aplikasi bebas label peran lama", async () => {
  for (const akar of ["apps/web/app", "packages/domain/src"]) {
    const daftar = await readdir(akar, { recursive: true, withFileTypes: true });
    for (const berkas of daftar.filter((entri) => entri.isFile() && /\.[cm]?[jt]sx?$/.test(entri.name))) {
      const jalur = join(berkas.parentPath, berkas.name);
      expect(await readFile(jalur, "utf8"), jalur).not.toMatch(/\bOwner\b/);
    }
  }
});

test.describe("P14u · Masuk tanpa sesi", () => {
  test.use({ storageState: { cookies: [], origins: [] }, colorScheme: "light" });

  test("Masuk menampilkan Management dan melayani maskot acuan", async ({ page }, info) => {
    await page.goto("/masuk/");
    await expect(page.getByText("Pakai akun Google yang sudah diundang Management.")).toBeVisible();
    await expect(page.getByRole("img", { name: "Seblak Ngambek" })).toHaveJSProperty("naturalWidth", 920);
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "/brand/maskot.png");
    const maskot = await page.request.get("/brand/maskot.png");
    expect(maskot.ok()).toBe(true);
    expect((await maskot.body()).equals(await readFile("docs/modul/produksi-ck/referensi-maskot/maskot-bersih.png"))).toBe(true);
    await bukti(page, "masuk-1280", info.project.name === "chromium-1280");
  });
});

test.describe("P14u · label pada akun dan daftar Pengguna", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")), colorScheme: "light" });

  test("Management tetap bisa membuka Pengguna", async ({ page }, info) => {
    await page.goto("/head-office/pengguna/");
    await expect(page.getByRole("heading", { name: "Pengguna", exact: true })).toBeVisible();
    await expect(page.getByRole("table").getByRole("cell", { name: /\bManagement\b/ }).first()).toBeVisible();
    const hp = page.viewportSize()?.width === 360;
    const toggle = page.locator('[data-sidebar="trigger"]');
    if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("button", { name: /Menu akun/ }).getByText("Management", { exact: true })).toBeVisible();
    if (!hp) {
      await bukti(page, "pengguna-1280", true, true);
      await toggle.click();
      const maskot = page.getByRole("img", { name: "Kepala maskot Seblak Ngambek" });
      await expect(maskot).toBeVisible();
      await expect(maskot).toHaveCSS("width", "32px");
      await expect(maskot).toHaveJSProperty("naturalWidth", 192);
      return;
    }

    await page.goto("/head-office/");
    await expect(page.getByRole("heading", { name: "Dashboard Head Office", exact: true })).toBeVisible();
    if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
    const akun = page.getByRole("button", { name: /Menu akun/ }).getByText("Management", { exact: true });
    await expect(akun).toBeVisible();
    const ambil = info.project.name === "chromium-360";
    await bukti(page, "menu-samping-360-terang", ambil, true);
    await page.evaluate(() => localStorage.setItem("ssn-theme", "dark"));
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    if (await toggle.getAttribute("aria-expanded") !== "true") await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(akun).toBeVisible();
    await bukti(page, "menu-samping-360-gelap", ambil, true);
  });
});
