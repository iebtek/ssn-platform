import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.describe("P148 warna filter Status", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  for (const [jalur, pilihan] of [
    ["/head-office/laporan-checkpoint/", [["Perlu dicek", /bg-warning/], ["Tepat", /bg-success/], ["Telat", /bg-destructive/]]],
    ["/head-office/freelance/", [["Menunggu HRD", /bg-violet/], ["Sudah dibayar", /bg-success/], ["Ditolak HRD", /bg-destructive/]]],
    ["/central-kitchen/rencana-produksi/", [["Draf", /bg-muted/], ["Selesai", /bg-success/]]],
  ] as const) {
    test(jalur, async ({ page }) => {
      await page.goto(jalur);
      await page.getByRole("button", { name: "Filter Status", exact: true }).click();
      const popup = page.getByRole("dialog", { name: "Status", exact: true });
      for (const [nama, warna] of pilihan) {
        await expect(popup.getByRole("option", { name: nama, exact: true }).locator("span.rounded-full")).toHaveClass(warna);
      }
      if (jalur.includes("rencana")) {
        await expect(popup.getByRole("option", { name: "Draf", exact: true }).locator("svg.lucide-clock")).toHaveCount(1);
      }
    });
  }
});
