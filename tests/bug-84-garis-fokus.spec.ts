import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

async function siapkanMenu(page: Page) {
  await page.route("**/rest/v1/rpc/peran_saya", (route) => route.fulfill({ json: "owner" }));
  await page.route("**/rest/v1/rpc/outlet_pilihan", (route) => route.fulfill({ json: {
    mode: "semua", outlet_id: null, pilihan: [{ id: "01", nama: "Outlet Uji" }],
  } }));
  await page.route("**/rest/v1/rpc/hrd_pengumuman", (route) => route.fulfill({ json: [] }));
  await page.route("**/rest/v1/rpc/hrd_pemberitahuan", (route) => route.fulfill({ json: { pesan: [], belum: 0 } }));
  await page.addInitScript(() => localStorage.setItem("ssn-sidebar-aplikasi", "terbuka"));
}

test("BUG-84 ring fokus utuh dan isi tertahan di tengah gerak", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 768, "Transisi subkelompok inline diuji di desktop.");
  await siapkanMenu(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/head-office/periode-gaji/");

  const daftar = page.locator('[data-subgrup="Gaji"]');
  const tautan = page.getByRole("link", { name: "Periode gaji", exact: true });
  await expect(daftar).toHaveAttribute("data-open", "true");
  await tautan.focus();
  await expect(tautan).toBeFocused();
  await expect(tautan).toHaveCSS("outline-offset", "-4px");
  await expect(daftar.locator(":scope > div")).toHaveCSS("overflow", "hidden");
});

test("BUG-84 subkelompok tertutup tetap setinggi nol di desktop dan HP", async ({ page }) => {
  await siapkanMenu(page);
  for (const lebar of [1280, 360]) {
    await page.setViewportSize({ width: lebar, height: 900 });
    await page.goto("/head-office/periode-gaji/");
    if (lebar === 360) {
      const pemicu = page.locator('header [data-sidebar="trigger"]');
      if (await pemicu.getAttribute("aria-expanded") !== "true") await pemicu.click();
      await expect(pemicu).toHaveAttribute("aria-expanded", "true");
    }
    const tertutup = page.locator('[data-subgrup="Absensi"]');
    await expect(tertutup).toHaveAttribute("aria-hidden", "true");
    expect((await tertutup.boundingBox())!.height).toBe(0);
  }
});
