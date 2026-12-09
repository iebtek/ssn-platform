import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("Lonceng menggabungkan pengumuman dan pemberitahuan serta menandai pesan pribadi", async ({ page }, info) => {
  const id = "00000000-0000-4000-8000-000000000135";
  let dibaca: string | null = null;
  await page.route("**/rest/v1/rpc/hrd_team_outlet", (r) => r.fulfill({ json: true }));
  await page.route("**/rest/v1/rpc/hrd_pengumuman", (r) => r.fulfill({ json: [
    { id: "pengumuman-contoh", judul: "Pengumuman contoh", dikirim: "2026-12-09T04:00:00Z", dibaca: false, wajib: false },
  ] }));
  await page.route("**/rest/v1/rpc/hrd_pemberitahuan", (r) => r.fulfill({ json: {
    belum: dibaca ? 0 : 1,
    pesan: [{ id, judul: "Periksa laporan", teks: "Laporan contoh siap diperiksa.",
      dikirim: "2026-12-10T04:00:00Z", alamat: "/head-office/maintenance/", dibaca }],
  } }));
  await page.route("**/rest/v1/rpc/hrd_baca_pemberitahuan", (r) => {
    expect(r.request().postDataJSON()).toEqual({ id });
    dibaca = "2026-12-10T04:15:00Z";
    return r.fulfill({ status: 204 });
  });
  await page.goto("/head-office/");
  await page.getByRole("button", { name: "Pengumuman, 2 belum dibaca" }).click();
  const panel = page.getByRole("dialog", { name: "Pengumuman" });
  await expect(panel.getByRole("link", { name: /Pengumuman contoh/ })).toBeVisible();
  const pesan = panel.getByRole("link", { name: /Periksa laporan/ });
  await expect(pesan).toContainText("Laporan contoh siap diperiksa.");
  if (process.env.P35_GAMBAR && info.project.name.startsWith("chromium")) {
    await mkdir(process.env.P35_GAMBAR, { recursive: true });
    await panel.screenshot({ path: process.env.P35_GAMBAR + "/lonceng-" + page.viewportSize()!.width + ".png" });
  }
  await pesan.click();
  await expect(page).toHaveURL(/\/head-office\/maintenance\/$/);
  await expect(page.getByRole("button", { name: "Pengumuman, 1 belum dibaca" })).toBeVisible();
});
