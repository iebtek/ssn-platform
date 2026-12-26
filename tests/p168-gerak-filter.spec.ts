import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

async function siapkan(page: Page) {
  await page.route("**/rest/v1/rpc/**", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/**", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/peran_saya", (route) => route.fulfill({ json: "crew" }));
  await page.route("**/rpc/hrd_team_outlet", (route) => route.fulfill({ json: true }));
  await page.route("**/rpc/hrd_boleh_ajukan_kompensasi", (route) => route.fulfill({ json: true }));
  await page.route("**/rpc/hrd_outlet", (route) => route.fulfill({ json: [{ id: "01", nama: "Outlet Uji" }] }));
  await page.addInitScript(() => localStorage.setItem("ssn-sidebar-aplikasi", "terbuka"));
  await page.goto("/outlet/pengajuan-saya/");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const isian = page.locator("input.rupa-isian").first();
  if (await isian.count()) await expect(isian).toHaveCSS("transition-duration", "0.12s");
}

async function ukurGerak(page: Page, panel: string, durasi: string) {
  const elemen = page.locator(panel).last();
  await expect(elemen).toBeVisible();
  await expect.poll(async () => elemen.evaluate((el) => {
    const gaya = getComputedStyle(el);
    return [gaya.animationName, gaya.animationDuration];
  })).toEqual(["ssn-dropdown-masuk", durasi]);
}

test("panel filter dan pagar panel bersama bergerak saat dibuka", async ({ page }) => {
  await siapkan(page);

  await page.getByRole("button", { name: "Filter Jenis", exact: true }).click();
  await ukurGerak(page, '[data-slot="faceted-content"]', "0.12s");
  await expect(page.getByRole("button", { name: "Filter Jenis", exact: true })).toHaveCSS("border-style", "solid");
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Bulan", exact: true }).click();
  await ukurGerak(page, '[data-slot="popover-content"]', "0.12s");
  await page.keyboard.press("Escape");

  if (page.viewportSize()!.width < 768) {
    await page.getByRole("button", { name: "Tutup menu", exact: true }).click();
    await page.locator('header [data-sidebar="trigger"]').click();
    const laci = page.locator('[data-slot="sheet-content"][data-sidebar="sidebar"]');
    await expect(laci).toHaveCSS("animation-name", "ssn-laci-masuk");
    await expect(laci).toHaveCSS("animation-duration", "0.2s");
    await expect(page.locator('[data-slot="sheet-overlay"]')).toHaveCSS("animation-name", "ssn-latar-masuk");
  }
});

test("gerak panel filter mati saat reduced motion aktif", async ({ page }) => {
  await siapkan(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Filter Status", exact: true }).click();
  await expect(page.locator('[data-slot="faceted-content"]').last()).toHaveCSS("animation-name", "none");
});
