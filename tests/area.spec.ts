import { randomUUID } from "node:crypto";
import { test, expect, type Browser, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
import { sesiUji, storageUji } from "./local-auth.mjs";

test.use({ storageState: { cookies: [], origins: [] } });
const roles = ["Owner", "Manager", "Inventory", "HRD", "Logistik"];
const menuFinance = {
  Owner: ["Pembayaran Supplier", "Pembayaran karyawan", "Pengaturan Wallet"],
  Manager: ["Pembayaran Supplier", "Pembayaran karyawan"],
};
async function capture(page: Page, info: TestInfo, name: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  if (process.env.P1B_SCREENSHOTS && info.project.name.startsWith("chromium")) {
    const dir = "docs/modul/produksi-ck/qa-screenshot/p1b";
    await mkdir(dir, { recursive: true });
    await page.screenshot({
      path: dir + "/terang-" + page.viewportSize()!.width + "-" + name + ".png",
      animations: "disabled",
    });
  }
}
async function accessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
}
test("kebijakan privasi publik", async ({ page }, info) => {
  await page.goto("/masuk/");

  for (const origin of ["/masuk/", "/outlet/"]) {
    await page.goto(origin);
    await page.getByRole("link", { name: "Kebijakan Privasi" }).click();
    await expect(page).toHaveURL(/\/privasi\/$/);
    await expect(page.getByRole("heading", { name: "Kebijakan Privasi SN System" })).toBeVisible();
    await expect(page.getByText(/memproses permintaan akun Crew/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Kembali ke Crew", exact: true })).toHaveAttribute("href", "/outlet/");
    await expect(page.getByText("Management mengelola undangan dan hak akses.", { exact: false })).toBeVisible();
    await expect(page.getByText("Hubungi Management perusahaan untuk meminta agar akses akun Anda dicabut atau data Anda dihapus.",
      { exact: true })).toBeVisible();
  }
  await page.reload();
  await accessible(page);
  await capture(page, info, "privasi");
});
test("pengunjung dan pintu Masuk", async ({ page }, info) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/masuk\/$/);
  await expect(page.getByRole("heading", { name: "Selamat datang" })).toBeVisible();
  await accessible(page);
  await expect(page.getByRole("button", { name: /Menu akun/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Absen (Apps Script)" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Masuk dengan Google" })).toBeVisible();
  await expect(page.locator("input")).toHaveCount(0);
  await capture(page, info, "masuk");
  for (const path of ["/gaya/b/stok/", "/head-office/", "/outlet/", "/outlet/data-diri/"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/masuk\/$/);
  }
  await page.goto("/masuk/?error=access_denied&error_description=BELUM_DIUNDANG");
  await expect(page.locator("main").getByRole("alert")).toContainText("belum diundang");
  await capture(page, info, "masuk-galat");
});
test("P164 · tanpa akun aplikasi, tautan Outlet membawa ke Masuk", async ({ page }) => {
  await page.goto("/outlet/inventori-stok/");
  await expect(page).toHaveURL(/\/masuk\/$/);
  await expect(page.getByRole("button", { name: /Pilih workspace/ })).toHaveCount(0);
});

for (const role of roles) {
  test("area " + role, async ({ browser }, info) => {
    const peran = role.toLowerCase();
    const session = await sesiUji(
      "qa-area-" + peran + "-" + randomUUID().slice(0, 8),
      peran,
      true,
    );
    const context = await browser.newContext({ ...info.project.use, storageState: storageUji(session) });
    try {
      const page = await context.newPage();
      const tigaWorkspace = ["Owner", "Manager", "Inventory"].includes(role);
      const berandaCK = role === "Inventory";
      const periksaPeran = "**/rest/v1/rpc/peran_saya";
      let peranDiterima: unknown;
      await page.route(periksaPeran, async (route) => {
        const respons = await route.fetch();
        peranDiterima = await respons.json();
        await route.fulfill({ response: respons });
      }, { times: 1 });
      const [izin] = await Promise.all([
        page.waitForResponse(periksaPeran),
        page.goto("/"),
      ]);
      expect(izin.ok()).toBe(true);
      expect(peranDiterima).toBe(peran);
      await expect(page).toHaveURL((url) => url.pathname === (berandaCK ? "/central-kitchen/" : "/head-office/"));
      await expect(
        page.getByRole("heading", { name: berandaCK ? "Beranda Central Kitchen" : "Beranda Head Office" }),
      ).toBeVisible();
      await page.goto("/head-office/");

      const utama = page.getByRole("main");
      await expect(utama.getByRole("heading", { level: 3 })).toHaveText(["HRD", "Maintenance", "Logistik", "Finance"]);
      const toggle = page.locator("header").getByRole("button", { name: "Buka atau tutup menu" });
      const mobile = page.viewportSize()!.width === 360;
      if (role === "Owner") await capture(page, info, mobile ? "sidebar-ditutup" : "akun-ciut");
      await toggle.click();
      const account = page.locator("[data-sidebar=footer]").getByRole("button", { name: /Menu akun/ });
      await expect(account).toContainText(role);
      const menu = page.getByRole("navigation", { name: "Menu Head Office" });
      await expect(menu.getByRole("link", { name: "Dashboard Head Office" })).toBeVisible();
      if (role === "Owner") {
        await expect(menu.getByRole("link", { name: "Maintenance", exact: true }).locator("svg.lucide-wrench")).toHaveCount(1);
        await expect(menu.getByRole("link", { name: "Atur rute", exact: true }).locator("svg.lucide-route")).toHaveCount(1);
        await expect(menu.getByRole("link", { name: "Pengaturan Wallet", exact: true }).locator("svg.lucide-wallet")).toHaveCount(1);
      }
      async function bukaGrup(nama: string) {
        const grup = menu.getByRole("button", { name: nama, exact: true });
        if (await grup.getAttribute("aria-expanded") === "false") await grup.click();
      }
      if (["Owner", "Manager", "HRD"].includes(role)) {
        await bukaGrup("Gaji");
        await expect(menu.getByRole("link", { name: "Komponen Gaji", exact: true }))
          .toHaveAttribute("href", "/head-office/komponen-gaji/");
      }
      if (role === "Owner" || role === "Manager") {
        for (const nama of menuFinance[role]) await expect(menu.getByRole("link", { name: nama, exact: true })).toBeVisible();
        if (role === "Manager") await expect(menu.getByRole("link", { name: "Pengaturan Wallet" })).toHaveCount(0);
      }
      if (role === "Logistik") await capture(page, info, "menu-logistik");
      await page.getByRole("button", { name: /Pilih workspace/ }).click();
      const choices = page.getByRole("menuitem");
      const bolehOutlet = role === "Owner" || role === "Manager";
      await expect(choices).toHaveCount(bolehOutlet ? 4 : tigaWorkspace ? 3 : 2);
      await expect(choices.filter({ hasText: "Operasional outlet" })).toHaveCount(bolehOutlet ? 1 : 0);
      await expect(choices.filter({ hasText: "Central Kitchen" })).toHaveCount(tigaWorkspace ? 1 : 0);
      if (role === "Owner" || role === "HRD") await capture(page, info, "area-" + role.toLowerCase());
      await page.keyboard.press("Escape");
      if (role === "Owner") {
        await capture(page, info, "akun-tertutup");
        await account.click();
        await expect(page.getByRole("menuitem", { name: "Keluar" })).toBeVisible();
        await capture(page, info, "akun-terbuka");
        await accessible(page);
      }
      if (role !== "Owner") {
        await page.goto(tigaWorkspace ? "/head-office/pengaturan-wallet/" : "/gaya/b/faktur/");
        await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
        if (role === "HRD") {
          await capture(page, info, "akses-ditolak");
          await accessible(page);
          await page.getByRole("link", { name: "Kembali ke Head Office" }).click();
          await expect(page.getByRole("heading", { name: "Beranda Head Office" })).toBeVisible();
          await page.goto("/head-office/maintenance/");
          await expect(
            page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" }),
          ).toBeVisible();
        }
      }
    } finally {
      await context.close();
    }
  });
}

test("Purchasing mendapat ikon Finance di Head Office", async ({ browser }, info) => {
  const session = await sesiUji("qa-area-purchasing-" + randomUUID().slice(0, 8), "purchasing", true);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(session) });
  try {
    const page = await context.newPage();
    await page.goto("/head-office/");
    await expect(page.getByRole("heading", { name: "Beranda Head Office" })).toBeVisible();
    if (page.viewportSize()!.width === 360)
      await page.locator("header").getByRole("button", { name: "Buka atau tutup menu" }).click();
    const menu = page.getByRole("navigation", { name: "Menu Head Office" });
    await expect(menu.locator("[data-sidebar=group-label]").filter({ hasText: /^Finance$/ })).toHaveCount(
      page.viewportSize()!.width === 360 ? 1 : 0,
    );
    const supplier = menu.getByRole("link", { name: "Pembayaran Supplier", exact: true });
    await expect(supplier).toBeVisible();
    await expect(supplier.locator("svg.lucide-receipt-text")).toHaveCount(1);
  } finally {
    await context.close();
  }
});

test("Owner workspace Crew memakai ikon TriangleAlert untuk Lapor kerusakan", async ({ browser }, info) => {
  const session = await sesiUji("qa-owner-crew-" + randomUUID().slice(0, 8), "owner", true);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(session) });
  try {
    const page = await context.newPage();
    await page.goto("/outlet/");
    if (page.viewportSize()!.width === 360)
      await page.locator("header").getByRole("button", { name: "Buka atau tutup menu" }).click();
    const menu = page.getByRole("navigation", { name: "Menu Crew" });
    await expect(menu.getByRole("link", { name: "Lapor kerusakan", exact: true })
      .locator("svg.lucide-triangle-alert")).toHaveCount(1);
  } finally {
    await context.close();
  }
});

for (const [peran, awal, judul] of [
  ["finance", "/head-office/", "Beranda Head Office"],
  ["purchasing", "/central-kitchen/", "Beranda Central Kitchen"],
] as const) {
  test(`${peran} membuka halaman awal dari /`, async ({ browser }, info) => {
    const session = await sesiUji("qa-awal-" + peran + "-" + randomUUID().slice(0, 8), peran, true);
    const context = await browser.newContext({ ...info.project.use, storageState: storageUji(session) });
    try {
      const page = await context.newPage();
      await page.goto("/");
      await expect(page).toHaveURL(new RegExp(awal.replaceAll("/", "\\/") + "$"));
      await expect(page.getByRole("heading", { name: judul })).toBeVisible();
    } finally {
      await context.close();
    }
  });
}

async function ujiAbsen(browser: Browser, info: TestInfo) {
  const sesi = await sesiUji("qa-area-absen-" + randomUUID().slice(0, 8), "inventory", true);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(sesi) });
  try {
    const page = await context.newPage();
    await page.goto("/outlet/");
    await expect(page.getByRole("heading", { name: /^Halo, / })).toBeVisible();
    await expect(page.getByText("Absen (Apps Script)", { exact: true })).toHaveCount(0);
  } finally { await context.close(); }
}

test("Beranda tanpa tombol Apps Script saat alamat lama disetel", async ({ browser }, info) => {
  test.skip(!process.env.NEXT_PUBLIC_APLIKASI_LAMA_URL, "Dijalankan dengan build beralamat.");
  await ujiAbsen(browser, info);
});

test("Beranda tanpa tombol Apps Script saat alamat kosong", async ({ browser }, info) => {
  test.skip(Boolean(process.env.NEXT_PUBLIC_APLIKASI_LAMA_URL), "Dijalankan dengan build tanpa alamat.");
  await ujiAbsen(browser, info);
});
