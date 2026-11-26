import { test as base, expect, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { alamatUji, hapusAkunSkenario, penolakan, sesiUji, storageUji } from "./local-auth.mjs";

const test = base.extend<{ alias: string }>({
  alias: async ({}, jalankan) => {
    const alias = "qa-" + randomUUID().slice(0, 8);
    try {
      await jalankan(alias);
    } finally {
      hapusAkunSkenario(alias);
    }
  },
});
test.use({ storageState: { cookies: [], origins: [] } });
async function bukti(page: Page, info: TestInfo, mode: string, layar: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  if (process.env.P1_SCREENSHOTS && info.project.name.startsWith("chromium")) {
    const folder = "docs/modul/produksi-ck/qa-screenshot/p1";
    await mkdir(folder, { recursive: true });
    await page.screenshot({
      path: folder + "/" + mode + "-" + page.viewportSize()!.width + "-" + layar + ".png",
      animations: "disabled",
      mask: [page.locator("td:first-child > span")],
      maskColor: "#888888",
    });
  }
}
async function axe(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => ({ rule: v.id, nodes: v.nodes.map((n) => n.target) }))).toEqual([]);
}
for (const mode of ["terang", "gelap"]) {
  test(
    mode + " · undangan Google, akses Owner dan pencabutan sesi",
    async ({ page, browser, alias }, info) => {
      const alamat = alamatUji(alias);
      await page.goto("/masuk/");
      await expect(page).toHaveURL(/\/masuk\/$/);
      const google = page.getByRole("button", { name: "Masuk dengan Google" });
      await expect(google).toBeVisible();
      await expect(page.getByRole("img", { name: "Seblak Ngambek" })).toHaveJSProperty("naturalWidth", 920);
      if (mode === "gelap") await page.getByRole("button", { name: /Ganti tema/ }).click();
      await axe(page);
      await bukti(page, info, mode, "masuk");

      // Google eksternal digantikan oleh hasil hook database; Callback UI tetap jalur aplikasi.
      const reason = penolakan(alias);
      expect(reason).toBe("BELUM_DIUNDANG");
      await page.route("**/auth/v1/settings", (route) =>
        route.fulfill({ json: { external: { google: true } } }),
      );
      await page.route("**/auth/v1/authorize?**", async (route) => {
        const request = new URL(route.request().url());
        expect(request.searchParams.get("provider")).toBe("google");
        const callback = new URL(request.searchParams.get("redirect_to")!);
        expect(callback.pathname).toBe("/masuk/");
        callback.searchParams.set("error", "access_denied");
        callback.searchParams.set("error_description", reason);
        // WebKit Playwright memerlukan dokumen perantara untuk navigasi lintas origin.
        await route.fulfill({
          contentType: "text/html",
          body: `<script>location.replace(${JSON.stringify(callback.href)})</script>`,
        });
      });
      await google.click();
      await expect(page.getByText("Akun Google ini belum diundang. Minta Owner mengundangmu.")).toBeVisible();
      await bukti(page, info, mode, "belum-diundang");
      await page.goto("/head-office/");
      await expect(page).toHaveURL(/\/masuk\/$/);
      await expect(google).toBeVisible();

      const owner = await sesiUji("qa-owner", "owner", true);
      await page.evaluate(
        (session) => localStorage.setItem("sb-127-auth-token", JSON.stringify(session)),
        owner,
      );
      await page.reload();
      await expect(page.getByRole("heading", { name: "Dashboard Head Office" })).toBeVisible();
      if (page.viewportSize()!.width === 360)
        await page.getByRole("button", { name: "Buka atau tutup menu" }).click();
      await page
        .getByRole("navigation", { name: "Menu Head Office" })
        .getByRole("link", { name: "Pengguna", exact: true })
        .click();
      await expect(page.getByRole("table")).toBeVisible();
      await axe(page);
      await bukti(page, info, mode, "daftar");
      await page.getByRole("button", { name: "Undang", exact: true }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await expect(dialog.getByLabel("Peran").locator("option")).toHaveText([
        "Owner",
        "Manager",
        "HRD",
        "Logistik",
        "Inventory",
      ]);
      await axe(page);
      await bukti(page, info, mode, "undang");
      await dialog.getByLabel("Alamat akun Google").fill(alamat);
      await dialog.getByLabel("Peran").selectOption("inventory");
      await dialog.getByRole("button", { name: "Undang", exact: true }).click();
      const row = page.getByRole("row").filter({ hasText: alamat });
      const kelola = row.getByRole("button");
      await expect(row).toContainText("Inventory");
      async function tindakan(aksi: string, konfirmasi: string) {
        await kelola.click();
        await page.getByRole("menuitem", { name: aksi, exact: true }).click();
        if (aksi === "Ganti peran") await dialog.getByLabel("Peran").selectOption("hrd");
        await dialog.getByRole("button", { name: konfirmasi, exact: true }).click();
        await expect(dialog).toBeHidden();
      }
      await tindakan("Ganti peran", "Simpan");
      await expect(row).toContainText("HRD");
      const session = await sesiUji(alias, "hrd");
      const context = await browser.newContext({ ...info.project.use, storageState: storageUji(session) });
      try {
        const hrd = await context.newPage();
        await hrd.goto("/head-office/");
        await expect(hrd.getByRole("heading", { name: "Dashboard Head Office" })).toBeVisible();
        if (mode === "gelap") await hrd.getByRole("button", { name: /Ganti tema/ }).click();
        if (hrd.viewportSize()!.width === 360)
          await hrd.getByRole("button", { name: "Buka atau tutup menu" }).click();
        await expect(hrd.getByRole("navigation", { name: "Menu Head Office" })).toBeVisible();
        await expect(hrd.getByRole("link", { name: "Pengguna", exact: true })).toHaveCount(0);
        await hrd.goto("/head-office/pengguna/");
        await expect(hrd.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
        const response = await context.request.get(
          process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/undangan?select=id",
          {
            headers: {
              apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
              Authorization: "Bearer " + session.access_token,
            },
          },
        );
        expect(response.status()).toBe(200);
        expect(await response.json()).toEqual([]);
        await page.bringToFront();
        await tindakan("Cabut", "Cabut");
        await expect(row).toContainText("Dicabut");
        await hrd.bringToFront();
        // Browser headless dapat mempertahankan fokus ketika berpindah konteks.
        await hrd.evaluate(() => window.dispatchEvent(new Event("focus")));
        await expect(hrd.getByText("Akses kamu sudah dicabut")).toBeVisible({ timeout: 15000 });
        await bukti(hrd, info, mode, "dicabut");
        const refresh = await context.request.post(
          process.env.NEXT_PUBLIC_SUPABASE_URL + "/auth/v1/token?grant_type=refresh_token",
          {
            headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
            data: { refresh_token: session.refresh_token },
          },
        );
        expect(refresh.ok()).toBe(false);
        expect((await refresh.json()).msg).toContain("AKSES_DICABUT");
        await tindakan("Aktifkan", "Aktifkan");
        await expect(row).toContainText("Aktif");
      } finally {
        await context.close();
      }
      if (page.viewportSize()!.width === 360)
        await page.getByRole("button", { name: "Buka atau tutup menu" }).click();
      await page.getByRole("button", { name: /Menu akun/ }).click();
      await bukti(page, info, mode, "keluar");
      await page.getByRole("menuitem", { name: "Keluar" }).click();
      await expect(google).toBeVisible();
      await page.goto("/");
      await expect(page.getByRole("heading", { name: "Beranda Team Outlet/CK" })).toBeVisible();
    },
  );
}

test("Masuk membedakan Google belum aktif dan gangguan layanan", async ({ page }) => {
  await page.goto("/masuk/");
  const login = page.getByRole("button", { name: "Masuk dengan Google" });
  await page.route("**/auth/v1/settings", (route) =>
    route.fulfill({ json: { external: { google: false } } }),
  );
  await login.click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Login Google belum disiapkan di lingkungan ini. Hubungi PM." }),
  ).toBeVisible();
  await page.route("**/auth/v1/settings", (route) => route.fulfill({ status: 503 }));
  await login.click();
  await expect(page.getByText("Gagal masuk. Coba lagi atau hubungi Owner.")).toBeVisible();
});
