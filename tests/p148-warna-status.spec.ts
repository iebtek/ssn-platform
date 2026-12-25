import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.describe("P148 warna filter Status", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  for (const [jalur, filter, pilihan] of [
    ["/head-office/laporan-checkpoint/", "Status", [["Perlu dicek", /bg-warning/], ["Tepat", /bg-success/], ["Telat", /bg-destructive/]]],
    ["/head-office/freelance/", "Status", [["Menunggu HRD", /bg-violet/], ["Sudah dibayar", /bg-success/], ["Ditolak HRD", /bg-destructive/]]],
    ["/central-kitchen/rencana-produksi/", "Status", [["Draf", /bg-muted/], ["Selesai", /bg-success/]]],
    ["/head-office/transfer-karyawan/", "Status bayar", [["Belum dibayar", /bg-warning/], ["Sudah dibayar", /bg-success/]]],
    ["/head-office/transfer-karyawan/", "Status Wallet", [["Tercatat", /bg-success/], ["Gagal", /bg-destructive/], ["Menunggu Wallet", /bg-warning/]]],
    ["/head-office/laporan-pembayaran/", "Wallet", [["Tercatat", /bg-success/], ["Gagal hapus", /bg-destructive/]]],
  ] as const) {
    test(jalur + " " + filter, async ({ page }) => {
      await page.goto(jalur);
      await page.getByRole("button", { name: "Filter " + filter, exact: true }).click();
      const popup = page.getByRole("dialog", { name: filter, exact: true });
      for (const [nama, warna] of pilihan) {
        await expect(popup.getByRole("option", { name: nama, exact: true }).locator("span.rounded-full")).toHaveClass(warna);
      }
      if (jalur.includes("rencana")) {
        await expect(popup.getByRole("option", { name: "Draf", exact: true }).locator("svg.lucide-clock")).toHaveCount(1);
      }
    });
  }
});
