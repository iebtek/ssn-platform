import { mkdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const screenshotDir = "docs/modul/ui/qa-screenshot/p165";

async function siapkan(page: Page, tema: "light" | "dark") {
  await page.route("**/rest/v1/rpc/**", (route) => route.fulfill({ json: [] }));
  await page.route("**/functions/v1/**", (route) => route.fulfill({ json: {} }));
  await page.route("**/rpc/hrd_pengumuman", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/hrd_pemberitahuan", (route) => route.fulfill({ json: { pesan: [], belum: 0 } }));
  await page.addInitScript((nilai) => {
    localStorage.setItem("ssn-theme", nilai);
    localStorage.setItem("ssn-sidebar-aplikasi", "terbuka");
  }, tema);
}

async function bukaMenu(page: Page, nama: string) {
  const mobile = page.viewportSize()!.width < 768;
  const tombol = page.locator('header [data-sidebar="trigger"]');
  if (mobile && await tombol.getAttribute("aria-expanded") !== "true") await tombol.click();
  if (mobile) {
    await page.locator('[data-slot="sheet-content"][data-sidebar="sidebar"]').evaluate(async (laci) => {
      await Promise.all(laci.getAnimations().map((animasi) => animasi.finished));
    });
  }
  const nav = page.getByRole("navigation", { name: "Menu " + nama, exact: true });
  await expect(nav).toBeVisible();
  return nav;
}

async function ukurMenu(page: Page, nama: string) {
  const nav = await bukaMenu(page, nama);
  const mobile = page.viewportSize()!.width < 768;
  const hasil = await nav.evaluate((element) => {
    const grup = [...element.querySelectorAll<HTMLElement>(':scope > [data-sidebar="group"]')];
    const label = element.querySelector<HTMLElement>('[data-sidebar="group-label"]');
    const link = element.querySelector<HTMLElement>('[data-sidebar="menu-button"]');
    const aktif = element.querySelector<HTMLElement>('[data-sidebar="menu-button"][aria-current="page"]');
    if (!label || !link || !aktif) throw new Error("Menu belum memiliki label, item, atau item aktif.");
    const pseudo = getComputedStyle(aktif, "::before");
    return {
      labelHeight: label.getBoundingClientRect().height,
      labelFont: getComputedStyle(label).fontSize,
      itemHeight: link.getBoundingClientRect().height,
      groupGap: getComputedStyle(element).gap,
      activeWeight: getComputedStyle(aktif).fontWeight,
      activeBackground: getComputedStyle(aktif).backgroundColor,
      activeLineWidth: pseudo.width,
      activeLineHeight: pseudo.height,
      groups: grup.length,
    };
  });
  // P166 mengembalikan ukuran pemilih ke acuan Owner sebelum P165. Pengukuran ini sengaja menggantikan
  // ukuran lama saja. Pemeriksaan warna, menu, dan tata letak P165 tetap dipertahankan.
  const ws = await page.locator(".workspace-trigger").evaluate((el) => {
    const ikon = el.querySelector<HTMLElement>(".workspace-icon");
    const ikonSvg = ikon?.querySelector<SVGElement>("svg");
    const panah = el.querySelector<SVGElement>(":scope > svg");
    if (!ikon || !panah) throw new Error("Pemilih workspace belum lengkap.");
    const root = getComputedStyle(document.documentElement);
    const tesWarna = (nama: string) => {
      const probe = document.createElement("span");
      probe.style.backgroundColor = root.getPropertyValue(nama).trim();
      document.body.append(probe);
      const nilai = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return nilai;
    };
    const logo = document.querySelector<HTMLElement>('a[aria-label^="Logo"]');
    const nav = document.querySelector<HTMLElement>('[data-sidebar="sidebar"] nav');
    const label = nav?.querySelector<HTMLElement>('[data-sidebar="group-label"]');
    return {
      tinggi: el.getBoundingClientRect().height,
      ikonLebar: ikon.getBoundingClientRect().width,
      ikonSvg: ikonSvg?.getBoundingClientRect().width,
      jarakLogo: logo ? el.getBoundingClientRect().top - logo.getBoundingClientRect().bottom : NaN,
      jarakGrup: label ? label.getBoundingClientRect().top + label.getBoundingClientRect().height / 2 - el.getBoundingClientRect().bottom : NaN,
      borderWidth: getComputedStyle(el).borderTopWidth,
      triggerBg: getComputedStyle(el).backgroundColor,
      cardBg: tesWarna("--card"),
      iconBg: getComputedStyle(ikon).backgroundColor,
      accentBg: tesWarna("--sidebar-accent"),
      chevronWidth: panah.getBoundingClientRect().width,
    };
  });
  expect(hasil.labelHeight).toBe(18);
  expect(hasil.labelFont).toBe("12px");
  expect(hasil.itemHeight).toBe(mobile ? 44 : 36);
  expect(hasil.groupGap).toBe("12px");
  expect(hasil.activeWeight).toBe("600");
  expect(hasil.activeBackground).not.toBe("rgba(0, 0, 0, 0)");
  expect(hasil.activeLineWidth).toBe("3px");
  expect(hasil.activeLineHeight).toBe("22px");
  expect(hasil.groups).toBeGreaterThan(1);
  expect(ws.borderWidth).toBe("1px");
  expect(ws.tinggi).toBe(66);
  expect(ws.ikonLebar).toBe(36);
  expect(ws.jarakLogo).toBe(8);
  expect(ws.jarakGrup).toBe(36);
  expect(ws.ikonSvg).toBe(20);
  expect(ws.triggerBg).toBe(ws.cardBg);
  expect(ws.iconBg).toBe(ws.accentBg);
  expect(ws.chevronWidth).toBe(24);
}

async function tangkapBanding(page: Page, width: number, tema: "terang" | "gelap") {
  const mockup = pathToFileURL(resolve("../../..", "acuan-popup-buat-pengajuan", "index.html")).href;
  const aplikasi = await page.locator('[data-sidebar="sidebar"]').screenshot();
  const referensi = await page.context().browser()!.newPage({ viewport: { width, height: 900 } });
  await referensi.goto(mockup);
  await referensi.locator('[data-ctrl="tema"][data-val="' + tema + '"]').evaluate((el) => (el as HTMLElement).click());
  if (width === 360) {
    await referensi.locator('[data-ctrl="lebar"][data-val="hp"]').evaluate((el) => (el as HTMLElement).click());
    await referensi.locator('[data-sidebar-toggle]').click();
  }
  const mockupMenu = await referensi.locator(width === 360 ? ".drawer-panel" : "#desktopSidebar").screenshot();
  const banding = await page.context().browser()!.newPage({ viewport: { width: width * 2 + 24, height: 900 } });
  const toData = (data: Buffer) => "data:image/png;base64," + data.toString("base64");
  await banding.setContent(`
    <style>body{margin:0;padding:12px;background:#e7e7e7;font:600 14px system-ui}main{display:flex;gap:12px}section{background:#fff;padding:8px}img{display:block;width:${width}px;height:auto}</style>
    <main><section><p>Mockup Owner</p><img src="${toData(mockupMenu)}"></section><section><p>Hasil P165</p><img src="${toData(aplikasi)}"></section></main>
  `);
  await mkdir(screenshotDir, { recursive: true });
  await banding.screenshot({ path: screenshotDir + "/banding-menu-" + width + "-" + tema + ".png" });
  await Promise.all([referensi.close(), banding.close()]);
}

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

for (const [width, project] of [[360, "chromium-360"], [1280, "chromium-1280"]] as const) {
  for (const tema of ["terang", "gelap"] as const) {
    test("P165 menu samping " + width + " " + tema, async ({ page }, info) => {
      test.skip(info.project.name !== project, "Satu ukuran per proyek.");
      await siapkan(page, tema === "gelap" ? "dark" : "light");
      await page.goto("/outlet/");
      await ukurMenu(page, "Crew");
      if (process.env.P165_BUKTI) {
        await bukaMenu(page, "Crew");
        await tangkapBanding(page, width, tema);
      }
    });
  }
}
