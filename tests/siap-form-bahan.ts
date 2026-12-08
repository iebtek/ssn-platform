import { expect, type Page } from "@playwright/test";

export async function tungguFormBahan(page: Page, buka: () => Promise<unknown>) {
  const [saldo] = await Promise.all([
    page.waitForResponse((r) => {
      const url = new URL(r.url());
      return url.pathname === "/rest/v1/ck_stok_saldo" && url.searchParams.get("jenis_item") === "eq.bahan";
    }),
    buka(),
  ]);
  expect(saldo.ok(), "Data modal untuk form Bahan Baku berhasil dimuat").toBe(true);
  // Saldo, harga, dan satuan selesai terpisah. Tunggu form terpasang sebelum menguji isian.
  await expect(page.getByLabel("Nama bahan", { exact: true })).toBeVisible({ timeout: 25_000 });
}
