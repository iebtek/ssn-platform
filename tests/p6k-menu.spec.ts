import { expect, test } from "@playwright/test";

test("Menu CK menunjukkan menu kerja dan menyembunyikan halaman contoh", async ({ page }) => {
  await page.goto("/central-kitchen/");
  await page.getByRole("heading", { name: "Beranda Central Kitchen" }).waitFor();
  await page.getByRole("button", { name: "Buka atau tutup menu", exact: true }).click();
  const sidebar = page.getByRole("navigation", { name: "Menu Central Kitchen", exact: true });
  await expect(sidebar.locator("[data-sidebar=group-label]").filter({ hasText: /^Data Utama$/ })).toBeVisible();
  await expect(sidebar.getByText(/Contoh gaya|Contoh komponen|Contoh stok|Contoh faktur/i)).toHaveCount(0);
  await page.keyboard.press("Escape");
  const pemicu = page.getByRole("button", { name: /Cari menu/ });
  await pemicu.click();
  const dialog = page.getByRole("dialog", { name: "Cari menu" });
  const pencarian = dialog.getByRole("combobox");
  const tutup = dialog.getByRole("button", { name: "Tutup", exact: true });
  await expect(tutup).toHaveCSS("width", "36px");
  await expect(pencarian).toBeFocused();
  await tutup.click();
  await expect(dialog).toBeHidden();
  await expect(pemicu).toBeFocused();
  await pemicu.click();
  await pencarian.fill("Contoh");
  await expect(dialog.getByText("Menu tidak ditemukan.")).toBeVisible();
  await expect(dialog.getByRole("option")).toHaveCount(0);
  await pencarian.fill("Inventori Stok");
  await expect(dialog.getByRole("option", { name: "Inventori Stok" })).toBeVisible();
  if (process.env.P6K_SCREENSHOTS) {
    await page.screenshot({
      path: "docs/modul/produksi-ck/qa-screenshot/p6k/menu-chromium-360.png",
      animations: "disabled",
    });
  }
});
