import { expect, test } from "@playwright/test";

test("Alamat lama Inventori Stok meneruskan parameter dan fragmen", async ({ page }) => {
  const parameter = "?bahan=contoh%20ayam&filter=aktif&filter=minus#stok";
  await page.goto("/central-kitchen/daftar-stok/" + parameter);
  await expect(page).toHaveURL((url) => url.pathname + url.search + url.hash === "/central-kitchen/inventori-stok/" + parameter);
  await expect(page.getByRole("heading", { name: "Inventori Stok", exact: true, level: 1 })).toBeVisible();
  await expect(page.getByRole("table", { name: "Inventori Stok", exact: true })).toBeVisible();
  if (process.env.P9R_GAMBAR && test.info().project.name.startsWith("chromium")) {
    // Gunakan pencarian kosong supaya tangkapan tidak memuat data lokal yang pernah dipakai tes lain.
    await page.getByRole("textbox", { name: "Cari barang", exact: true }).fill("p9r-tanpa-hasil");
    await expect(page.getByText("Tidak ada hasil yang cocok", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Hapus pencarian dan filter", exact: true })).toBeVisible();
    await page.screenshot({ path: `docs/modul/produksi-ck/qa-screenshot/p9r/inventori-stok-${page.viewportSize()!.width}.png`, animations: "disabled" });
  }
});
