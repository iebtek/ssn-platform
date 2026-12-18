import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

for (const peran of ["owner", "finance"] as const) {
  test.describe(peran, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran)) });

    test("banner Wallet terputus memakai ikon bantuan khusus Owner", async ({ page }) => {
      const { width } = page.viewportSize()!;
      await page.setViewportSize({ width, height: width === 360 ? 800 : 720 });
      await page.route("**/functions/v1/periode-gaji", (r) => r.fulfill({ json: { bulan: "2026-12-01", orang: [], bayar: [] } }));
      await page.route("**/rpc/hrd_p57_baca", (r) => r.fulfill({ json: { rekening: [], voucher: [], freelance: [], transfer: [] } }));
      await page.route("**/rpc/hrd_p57_kompensasi", (r) => r.fulfill({ json: [] }));
      await page.route("**/rpc/fin_ringkasan_wallet", (r) => r.fulfill({ json: {
        tersambung: false, menunggu: 2, terputus_pada: "2026-12-17T00:00:00Z",
      } }));
      await page.goto("/head-office/transfer-karyawan/?bulan=2026-12");
      const banner = page.getByRole("status").filter({ hasText: "Sambungan Wallet terputus sejak" });
      await expect(banner).toBeVisible();
      const bantuan = banner.getByRole("button", { name: "Cara menyambungkan", exact: true });
      if (peran === "owner") {
        await expect(bantuan).toBeVisible();
        await bantuan.focus();
        await bantuan.press("Enter");
        const dialog = page.getByRole("dialog", { name: "Cara menyambungkan" });
        await expect(dialog.getByRole("listitem")).toHaveCount(2);
        const pengaturan = dialog.getByRole("link", { name: "Buka Pengaturan Wallet" });
        await expect(pengaturan).toHaveAttribute("href", "/head-office/pengaturan-wallet/#sambungan");
        await expect(pengaturan).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        await expect(bantuan).toBeFocused();
        if (process.env.P127_GAMBAR) {
          for (const gelap of [false, true]) {
            await page.locator("html").evaluate((el, nilai) => el.classList.toggle("dark", nilai), gelap);
            await banner.screenshot({ path: `${process.env.P127_GAMBAR}/wallet-${width}-${gelap ? "gelap" : "terang"}.png` });
          }
        }
      } else {
        await expect(bantuan).toHaveCount(0);
      }
      await expect(banner.getByRole("link", { name: /Cara menyambungkan/ })).toHaveCount(0);
    });
  });
}
