import { acuanContohUntukTes } from "./p11c-contoh-fixture";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("Acuan memberi peringatan ketika hasil standar melampaui hasil real awal", async ({ page }, info) => {
  await acuanContohUntukTes(page);
  await page.goto("/central-kitchen/acuan-produksi/");
  await page.getByRole("button", { name: "Ubah [Contoh] Bumbu Kencur", exact: true }).click();
  await page.getByLabel("Hasil standar per batch").fill("26000");
  await page.getByRole("button", { name: "Aktifkan", exact: true }).click();
  const aktivasi = page.getByRole("dialog", { name: "Aktifkan resep" });
  await aktivasi.getByLabel("Alasan perubahan").fill("Uji hasil standar");
  await aktivasi.getByRole("button", { name: "Aktifkan versi", exact: true }).click();
  await expect(aktivasi).toBeHidden();
  const pesan = page.getByRole("status").filter({ hasText: "Versi 2 berhasil diaktifkan." });
  await expect(pesan).toContainText("Hasil standar lebih besar dari hasil real awal.");
  const versiBaru = page.getByRole("table", { name: "Riwayat versi" }).getByRole("row")
    .filter({ has: page.getByRole("button", { name: "Versi 2", exact: true }) });
  await expect(versiBaru.getByText("Aktif", { exact: true })).toBeVisible();
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (process.env.P9M_GAMBAR && info.project.name.startsWith("chromium")) {
    await pesan.scrollIntoViewIfNeeded();
    await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p9m/acuan-peringatan-" + lebar + ".png", animations: "disabled" });
  }
});
