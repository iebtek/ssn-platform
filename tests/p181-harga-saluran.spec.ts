import { expect, test } from "@playwright/test";
import { data } from "./p181-fixture";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("P181 harga saluran memakai sakelar dan menyembunyikan isian saat off", async ({ page }) => {
  await page.route("**/rest/v1/rpc/outlet_pilihan", (route) => route.fulfill({ json: { mode: "semua", outlet_id: null, pilihan: data.outlets } }));
  await page.route("**/rest/v1/rpc/outlet_produk_muat", (route) => route.fulfill({ json: data }));
  await page.goto("/outlet/produk-utama/");
  const aksi = page.getByRole("button", { name: "Aksi Seblak Ori Uji", exact: true });
  const ubah = page.getByRole("button", { name: "Ubah Seblak Ori Uji", exact: true });
  await expect(aksi.or(ubah)).toBeVisible();
  if (await aksi.isVisible()) {
    await aksi.click();
    await page.getByRole("menuitem", { name: "Ubah", exact: true }).click();
  } else {
    await ubah.click();
  }
  await page.getByRole("list", { name: "Bagian formulir" }).getByRole("button", { name: /^Buka Harga dan resep,/ }).click();
  const sakelar = page.getByRole("switch", { name: "Harga saluran", exact: true });
  await expect(sakelar).toBeChecked();
  await expect(page.getByRole("textbox", { name: "GrabFood" })).toBeVisible();
  await sakelar.click();
  await expect(page.getByRole("textbox", { name: "GrabFood" })).toHaveCount(0);
});
