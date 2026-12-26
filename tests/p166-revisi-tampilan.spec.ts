import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("P166 panel bersama dan pemilih workspace mengikuti acuan", async ({ page }) => {
  await page.route("**/rest/v1/rpc/hrd_pengumuman", (route) => route.fulfill({ json: [] }));
  await page.route("**/rest/v1/rpc/hrd_pemberitahuan", (route) => route.fulfill({ json: { pesan: [], belum: 0 } }));
  await page.route("**/rest/v1/rpc/hrd_m2_konteks", (route) => route.fulfill({ json: {
    id: "uji-p166", nama: "Karyawan Uji", outlet_id: "01", jabatan: "Staff", hari_ini: "2026-12-26",
    batas_sesudah: 1, batas_mendadak: 3, kuota_sakit: 2, nominal_kompensasi: 40000, tenggat_banding: null,
    sakit: {}, rekan: []
  } }));
  await page.route("**/rest/v1/rpc/hrd_m2_daftar", (route) => route.fulfill({ json: [] }));
  await page.goto("/outlet/pengajuan-saya/");

  const workspace = page.locator(".workspace-trigger");
  await expect(workspace).toBeVisible();
  const ukuranWorkspace = await workspace.evaluate((el) => {
    const ikon = el.querySelector<HTMLElement>(".workspace-icon");
    return {
      tinggi: el.getBoundingClientRect().height,
      ikon: ikon?.getBoundingClientRect().width,
      garis: getComputedStyle(el).borderTopWidth,
    };
  });
  expect(ukuranWorkspace).toMatchObject({ tinggi: 66, ikon: 36, garis: "1px" });

  await page.getByRole("button", { name: "Buat pengajuan" }).click();
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await expect(menu).toHaveCSS("border-radius", "12px");
  await expect(menu).toHaveCSS("box-shadow", /rgba/);
  await expect(menu).toHaveCSS("animation-duration", "0.12s");
  await menu.getByRole("menuitem", { name: "Perizinan" }).click();

  const kartu = page.locator('[aria-label="Aturan dan alur"]');
  await expect(kartu).toBeVisible();
  const posisi = await kartu.evaluate((el) => {
    const jenis = el.parentElement?.querySelector<HTMLElement>("legend + [role='radiogroup']");
    return { kartu: el.getBoundingClientRect().top, jenis: jenis?.getBoundingClientRect().top };
  });
  expect(posisi.kartu).toBe(posisi.jenis);
});
