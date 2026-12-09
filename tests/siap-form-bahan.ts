import { expect, type Page } from "@playwright/test";

export async function tungguFormBahan(page: Page, mode: "buat" | "ubah", buka: () => Promise<unknown>) {
  if (mode === "ubah") {
    const [saldo] = await Promise.all([
      page.waitForResponse((r) => {
        const url = new URL(r.url());
        return url.pathname === "/rest/v1/ck_stok_saldo" && url.searchParams.get("jenis_item") === "eq.bahan";
      }),
      buka(),
    ]);
    expect(saldo.ok(), "Data modal bahan yang diedit berhasil dimuat").toBe(true);
    expect(new URL(saldo.url()).searchParams.get("item_id")).toMatch(/^eq\.[a-f0-9-]{36}$/);
  } else {
    await buka();
  }
  // Form baru hanya memerlukan izin harga. Form edit menunggu satuan dan saldo bahan.
  await expect(page.getByLabel("Nama bahan", { exact: true })).toBeVisible({ timeout: 25_000 });
}
