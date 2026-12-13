import { randomUUID } from "node:crypto";
import { test, expect, type Browser, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
import { sesiUji, storageUji } from "./local-auth.mjs";

test.use({ storageState: { cookies: [], origins: [] } });
const roles = {
  Owner: ["HRD", "Maintenance", "Logistik", "Finance"],
  Manager: ["HRD", "Maintenance", "Logistik", "Finance"],
  Inventory: [],
  HRD: ["HRD", "Finance"],
  Logistik: ["Maintenance", "Logistik"],
};
const menuFinance = {
  Owner: ["Pembayaran Supplier", "Laporan Pembayaran", "Transfer karyawan", "Pengaturan Wallet", "Kompensasi", "Seblak Berkah"],
  Manager: ["Pembayaran Supplier", "Laporan Pembayaran", "Transfer karyawan", "Kompensasi", "Seblak Berkah"],
  HRD: ["Seblak Berkah"],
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
for (const [role, groups] of Object.entries(roles)) {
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
      const ck = ["Owner", "Manager", "Inventory"].includes(role);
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
      await expect(page).toHaveURL((url) => url.pathname === (ck ? "/central-kitchen/" : "/head-office/"));
      await expect(
        page.getByRole("heading", { name: ck ? "Beranda Central Kitchen" : "Dashboard Head Office" }),
      ).toBeVisible();
      await page.goto("/head-office/");

      await expect(page.locator("main [data-slot=card-title]")).toHaveText(groups);
      if (groups.includes("HRD")) {
        const hrd = page.locator("main [data-slot=card]").filter({
          has: page.locator("[data-slot=card-title]").filter({ hasText: /^HRD$/ }),
        });
        await expect(hrd.getByRole("link", { name: "Pengaturan gaji", exact: true }))
          .toHaveAttribute("href", "/head-office/pengaturan-gaji/");
      }
      if (role === "Owner" || role === "Manager" || role === "HRD") {
        const finance = page.locator("main [data-slot=card]").filter({
          has: page.locator("[data-slot=card-title]").filter({ hasText: /^Finance$/ }),
        });
        await expect(finance.getByRole("link")).toHaveText(menuFinance[role]);
        await expect(finance.getByRole("link", { name: "Seblak Berkah", exact: true }))
          .toHaveAttribute("href", "/head-office/seblak-berkah/");
      }
      const toggle = page.locator("header").getByRole("button", { name: "Buka atau tutup menu" });
      const mobile = page.viewportSize()!.width === 360;
      if (role === "Owner") await capture(page, info, mobile ? "sidebar-ditutup" : "akun-ciut");
      await toggle.click();
      const account = page.locator("[data-sidebar=footer]").getByRole("button", { name: /Menu akun/ });
      await expect(account).toContainText(role);
      if (role === "Logistik") await capture(page, info, "menu-logistik");
      await page.getByRole("button", { name: /Pilih workspace/ }).click();
      const choices = page.getByRole("menuitem");
      await expect(choices).toHaveCount(ck ? 3 : 2);
      await expect(choices.filter({ hasText: "Central Kitchen" })).toHaveCount(ck ? 1 : 0);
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
        await page.goto(ck ? "/head-office/pengaturan-wallet/" : "/gaya/b/faktur/");
        await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
        if (role === "HRD") {
          await capture(page, info, "akses-ditolak");
          await accessible(page);
          await page.getByRole("link", { name: "Kembali ke Head Office" }).click();
          await expect(page.getByRole("heading", { name: "Dashboard Head Office" })).toBeVisible();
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

async function ujiAbsen(browser: Browser, info: TestInfo) {
  const sesi = await sesiUji("qa-area-absen-" + randomUUID().slice(0, 8), "inventory", true);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(sesi) });
  try {
    const page = await context.newPage();
    await page.goto("/outlet/");
    const alamat = process.env.NEXT_PUBLIC_APLIKASI_LAMA_URL;
    if (alamat) {
      const absen = page.getByRole("link", { name: "Absen (Apps Script)" });
      await expect(absen).toHaveAttribute("href", alamat);
      await context.route(alamat, (r) => r.fulfill({ body: "Aplikasi lama contoh" }));
      const [popup] = await Promise.all([page.waitForEvent("popup"), absen.click()]);
      await expect(popup).toHaveURL(alamat);
      await popup.close();
    } else {
      await expect(page.getByRole("button", { name: "Absen (Apps Script)" })).toBeDisabled();
      await expect(page.locator("main a[target=_blank][href]")).toHaveCount(0);
    }
  } finally { await context.close(); }
}

test("Absen memakai alamat lama yang ditetapkan saat build", async ({ browser }, info) => {
  test.skip(!process.env.NEXT_PUBLIC_APLIKASI_LAMA_URL, "Dijalankan dengan build beralamat.");
  await ujiAbsen(browser, info);
});

test("alamat kosong menonaktifkan tombol Absen", async ({ browser }, info) => {
  test.skip(Boolean(process.env.NEXT_PUBLIC_APLIKASI_LAMA_URL), "Dijalankan dengan build tanpa alamat.");
  await ujiAbsen(browser, info);
});
