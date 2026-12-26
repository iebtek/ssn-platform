import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

async function siapkan(page: Page, tema: "light" | "dark") {
  await page.route("**/rest/v1/rpc/**", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/**", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/peran_saya", (route) => route.fulfill({ json: "crew" }));
  await page.route("**/rpc/hrd_team_outlet", (route) => route.fulfill({ json: true }));
  await page.route("**/rpc/hrd_boleh_ajukan_kompensasi", (route) => route.fulfill({ json: true }));
  await page.route("**/rpc/hrd_outlet", (route) => route.fulfill({ json: [{ id: "01", nama: "Outlet Uji" }] }));
  await page.route("**/rpc/hrd_daftar_karyawan", (route) => route.fulfill({ json: { karyawan: [], pengajuan: [] } }));
  await page.addInitScript((nilai) => {
    localStorage.setItem("ssn-theme", nilai);
    localStorage.setItem("ssn-sidebar-aplikasi", "terbuka");
  }, tema);
}

async function ukurPanel(page: Page, panel: string, lebar: number, tema: "light" | "dark", durasi = "0.12s") {
  const el = page.locator(panel).last();
  await expect(el).toBeVisible();
  await expect(el).toHaveCSS("border-radius", "10px");
  await expect(el).toHaveCSS("box-shadow", tema === "dark"
    ? "rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.6) 0px 16px 40px 0px"
    : "rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.16) 0px 10px 30px 0px, rgba(0, 0, 0, 0.08) 0px 2px 8px 0px");
  await expect(el).toHaveCSS("animation-name", "ssn-dropdown-masuk");
  await expect(el).toHaveCSS("animation-duration", durasi);
  await el.evaluate(async (panel) => {
    await Promise.all(panel.getAnimations().map((animasi) => animasi.finished));
  });
  await expect(el).toHaveCSS("width", `${lebar}px`);
  const baris = el.locator('[data-slot="faceted-item"]');
  if (await baris.count() > 1) {
    expect(Math.round((await baris.nth(1).boundingBox())!.y - (await baris.first().boundingBox())!.y)).toBe(34);
  }
  const cari = el.locator('[data-slot="faceted-input"], [data-slot="command-input"]').first();
  if (await cari.count()) {
    await expect(cari.locator("..")).toHaveCSS("height", "34px");
    await expect(cari).toHaveCSS("font-size", page.viewportSize()!.width < 640 ? "16px" : "13px");
  }
  return el;
}

async function bukaLaciBilaPerlu(page: Page) {
  const tombol = page.locator('header [data-sidebar="trigger"]');
  if (page.viewportSize()!.width < 768 && await tombol.getAttribute("aria-expanded") !== "true") await tombol.click();
  if (page.viewportSize()!.width < 768) {
    await page.locator('[data-slot="sheet-content"][data-sidebar="sidebar"]').evaluate(async (laci) => {
      await Promise.all(laci.getAnimations().map((animasi) => animasi.finished));
    });
  }
}

for (const tema of ["light", "dark"] as const) {
test("P166 panel bersama dan pemilih workspace " + tema, async ({ page }) => {
  await siapkan(page, tema);
  await page.route("**/rest/v1/rpc/hrd_pengumuman", (route) => route.fulfill({ json: [] }));
  await page.route("**/rest/v1/rpc/hrd_pemberitahuan", (route) => route.fulfill({ json: { pesan: [], belum: 0 } }));
  await page.route("**/rest/v1/rpc/hrd_m2_konteks", (route) => route.fulfill({ json: {
    id: "uji-p166", nama: "Karyawan Uji", outlet_id: "01", jabatan: "Staff", hari_ini: "2026-12-26",
    batas_sesudah: 1, batas_mendadak: 3, kuota_sakit: 2, nominal_kompensasi: 40000, tenggat_banding: null,
    sakit: {}, rekan: []
  } }));
  await page.route("**/rest/v1/rpc/hrd_m2_daftar", (route) => route.fulfill({ json: [] }));
  await page.goto("/outlet/pengajuan-saya/");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await bukaLaciBilaPerlu(page);

  const workspace = page.locator(".workspace-trigger");
  await expect(workspace).toBeVisible();
  const ukuranWorkspace = await workspace.evaluate((el) => {
    const ikon = el.querySelector<HTMLElement>(".workspace-icon");
    const ikonSvg = ikon?.querySelector<SVGElement>("svg");
    const panah = el.querySelector<SVGElement>(":scope > svg");
    const logo = document.querySelector<HTMLElement>('a[aria-label^="Logo"]');
    const nav = document.querySelector<HTMLElement>('[data-sidebar="sidebar"] nav');
    const label = nav?.querySelector<HTMLElement>('[data-sidebar="group-label"]');
    return {
      tinggi: el.getBoundingClientRect().height,
      ikon: ikon?.getBoundingClientRect().width,
      ikonSvg: ikonSvg?.getBoundingClientRect().width,
      panah: panah?.getBoundingClientRect().width,
      garis: getComputedStyle(el).borderTopWidth,
      jarakLogo: logo ? el.getBoundingClientRect().top - logo.getBoundingClientRect().bottom : NaN,
      jarakGrup: label ? label.getBoundingClientRect().top + label.getBoundingClientRect().height / 2 - el.getBoundingClientRect().bottom : NaN,
    };
  });
  expect(ukuranWorkspace).toMatchObject({ tinggi: 66, ikon: 36, ikonSvg: 20, panah: 24, garis: "1px", jarakLogo: 8, jarakGrup: 36 });

  if (page.viewportSize()!.width >= 768) {
    await page.locator('header [data-sidebar="trigger"]').click();
    const ciut = page.locator(".workspace-trigger");
    await expect(ciut).toHaveAttribute("data-compact", "true");
    await expect(ciut).toHaveCSS("width", "36px");
    await expect(ciut.locator(".workspace-icon")).toHaveCSS("width", "36px");
    await page.locator('header [data-sidebar="trigger"]').click();
  } else {
    await page.getByRole("button", { name: "Tutup menu", exact: true }).click();
  }

  for (const [nama, lebar] of [["Filter Status", 240], ["Filter Jenis", 208]] as const) {
    await page.getByRole("button", { name: nama, exact: true }).click();
    await ukurPanel(page, '[data-slot="faceted-content"]', lebar, tema);
    await page.keyboard.press("Escape");
  }
  await page.getByRole("button", { name: "Bulan", exact: true }).click();
  await ukurPanel(page, '[data-slot="popover-content"]', 240, tema);
  await page.keyboard.press("Escape");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Filter Status", exact: true }).click();
  await expect(page.locator('[data-slot="faceted-content"]').last()).toHaveCSS("animation-name", "none");
  await page.keyboard.press("Escape");

});
}
