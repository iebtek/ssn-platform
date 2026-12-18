import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

for (const peran of ["owner", "crew"] as const) {
  test.describe(peran, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
    test("Kompensasi memakai hari ini dari server sebagai batas kalender", async ({ page }, info) => {
      const { width } = page.viewportSize()!;
      await page.setViewportSize({ width, height: width === 360 ? 800 : 720 });
      const rpc = {
        peran_saya: peran, hrd_team_outlet: true, hrd_boleh_ajukan_kompensasi: true, hrd_m2_daftar: [],
        hrd_m2_konteks: { id: "uji", nama: "Kru Uji", hari_ini: "2026-12-16", rekan: [{ id: "rekan", nama: "Rekan Uji" }] },
      };
      for (const [nama, json] of Object.entries(rpc)) {
        await page.route("**/rpc/" + nama, (r) => r.fulfill({ json }));
      }
      await page.route("**/rpc/hrd_m2_ajukan", (r) => {
        expect(r.request().postDataJSON().data).toMatchObject({ tanggal: "2026-12-16", absen: "rekan" });
        return r.fulfill({ json: [{ nomor: "KP-UJI" }] });
      });
      await page.goto("/outlet/kompensasi/");
      await page.getByRole("button", { name: "Tanggal", exact: true }).click();
      const pemilih = page.getByRole("dialog", { name: "Pilih tanggal", exact: true });
      const hariIni = pemilih.getByRole("button", { name: "16 Desember 2026", exact: true });
      const besok = pemilih.getByRole("button", { name: "17 Desember 2026", exact: true });
      await expect(besok).toBeDisabled();
      await expect(hariIni).toBeEnabled();
      await expect(pemilih.getByRole("textbox")).toHaveCount(0);
      await expect(pemilih.getByRole("button", { name: "Bulan berikutnya" })).toBeDisabled();
      if (process.env.P127_GAMBAR && peran === "owner" && info.project.name.startsWith("chromium")) {
        for (const gelap of [false, true]) {
          await page.locator("html").evaluate((el, nilai) => el.classList.toggle("dark", nilai), gelap);
          await pemilih.screenshot({ path: `${process.env.P127_GAMBAR}/kompensasi-${width}-${gelap ? "gelap" : "terang"}.png` });
        }
      }
      await hariIni.click();
      await page.getByRole("combobox", { name: "Yang tidak masuk" }).click();
      await page.getByRole("option", { name: "Rekan Uji" }).click();
      await page.getByLabel("Alasan").fill("Alasan pengajuan contoh");
      await page.getByRole("button", { name: "Kirim kompensasi" }).click();
      await expect(page).toHaveURL(/terkirim=KP-UJI/);
    });
  });
}
