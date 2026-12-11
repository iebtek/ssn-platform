import { expect, type Page } from "@playwright/test";

export async function lihatKaryawanDariMenu(page: Page, nama: string) {
  await page.getByRole("button", { name: "Aksi " + nama, exact: true }).click();
  await page.getByRole("menuitem", { name: "Lihat detail", exact: true }).click();
}


export async function bukaPengajuanKaryawan(page: Page, nama: string) {
  const menu = page.getByRole("button", { name: "Aksi " + nama, exact: true });
  const langsung = page.getByRole("button", { name: "Periksa pengajuan " + nama, exact: true });
  await expect(menu.or(langsung)).toBeVisible();
  if (await menu.isVisible()) {
    await menu.click();
    await page.getByRole("menuitem", { name: "Periksa pengajuan", exact: true }).click();
  } else {
    await langsung.click();
  }
}
