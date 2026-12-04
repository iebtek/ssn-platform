import { randomUUID } from "node:crypto";
import { test, expect, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
import { sesiUji, storageUji } from "./local-auth.mjs";

test.use({ storageState: { cookies: [], origins: [] } });
const roles = {
  Owner: ["HRD", "Logistik & Maintenance", "Inventory", "Pengguna"],
  Manager: ["HRD", "Logistik & Maintenance", "Inventory"],
  Inventory: ["Inventory"],
  HRD: ["HRD"],
  Logistik: ["Logistik & Maintenance"],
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
  }
  await page.reload();
  await accessible(page);
  await capture(page, info, "privasi");
});
test("pengunjung dan pintu Masuk", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Beranda Team Outlet/CK" })).toBeVisible();

  await capture(page, info, "team");
  await accessible(page);
  const cards = page.locator("main a[target=_blank]");
  await expect(cards).toHaveCount(7);
  for (const card of await cards.all()) {
    await expect(card).toHaveAttribute("href", process.env.NEXT_PUBLIC_APLIKASI_LAMA_URL!);
  }
  await page
    .context()
    .route(process.env.NEXT_PUBLIC_APLIKASI_LAMA_URL!, (r) => r.fulfill({ body: "Aplikasi lama contoh" }));
  const popupEvent = page.waitForEvent("popup");
  await cards.first().click();
  const popup = await popupEvent;
  await expect(popup).toHaveURL(process.env.NEXT_PUBLIC_APLIKASI_LAMA_URL!);
  await popup.close();
  await expect(page.getByRole("button", { name: /Menu akun/ })).toHaveCount(0);
  await page.getByRole("link", { name: "Masuk (Head Office/CK)" }).click();
  await expect(page.getByRole("button", { name: "Masuk dengan Google" })).toBeVisible();
  await expect(page.locator("input")).toHaveCount(0);
  await capture(page, info, "masuk");
  for (const path of ["/gaya/b/stok/", "/head-office/"]) {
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
      const toggle = page.locator("header").getByRole("button", { name: "Buka atau tutup menu" });
      const mobile = page.viewportSize()!.width === 360;
      if (role === "Owner") await capture(page, info, mobile ? "sidebar-ditutup" : "akun-ciut");
      await toggle.click();
      const account = page.locator("[data-sidebar=footer]").getByRole("button", { name: /Menu akun/ });
      await expect(account).toContainText(role === "Owner" ? "Management" : role);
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
        await page.goto(ck ? "/head-office/pengguna/" : "/gaya/b/faktur/");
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

test("alamat kosong menonaktifkan semua kartu tim", async ({ page }) => {
  test.skip(Boolean(process.env.NEXT_PUBLIC_APLIKASI_LAMA_URL), "Dijalankan dengan build tanpa alamat.");
  await page.goto("/outlet/");
  const cards = page.locator("main a[aria-disabled=true]");
  await expect(cards).toHaveCount(7);
  await expect(page.locator("main section a[target=_blank][href]")).toHaveCount(0);
  await expect(page.getByText("Alamat aplikasi lama belum diatur", { exact: true })).toHaveCount(7);
});
