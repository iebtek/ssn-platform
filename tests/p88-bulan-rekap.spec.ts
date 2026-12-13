import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test("P88 pemilih bulan Rekap mengikuti pergantian tahun WIB dan riwayat URL", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran("manager") });
  try {
    const page = await konteks.newPage();
    await page.clock.setFixedTime(new Date("2026-12-31T16:59:59Z"));
    const bulanDiminta: string[] = [];
    await page.route("**/rest/v1/rpc/hrd_p48_rekap", (route) => {
      const { p_bulan } = route.request().postDataJSON();
      bulanDiminta.push(p_bulan);
      return route.fulfill({ json: { sampai: p_bulan, tertutup: false, orang: [], outlet: [] } });
    });
    const rekap = "/head-office/rekap-absen/";
    const pilih = page.getByRole("button", { name: "Bulan Rekap absen" });
    const berikut = page.getByRole("button", { name: "Tahun berikutnya" });
    const sebelumnya = page.getByRole("button", { name: "Tahun sebelumnya" });
    await page.goto(rekap);
    await expect(pilih).toContainText("Desember 2026");
    await pilih.click();
    await expect(berikut).toBeDisabled();
    await sebelumnya.click();
    await sebelumnya.click();
    await expect(sebelumnya).toBeDisabled();
    await expect(page.getByRole("group", { name: "Bulan 2024" }).getByRole("button")).toHaveCount(12);
    await expect(page.getByRole("button", { name: "Januari 2024" })).toBeEnabled();

    await page.clock.setFixedTime(new Date("2026-12-31T17:00:00Z"));
    await page.goto(rekap + "?bulan=2026-12-01");
    await expect(pilih).toContainText("Desember 2026");
    await pilih.click();
    await berikut.click();
    await expect(page.getByRole("group", { name: "Bulan 2027" }).getByRole("button")).toHaveCount(12);
    await expect(page.getByRole("button", { name: "Februari 2027" })).toBeDisabled();
    await page.getByRole("button", { name: "Januari 2027" }).click();
    await expect(page).toHaveURL(/bulan=2027-01$/);
    await expect.poll(() => bulanDiminta.at(-1)).toBe("2027-01-01");
    await page.goBack();
    await expect(pilih).toContainText("Desember 2026");
    await expect.poll(() => bulanDiminta.at(-1)).toBe("2026-12-01");
  } finally {
    await konteks.close();
  }
});
