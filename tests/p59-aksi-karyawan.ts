import { expect, type Page } from "@playwright/test";

function barisKaryawan(page: Page, pengajuan: boolean) {
  const daftar = page.getByRole("table", { name: "Data Karyawan", exact: true }).getByRole("row");
  const menunggu = page.getByRole("cell", { name: "Menunggu", exact: true });
  return daftar.filter(pengajuan ? { has: menunggu } : { hasNot: menunggu });
}

export async function lihatKaryawanDariMenu(page: Page, nama: string) {
  await barisKaryawan(page, false).getByRole("button", { name: "Aksi " + nama, exact: true }).click();
  await page.getByRole("menuitem", { name: "Lihat detail", exact: true }).click();
}

export async function bukaPengajuanKaryawan(page: Page, nama: string) {
  const baris = barisKaryawan(page, true);
  const menu = baris.getByRole("button", { name: "Aksi " + nama, exact: true });
  const langsung = baris.getByRole("button", { name: "Periksa pengajuan " + nama, exact: true });
  await expect(menu.or(langsung)).toBeVisible();
  if (await menu.isVisible()) {
    await menu.click();
    await page.getByRole("menuitem", { name: "Periksa pengajuan", exact: true }).click();
  } else {
    await langsung.click();
  }
}
