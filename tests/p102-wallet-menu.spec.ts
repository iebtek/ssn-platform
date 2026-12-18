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
        const bantuan = kotak.getByRole("button", { name: "Cara menyambungkan", exact: true });
        if (peran === "owner") {
          const pemicu = layar === "supplier" ? bantuan : tautan;
          await expect(pemicu).toHaveCount(1);
          if (layar === "supplier") {
            await expect(tautan).toHaveCount(0);
            await bantuan.click();
            const popover = page.getByRole("dialog", { name: "Cara menyambungkan" });
            await expect(popover.getByRole("link", { name: "Buka Pengaturan Wallet" }))
              .toHaveAttribute("href", pengaturan + "#sambungan");
            await page.keyboard.press("Escape");
            await expect(popover).toBeHidden();
            await expect(bantuan).toBeFocused();
          } else {
            await expect(bantuan).toHaveCount(0);
            await expect(tautan).toHaveAttribute("href", pengaturan + "#sambungan");
          }
          const judul = kotak.getByText(/Sambungan Wallet terputus sejak/);
          const akhir = kotak.getByText("3 kiriman tertahan.", { exact: true });
          const posisi = (await pemicu.boundingBox())!;
          if (width === 360) {
            const baris = (await akhir.boundingBox())!;
            expect(posisi.y).toBeGreaterThanOrEqual(baris.y + baris.height);
          } else {
            const kotakAtas = (await kotak.boundingBox())!;
            const judulAtas = (await judul.boundingBox())!;
            expect(posisi.x).toBeGreaterThan(judulAtas.x + judulAtas.width);
            expect(Math.abs(posisi.y + posisi.height / 2 - kotakAtas.y - kotakAtas.height / 2)).toBeLessThan(2);
          }
        } else {
          await expect(tautan).toHaveCount(0);
          await expect(bantuan).toHaveCount(0);
        }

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
      if (process.env.P57_GAMBAR) {
        await page.route("**/functions/v1/periode-gaji", (route) =>
          route.fulfill({ json: { bulan: route.request().postDataJSON().bulan, orang: [], bayar: [] } }));
      }
      await page.goto("/head-office/");
      const pintasan = page.getByRole("navigation", { name: "Akses lainnya" });
      await expect(pintasan.getByRole("link", { name: "Pembayaran karyawan", exact: true })).toBeVisible();
      const grup = page.getByRole("region", { name: "Finance", exact: true });
      await expect(grup.getByRole("link")).toHaveCount(1);
      await expect(grup.getByRole("link", { name: "Kompensasi", exact: true })).toHaveCount(0);
      await grup.getByRole("link", { name: "Buka pembayaran" }).click();
      await expect(page).toHaveURL(/\/head-office\/transfer-karyawan\/\?tab=kompensasi$/);
      await expect(page.getByRole("tab", { name: /^Kompensasi/ })).toHaveAttribute("aria-selected", "true");
      await page.goto("/head-office/");
      await page.getByRole("button", { name: /Cari menu/ }).click();
      await page.getByPlaceholder("Cari menu…").fill("Pembayaran karyawan");
      await page.getByRole("option", { name: "Pembayaran karyawan", exact: true }).click();
      await expect(page).toHaveURL(new RegExp(transfer + "$"));
      await expect(page.getByRole("navigation", { name: "Jejak halaman" })).toContainText("Pembayaran karyawan");
      if (process.env.P57_GAMBAR) {
        const width = page.viewportSize()!.width;
        await page.setViewportSize({ width, height: width === 360 ? 800 : 720 });
        const toggle = page.getByRole("button", { name: "Buka atau tutup menu" });
        if (await toggle.getAttribute("aria-expanded") === "false") await toggle.click();
        const menu = page.getByRole("navigation", { name: "Menu Head Office" });
        const finance = menu.getByRole("button", { name: "Finance", exact: true });
        if (await finance.getAttribute("aria-expanded") === "false") await finance.click();
        await menu.getByRole("link", { name: "Pembayaran karyawan" }).scrollIntoViewIfNeeded();
        for (const gelap of [false, true]) {
          await page.evaluate((nilai) => document.documentElement.classList.toggle("dark", nilai), gelap);
          await page.screenshot({ path: `${process.env.P57_GAMBAR}/p119-menu-${peran}-${width}-${gelap ? "gelap" : "terang"}.png`,
            animations: "disabled" });
        }
        await page.evaluate(() => document.documentElement.classList.remove("dark"));
      }
      await page.goto(alamatLama);
      await expect(page).toHaveURL(/\/head-office\/transfer-karyawan\/\?tab=kompensasi$/);
      await expect(page.getByRole("tab", { name: /^Kompensasi/ })).toHaveAttribute("aria-selected", "true");
      await page.goto(alamatLama + "?bulan=2025-02&tahap=2");
      await expect(page).toHaveURL(new RegExp(transfer + "\\?bulan=2025-02&tahap=2&tab=kompensasi$"));
    });

    if (peran === "owner") test("P119 · jenis pembayaran karyawan menyaring baris Wallet yang sama", async ({ page }) => {
      const width = page.viewportSize()!.width;
      await page.setViewportSize({ width, height: width === 360 ? 800 : 720 });
      await page.route("**/rpc/fin_pengaturan_wallet", (r) => r.fulfill({ json: { status: "belum", ada_token: false, akun: [] } }));
      await page.route("**/rpc/fin_ringkasan_wallet", (r) => r.fulfill({ json: { menunggu: 0 } }));
      await page.route("**/rpc/hrd_m2_wallet_pengaturan", (r) => r.fulfill({ json: [] }));
      await page.route("**/rpc/fin_kategori_wallet_pengaturan", (r) => r.fulfill({ json: {
        pilihan: [], supplier: [{ id: "p119", nama: "Supplier Uji", kategori_id: null, kategori_nama: "Uji" }],
        transfer: [{ jenis: "gaji", kategori_id: null, kategori_nama: "Gaji Uji" }],
      } }));
      await page.goto(pengaturan);
      await page.getByRole("tab", { name: "Akun", exact: true }).click();
      await expect(page.getByText("Pilih jenis pembayaran dulu")).toBeVisible();
      await page.getByRole("tab", { name: "Pembayaran Karyawan", exact: true }).click();
      await expect(page.getByRole("table", { name: "Akun pembayaran karyawan" })).toBeVisible();
      await page.getByRole("tab", { name: "Kategori", exact: true }).click();
      const kategori = page.getByRole("table", { name: "Kategori Wallet" });
      await expect(kategori.getByRole("cell", { name: "Supplier Uji", exact: true })).toBeVisible();
      await page.getByRole("tab", { name: "Karyawan", exact: true }).click();
      await expect(kategori.getByRole("cell", { name: "Gaji TF 1 / TF 2", exact: true })).toBeVisible();
      await expect(kategori.getByRole("cell", { name: "Biaya admin", exact: true })).toBeVisible();
      await expect(kategori.getByRole("cell", { name: "Supplier Uji", exact: true })).toHaveCount(0);
      await kategori.scrollIntoViewIfNeeded();
      if (process.env.P57_GAMBAR) {
        for (const gelap of [false, true]) {
          await page.evaluate((nilai) => document.documentElement.classList.toggle("dark", nilai), gelap);
          await page.screenshot({ path: `${process.env.P57_GAMBAR}/p119-wallet-${width}-${gelap ? "gelap" : "terang"}.png`,
            animations: "disabled" });
        }
      }
    });
  });
}

test("alamat Kompensasi lama mengikuti penolakan akses Pembayaran karyawan untuk HRD", async ({ browser }) => {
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
