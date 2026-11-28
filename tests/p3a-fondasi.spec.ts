import { expect, test } from "@playwright/test";

test("P3a · sembunyikan harga jika database menolak izin", async ({ page }) => {
  await page.route("**/rest/v1/rpc/boleh_lihat_harga", (route) =>
    route.fulfill({ contentType: "application/json", body: "false" }),
  );
  const izin = page.waitForResponse("**/rest/v1/rpc/boleh_lihat_harga");
  await page.goto("/central-kitchen/contoh-komponen/");
  await izin;
  await page.getByRole("button", { name: "Buat dokumen" }).click();
  await expect(page.getByRole("region", { name: "Ringkasan" })).toBeVisible();
  await expect(page.getByText(/Harga per pak/)).toHaveCount(0);
});
