import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { gambarP89 } from "./p89-bukti";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("popup tolak foto menampilkan status berikon dan mempertahankan alasan wajib", async ({ page }) => {
  const tanggal = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
  await page.route("**/rest/v1/rpc/hrd_p48_foto", (route) => route.fulfill({ json: [{
    sumber: "crew", subjek: "P89-FOTO", tanggal, nama: "Crew Uji Foto", terkunci: false, status: "belum",
    outlet_id: "01", outlet: "Outlet Uji", bukti: [], masuk: null, pulang: null, atribut: [],
    alasan: null, revisi: null,
  }] }));
  const lebar = page.viewportSize()!.width;
  await page.setViewportSize({ width: lebar, height: lebar === 360 ? 520 : 720 });
  await page.goto("/head-office/periksa-foto/");
  await page.getByRole("button", { name: "Tolak Crew Uji Foto", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: /Tolak absen Crew Uji Foto/ });
  const status = dialog.getByText("Menunggu HRD", { exact: true });
  await expect(status).toHaveClass(/bg-warning/);
  await expect(status.locator("svg")).toHaveCount(1);
  const tolak = dialog.getByRole("button", { name: "Tolak absen", exact: true });
  await expect(tolak).toBeDisabled();
  await dialog.getByRole("textbox", { name: /Alasan/ }).fill("  ");
  await expect(tolak).toBeDisabled();
  await dialog.getByRole("textbox", { name: /Alasan/ }).fill("Alasan contoh");
  await expect(tolak).toBeEnabled();
  await expect(tolak).toBeInViewport();
  await gambarP89(page, "revisi2-popup-tolak-foto");
});
