import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { sesiUji, storageUji } from "./local-auth.mjs";

test("callback tidak baku dan alamat tidak dikenal", async ({ browser }, info) => {
  const session = await sesiUji("qa-p1d-" + info.project.name, "owner", true);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(session) });
  try {
    const page = await context.newPage();
    for (const path of ["/masuk/,", "/masuk/%2C", "/masuk//"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/central-kitchen\/$/);
      await expect(page.getByRole("heading", { name: "Beranda Central Kitchen" })).toBeVisible();
    }
    await page.evaluate(() => sessionStorage.setItem("ssn-kembali", "/head-office/?asal=uji"));
    await page.goto("/masuk/%2C");
    await expect(page).toHaveURL(/\/head-office\/\?asal=uji$/);
    await expect(page.getByRole("heading", { name: "Dashboard Head Office" })).toBeVisible();
    for (const path of ["/salah/", "/head-office/salah/", "/central-kitchen/salah/"]) {
      expect((await page.goto(path))?.status()).toBe(404);
      await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
      await expect(page.getByText("Halaman ini bukan untuk peranmu")).toHaveCount(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
    if (process.env.P1D_SCREENSHOTS && info.project.name.startsWith("chromium")) {
      const folder = "docs/modul/produksi-ck/qa-screenshot/p1d";
      await mkdir(folder, { recursive: true });
      await page.screenshot({ path: folder + "/404-" + page.viewportSize()!.width + ".png" });
    }
    await page.getByRole("link", { name: "Kembali ke Central Kitchen" }).click();
    await expect(page.getByRole("heading", { name: "Beranda Central Kitchen" })).toBeVisible();
  } finally {
    await context.close();
  }
});

test("404 publik dan galat callback tetap terbaca", async ({ browser }, info) => {
  const context = await browser.newContext({ ...info.project.use, storageState: { cookies: [], origins: [] } });
  try {
    const page = await context.newPage();
    await page.goto("/outlet/salah/");
    await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Kembali ke Team Outlet/CK" })).toBeVisible();
    for (const prefix of ["?", "#"]) {
      await page.goto("/masuk/%2C" + prefix + "error=access_denied&error_description=BELUM_DIUNDANG");
      await expect(page.getByText("Akun Google ini belum diundang. Minta Management mengundangmu.")).toBeVisible();
      await expect(page).toHaveURL(/\/masuk\/$/);
    }
  } finally {
    await context.close();
  }
});

test("HRD kembali ke Head Office saat halaman asal memerlukan peran lain", async ({ browser }, info) => {
  const session = await sesiUji("qa-p1d-hrd-" + info.project.name, "hrd", true);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(session) });
  try {
    const page = await context.newPage();
    await page.goto("/privasi/");
    await page.evaluate(() => sessionStorage.setItem("ssn-kembali", "/head-office/pengguna/"));
    await page.goto("/masuk/,");
    await expect(page.getByRole("heading", { name: "Dashboard Head Office" })).toBeVisible();
    await expect(page).toHaveURL(/\/head-office\/$/);
  } finally {
    await context.close();
  }
});
