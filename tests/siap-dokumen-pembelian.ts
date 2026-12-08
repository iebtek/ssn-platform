import { expect, type Page } from "@playwright/test";

export async function tungguDokumenPembelian(page: Page) {
  // Baris dokumen dan data master dimuat bersama. Respons baris saja belum menutup kerangka.
  await expect(page.getByRole("status").filter({ hasText: "Memuat dokumen…" }))
    .toBeHidden({ timeout: 25_000 });
}
