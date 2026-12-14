import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { contohPengajuan } from "./p89-fixture";
import { gambarP89 } from "./p89-bukti";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("putusan pengajuan menjaga fokus, alasan, isian kompensasi dan satu pengiriman", async ({ page, browserName }) => {
  const ajuan = { ...contohPengajuan, jenis: "kompensasi", rincian: "kompensasi",
    alasan: "Alasan sintetis yang panjang. ".repeat(45), nominal: 40000, nama_absen: "CREW CONTOH", nama_penerima: "CREW UJI" };
  await page.route("**/rest/v1/rpc/hrd_m2_daftar", (route) => route.fulfill({ json: [ajuan] }));
  await page.route("**/rest/v1/rpc/hrd_m2_penerima", (route) => route.fulfill({ json: [{ id: "p89-rekan", nama: "CREW REKAN" }] }));
  const putusan: unknown[] = [];
  await page.route("**/rest/v1/rpc/hrd_m2_putuskan", (route) => {
    putusan.push(route.request().postDataJSON());
    return route.fulfill({ json: null });
  });
  const width = page.viewportSize()!.width;
  const tab = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  for (const height of width === 360 ? [800, 520] : [720]) {
    await page.setViewportSize({ width, height });
    await page.goto("/head-office/verifikasi-pengajuan/");
    const menu = page.getByRole("table").getByRole("button", { name: /Aksi P89-AJUAN/ });
    await menu.click();
    await page.getByRole("menuitem", { name: "Setujui" }).click();
    const dialog = page.getByRole("dialog", { name: "Setujui pengajuan" });
    await expect(dialog).toBeVisible();
    await gambarP89(page, process.env.P89_SEBELUM ? "pengajuan-sebelum" : "pengajuan-setuju");
    if (process.env.P89_SEBELUM) continue;
    await expect(dialog.getByRole("combobox", { name: "Penerima transfer" })).toBeVisible();
    for (const label of ["Pengaju", "No. pengajuan", "Tanggal", "Jenis", "Alasan pengaju"]) {
      await expect(dialog.getByText(label, { exact: true })).toHaveCount(1);
    }
    const batal = dialog.getByRole("button", { name: "Batal", exact: true });
    const kirim = dialog.getByRole("button", { name: "Setujui", exact: true });
    const catatanSetuju = dialog.getByRole("textbox", { name: "Catatan (opsional)", exact: true });
    await expect(catatanSetuju).toHaveAttribute("maxlength", "500");
    await catatanSetuju.focus();
    await page.keyboard.press(tab);
    await expect(batal).toBeFocused();
    await page.keyboard.press(tab);
    await expect(kirim).toBeFocused();
    await expect(kirim).toBeEnabled();
    await expect(batal).toBeInViewport();
    await expect(kirim).toBeInViewport();
    if (width === 360) expect(Math.abs((await batal.boundingBox())!.y - (await kirim.boundingBox())!.y)).toBeLessThanOrEqual(1);
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
    await menu.click();
    await page.getByRole("menuitem", { name: "Setujui" }).click();
    await kirim.evaluate((button: HTMLElement) => {
      button.click();
      button.click();
    });
    await expect(dialog).toHaveCount(0);
    await menu.click();
    await page.getByRole("menuitem", { name: "Tolak" }).click();
    const tolak = page.getByRole("dialog", { name: "Tolak pengajuan" });
    const tombol = tolak.getByRole("button", { name: "Tolak", exact: true });
    const catatan = tolak.getByRole("textbox", { name: /Catatan penolakan/ });
    await catatan.fill("   ");
    await expect(tombol).toBeDisabled();
    await catatan.fill("Alasan uji.");
    await expect(tombol).toBeEnabled();
    await gambarP89(page, "pengajuan-tolak");
    await tombol.click();
    await expect(tolak).toHaveCount(0);
  }
  if (!process.env.P89_SEBELUM) expect(putusan).toHaveLength(width === 360 ? 4 : 2);
});

for (const peran of ["hrd", "owner"] as const) test.describe("Freelance · " + peran, () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran)) });

  test("putusan shift menampilkan status dan alasan, dengan kaki tetap terlihat", async ({ page }) => {
    await page.route("**/rest/v1/rpc/hrd_baca_shift_freelance", (route) => route.fulfill({ json: [{
      id: "P89-SHIFT", nama: "Crew Uji", outlet_id: "01", outlet: "Outlet Uji", status: "menunggu_hrd",
      masuk: "2026-12-13T03:00:00Z", pulang: "2026-12-13T11:00:00Z",
      detik_dibayar: 28800, nominal: 44000, peringatan: null, foto_masuk: "ok", foto_pulang: "ok",
      rekening_lengkap: true, catatan_hrd: null, pulang_manual_pada: null, alasan_pulang_manual: null,
    }] }));
    if (page.viewportSize()!.width === 360) await page.setViewportSize({ width: 360, height: 520 });
    await page.goto("/head-office/freelance/");
    if (peran === "owner") {
      await page.getByRole("button", { name: "Setujui Crew Uji", exact: true }).click();
      const setuju = page.getByRole("dialog", { name: "Setujui shift freelance" });
      await expect(setuju.getByText("Menunggu HRD", { exact: true })).toBeVisible();
      await expect(setuju.getByRole("button", { name: "Setujui", exact: true })).toBeEnabled();
      await setuju.getByRole("button", { name: "Batal", exact: true }).click();
    }
    await page.getByRole("button", { name: "Tolak Crew Uji", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Tolak shift freelance" });
    await expect(dialog).toBeVisible();
    if (peran === "hrd") await gambarP89(page, process.env.P89_SEBELUM ? "freelance-sebelum" : "freelance-tolak");
    if (process.env.P89_SEBELUM) return;
    await expect(dialog.getByText("Menunggu HRD", { exact: true })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Tolak", exact: true })).toBeInViewport();
    await expect(dialog.getByRole("button", { name: "Tolak", exact: true })).toBeDisabled();
  });
});
