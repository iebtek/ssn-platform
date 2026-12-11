import type { Page } from "@playwright/test";

export async function lihatKaryawanDariMenu(page: Page, nama: string) {
  await page.getByRole("button", { name: "Aksi " + nama, exact: true }).click();
  await page.getByRole("menuitem", { name: "Lihat detail", exact: true }).click();
}
