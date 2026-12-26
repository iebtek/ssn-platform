import { access, mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const bukti = "docs/modul/ui/qa-screenshot/p166";

async function siapkan(page: Page, tema: "light" | "dark") {
  await page.route("**/rest/v1/rpc/**", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/**", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/hrd_team_outlet", (route) => route.fulfill({ json: true }));
  await page.route("**/rpc/hrd_boleh_ajukan_kompensasi", (route) => route.fulfill({ json: true }));
  await page.route("**/rpc/hrd_outlet", (route) => route.fulfill({ json: [{ id: "01", nama: "Outlet Uji" }] }));
  await page.route("**/rpc/hrd_daftar_karyawan", (route) => route.fulfill({ json: { karyawan: [], pengajuan: [] } }));
  await page.addInitScript((nilai) => {
    localStorage.setItem("ssn-theme", nilai);
    localStorage.setItem("ssn-sidebar-aplikasi", "terbuka");
  }, tema);
}

async function ukurPanel(page: Page, panel: string, lebar: number, durasi = "0.12s") {
  const el = page.locator(panel).last();
  await expect(el).toBeVisible();
  await expect(el).toHaveCSS("border-radius", "10px");
  await expect(el).toHaveCSS("box-shadow", /rgba/);
  const css = await page.evaluate(() => Array.from(document.styleSheets).flatMap((sheet) => {
    try { return Array.from(sheet.cssRules, (rule) => rule.cssText); } catch { return []; }
  }).join("\n"));
  expect(css).toContain("ssn-dropdown-masuk");
  expect(css).toContain(durasi);
  await expect(el).toHaveCSS("width", `${lebar}px`);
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
}

test("P166 panel bersama dan pemilih workspace mengikuti acuan", async ({ page }, info) => {
  const tema = info.project.name.includes("dark") ? "dark" : "light";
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
  await bukaLaciBilaPerlu(page);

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
  expect(ukuranWorkspace).toMatchObject({ ikon: 30, garis: "1px" });
  expect(ukuranWorkspace.tinggi).toBeCloseTo(49.25, 2);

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
    await ukurPanel(page, '[data-slot="faceted-content"]', lebar);
    await page.keyboard.press("Escape");
  }
  await page.getByRole("button", { name: "Bulan", exact: true }).click();
  await ukurPanel(page, '[data-slot="popover-content"]', 240);
  await page.keyboard.press("Escape");

  await page.goto("/outlet/pengajuan-saya/");

  await mkdir(bukti, { recursive: true });
  await page.screenshot({ path: `${bukti}/panel-pengajuan-${page.viewportSize()!.width}-${tema}.png`, animations: "disabled" });
  const mockupPath = resolve("../../..", "acuan-popup-buat-pengajuan", "index.html");
  try {
    await access(mockupPath);
    const mockup = await page.context().browser()!.newPage({ viewport: page.viewportSize()! });
    await mockup.goto(pathToFileURL(mockupPath).href);
    await mockup.locator(`[data-ctrl="tema"][data-val="${tema === "dark" ? "gelap" : "terang"}"]`).click();
    await mockup.screenshot({ path: `${bukti}/banding-pengajuan-${page.viewportSize()!.width}-${tema}.png` });
    await mockup.close();
  } catch {
    test.info().annotations.push({ type: "acuan-lokal-tidak-tersedia", description: mockupPath });
  }
});
