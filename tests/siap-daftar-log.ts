import { expect, type Locator, type Page } from "@playwright/test";

export async function tungguDaftarLog(page: Page) {
  const tabel = page.getByRole("table", { name: "Log Produksi", exact: true });
  await expect(tabel).toBeVisible();
  // Kartu dapat menyusut saat hasil kosong atau bertambah tinggi jika ada keterangan tambahan.
  await expect(page.getByRole("region", { name: "Produksi hari ini", exact: true })
    .getByRole("button", { name: "Segarkan", exact: true })).toBeEnabled();
  await expect(tabel).not.toHaveAttribute("aria-busy", "true");
  return tabel;
}

export async function cariDaftarLog(page: Page, kata: string) {
  const tabel = await tungguDaftarLog(page);
  const cari = page.getByRole("textbox", { name: "Cari nomor atau produk", exact: true });
  await cari.fill(kata);
  await expect(cari).toHaveValue(kata);
  return tabel;
}

export async function bukaBarisLog(baris: Locator, nama: string | RegExp) {
  await tungguDaftarLog(baris.page());
  const tombol = baris.getByRole("button", { name: nama, exact: true });
  await expect(tombol).toBeVisible();
  await tombol.click();
}
