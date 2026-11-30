import { expect, type Page } from "@playwright/test";

export async function cariDataInduk(page: Page, judul: string, nama: string) {
  const tabel = page.getByRole("table", { name: judul, exact: true });
  await expect(tabel).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Memuat dokumen…" })).toHaveCount(0);
  const cari = page.getByRole("searchbox", { name: "Cari", exact: true });
  // WebKit perlu peristiwa tombol pada isian terkontrol yang baru dipasang setelah form ditutup.
  await cari.fill("");
  await cari.pressSequentially(nama);
  await expect(cari).toHaveValue(nama);
  const baris = tabel.getByRole("row").filter({ has: page.getByRole("cell", { name: nama, exact: true }) });
  await expect(baris).toBeVisible();
  return baris;
}
