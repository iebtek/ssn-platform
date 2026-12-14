import { expect, test } from "@playwright/test";
import { buttonVariants as gayaAplikasi } from "../apps/web/app/gaya/b/_ui/button";
import { buttonVariants as gayaBersama } from "../packages/ui/src/components/button";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("kedua varian destructive memakai merah utama dan teks putih saat hover", async ({ page, hasTouch }) => {
  test.skip(hasTouch, "Hover pointer diuji pada profil laptop.");
  await page.goto("/head-office/dashboard-hrd/");
  await expect(page.getByRole("heading", { name: "Beranda HRD" })).toBeVisible();
  await page.evaluate((kelas) => {
    const tempat = document.createElement("div");
    tempat.style.cssText = "position:fixed;top:120px;right:24px;z-index:100;display:grid;gap:8px";
    for (const [nama, className] of Object.entries(kelas)) {
      const tombol = document.createElement("button");
      tombol.textContent = nama;
      tombol.className = className;
      tempat.append(tombol);
    }
    document.body.append(tempat);
  }, {
    "Tombol aplikasi": gayaAplikasi({ variant: "destructive" }),
    "Tombol bersama": gayaBersama({ variant: "destructive" }),
  });

  for (const gelap of [false, true]) {
    await page.evaluate((nilai) => document.documentElement.classList.toggle("dark", nilai), gelap);
    for (const nama of ["Tombol aplikasi", "Tombol bersama"]) {
      await page.mouse.move(0, 0);
      const tombol = page.getByRole("button", { name: nama, exact: true });
      const utama = await tombol.evaluate((el) => {
        const sampel = document.createElement("span");
        sampel.style.backgroundColor = "var(--primary)";
        el.append(sampel);
        const hasil = getComputedStyle(sampel).backgroundColor;
        sampel.remove();
        return hasil;
      });
      await expect(tombol).toHaveCSS("background-color", utama);
      await expect(tombol).toHaveCSS("color", "rgb(255, 255, 255)");
      await expect(tombol).toHaveCSS("box-shadow", "none");
      await tombol.hover();
      await expect(tombol).not.toHaveCSS("box-shadow", "none");
      await expect(tombol).toHaveCSS("background-color", utama);
      await expect(tombol).toHaveCSS("color", "rgb(255, 255, 255)");
    }
  }
});
