import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const pengaturan = "/head-office/pengaturan-wallet/";
const alamatLama = "/head-office/kompensasi/";
const transfer = "/head-office/transfer-karyawan/";

for (const peran of ["owner", "finance", "manager"] as const) {
  test.describe(peran, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran)) });

    if (peran !== "manager") test("peringatan Wallet mengikuti peran dan ukuran layar", async ({ page }, info) => {
      const width = page.viewportSize()!.width;
      await page.setViewportSize({ width, height: 720 });
      await page.route("**/rpc/fin_ringkasan_wallet", (r) => r.fulfill({ json: {
        tersambung: false, terputus_pada: "2026-12-11T01:00:00Z", menunggu: 3,
      } }));
      for (const [layar, path] of [["supplier", "/head-office/pembayaran-supplier/"], ["transfer", transfer]]) {
        await page.goto(path);
        const kotak = page.getByRole("status").filter({ hasText: "Sambungan Wallet terputus sejak" });
        await expect(kotak).toBeVisible();
        await expect(kotak).toHaveClass(/bg-warning/);
        const tautan = kotak.getByRole("link", { name: /Cara menyambungkan/ });
        if (peran === "owner") {
          await expect(tautan).toHaveAttribute("href", pengaturan + "#sambungan");
          const judul = kotak.getByText(/Sambungan Wallet terputus sejak/);
          const akhir = kotak.getByText("3 kiriman tertahan.", { exact: true });
          const posisi = (await tautan.boundingBox())!;
          if (width === 360) {
            const baris = (await akhir.boundingBox())!;
            expect(posisi.y).toBeGreaterThanOrEqual(baris.y + baris.height);
          } else {
            const kotakAtas = (await kotak.boundingBox())!;
            const judulAtas = (await judul.boundingBox())!;
            expect(posisi.x).toBeGreaterThan(judulAtas.x + judulAtas.width);
            expect(Math.abs(posisi.y + posisi.height / 2 - kotakAtas.y - kotakAtas.height / 2)).toBeLessThan(2);
          }
        } else await expect(tautan).toHaveCount(0);

        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        if (!process.env.P102_GAMBAR || !info.project.name.startsWith("chromium")) continue;
        const tema = page.getByRole("button", { name: "Ganti tema terang atau gelap" });
        const gambar = (warna: string) => kotak.screenshot({
          path: `docs/modul/finance/qa-screenshot/p102/kotak-${layar}-${peran}-${width}-${warna}.png`,
          animations: "disabled",
        });
        await gambar("terang");
        await tema.click();
        await expect(page.locator("html")).toHaveClass(/\bdark\b/);
        await gambar("gelap");
        await tema.click();
      }
      if (peran === "finance") {
        await page.goto(pengaturan);
        await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
      }
    });

    test("Kompensasi tetap bisa dibuka lewat tab dan alamat lama", async ({ page }) => {
      await page.goto("/head-office/");
      const grup = page.getByRole("region", { name: "Finance", exact: true });
      await expect(grup.getByRole("link")).toHaveCount(1);
      await grup.getByRole("link", { name: "Buka pembayaran" }).click();
      await expect(page).toHaveURL(/\/head-office\/transfer-karyawan\/\?tab=kompensasi$/);
      await expect(page.getByRole("tab", { name: /^Kompensasi/ })).toHaveAttribute("aria-selected", "true");
      await page.goto(alamatLama);
      await expect(page).toHaveURL(/\/head-office\/transfer-karyawan\/\?tab=kompensasi$/);
      await expect(page.getByRole("tab", { name: /^Kompensasi/ })).toHaveAttribute("aria-selected", "true");
    });
  });
}

test("alamat Kompensasi lama mengikuti penolakan akses Transfer karyawan untuk HRD", async ({ browser }) => {
  const konteks = await browser.newContext({ storageState: await storagePeran("hrd") });
  try {
    const page = await konteks.newPage();
    for (const path of [transfer, alamatLama]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
      await expect(page).toHaveURL(new RegExp(path + "$"));
    }
  } finally {
    await konteks.close();
  }
});
