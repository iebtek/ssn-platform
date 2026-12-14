import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { gambarP89 } from "./p89-bukti";

test.describe("P89 BUG-45 · Jam kerja", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")) });

  test("dua isian toleransi sejajar di laptop dan HP", async ({ page }) => {
    await page.route("**/rest/v1/rpc/hrd_baca_pengaturan_jadwal", (route) => route.fulfill({ json: {
      hari_ini: "2026-12-14", boleh_ubah: true, bulan_omzet: [], outlet: [],
      denda: { berlaku_mulai: null, revisi: null, aturan: null },
      kebutuhan: { berlaku_mulai: null, revisi: null, aturan: null },
    } }));
    await page.route("**/rest/v1/rpc/hrd_baca_jam_kerja_jadwal", (route) => route.fulfill({ json: {
      hari_ini: "2026-12-14", boleh_ubah: true,
      outlet: [{ id: "01", nama: "Outlet Uji", aktif: {
        outlet_id: "01", berlaku_mulai: "2026-01-01", jam_masuk: "07:00:00", jam_pulang: "15:00:00",
        toleransi_telat_menit: 5, batas_pulang_cepat_menit: 0, mode_lembur: "per_hari",
        nominal_lembur: 10000, diubah_pada: "2026-01-01T00:00:00Z",
      }, mendatang: [] }],
    } }));

    const width = page.viewportSize()!.width;
    {
      await page.setViewportSize({ width, height: width === 360 ? 800 : 720 });
      await page.goto("/head-office/pengaturan-jadwal/");
      await page.getByRole("button", { name: "Ubah 01 · Outlet Uji", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: /Ubah jam kerja/ });
      const telat = dialog.getByLabel("Toleransi telat (menit)", { exact: true });
      const pulang = dialog.getByLabel("Batas pulang cepat (menit)", { exact: true });
      const [a, b] = await Promise.all([telat.boundingBox(), pulang.boundingBox()]);
      expect(a && b).toBeTruthy();
      expect(Math.abs(a!.y + a!.height - (b!.y + b!.height))).toBeLessThanOrEqual(1);
      expect(a!.x + a!.width).toBeLessThan(b!.x);
      await gambarP89(page, "jam-kerja");
      await page.keyboard.press("Escape");
    }
  });
});
