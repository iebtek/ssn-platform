import { test as base, expect, type Page, type Response, type TestInfo } from "@playwright/test";
import { auditAksesibilitas } from "./audit-aksesibilitas";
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
async function bukti(page: Page, info: TestInfo, layar: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  if (process.env.P1_SCREENSHOTS && info.project.name.startsWith("chromium")) {
    const folder = "docs/modul/produksi-ck/qa-screenshot/p1";
    await mkdir(folder, { recursive: true });
    await page.screenshot({
      path: folder + "/terang-" + page.viewportSize()!.width + "-" + layar + ".png",
      animations: "disabled",
      mask: [page.locator("td:first-child > span")],
      maskColor: "#888888",
    });
  }
}
async function axe(page: Page) {
  const { violations } = await auditAksesibilitas(page);
  expect(violations.map((v) => ({ rule: v.id, nodes: v.nodes.map((n) => n.target) }))).toEqual([]);
}
test(
  "undangan Google, akses Owner dan pencabutan sesi",
  async ({ page, browser, alias }, info) => {
    const alamat = alamatUji(alias);
    await page.goto("/masuk/");
    await expect(page).toHaveURL(/\/masuk\/$/);
    const google = page.getByRole("button", { name: "Masuk dengan Google" });
    await expect(google).toBeVisible();
    await expect(page.getByRole("img", { name: "Seblak Ngambek" })).toHaveJSProperty("naturalWidth", 920);

    await axe(page);
    await bukti(page, info, "masuk");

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
    await expect(page.getByText("Akun Google ini belum diundang. Minta HRD mengundangmu.")).toBeVisible();
    await bukti(page, info, "belum-diundang");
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
    await expect(page.getByRole("navigation", { name: "Menu Head Office" })
      .getByRole("link", { name: "Pengguna", exact: true })).toHaveCount(0);
    await page.goto("/head-office/pengguna/");
    await expect(page).toHaveURL(/\/head-office\/data-karyawan\/$/);
    await expect(page.getByRole("heading", { name: "Data Karyawan" })).toBeVisible();
    const tabelKaryawan = page.getByRole("table", { name: "Data Karyawan", exact: true });
    await expect(tabelKaryawan).toBeVisible();
    await expect(tabelKaryawan).not.toHaveAttribute("aria-busy", "true");
    await axe(page);
    await bukti(page, info, "daftar");
    await page.getByRole("button", { name: "Undang pengelola", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("combobox", { name: "Peran" }).click();
    await expect(page.getByRole("option")).toHaveText([
      "Owner",
      "Manager",
      "HRD",
      "Logistik",
      "Inventory",
      "Purchasing",
      "Finance",
    ]);
    await page.keyboard.press("Escape");
    await axe(page);
    await bukti(page, info, "undang");
    await dialog.getByLabel("Alamat akun Google").fill(alamat);
    await dialog.getByRole("combobox", { name: "Peran" }).click();
    await page.getByRole("option", { name: "Inventory", exact: true }).click();
    await dialog.getByRole("button", { name: "Undang pengelola", exact: true }).click();
    await page.getByRole("textbox", { name: "Cari nama atau ID" }).fill(alamat);
    const row = page.getByRole("row").filter({ hasText: /^qa-•••/ });
    await expect(row).not.toContainText(alamat);
    await expect(row).toContainText("Inventory");
    async function tindakan(aksi: string, konfirmasi: string) {
      await row.getByRole("button", { name: /^Aksi / }).click();
      await page.getByRole("menuitem", { name: "Akses akun" }).click();
      if (aksi === "Ganti peran") {
        await dialog.getByRole("combobox", { name: "Peran" }).click();
        await page.getByRole("option", { name: "HRD", exact: true }).click();
      }
      if (aksi === "Cabut") {
        await dialog.getByRole("button", { name: "Cabut akses", exact: true }).click();
        await page.getByRole("alertdialog").getByRole("button", { name: "Cabut akses", exact: true }).click();
      } else await dialog.getByRole("button", { name: konfirmasi, exact: true }).click();
      await expect(dialog).toBeHidden();
    }
    await tindakan("Ganti peran", "Simpan");
    await expect(row).toContainText("HRD");
    const session = await sesiUji(alias, "hrd");
    // Uji hook dengan sesi yang belum dipakai browser. Browser menutup sesinya sendiri ketika akses dicabut.
    const sesiUjiRefresh = await sesiUji(alias, "hrd");
    const context = await browser.newContext({ ...info.project.use, storageState: storageUji(session) });
    try {
      const hrd = await context.newPage();
      await hrd.goto("/head-office/");
      await expect(hrd.getByRole("heading", { name: "Dashboard Head Office" })).toBeVisible();

      if (hrd.viewportSize()!.width === 360)
        await hrd.getByRole("button", { name: "Buka atau tutup menu" }).click();
      await expect(hrd.getByRole("navigation", { name: "Menu Head Office" })).toBeVisible();
      await expect(hrd.getByRole("link", { name: "Pengguna", exact: true })).toHaveCount(0);
      await hrd.goto("/head-office/pengguna/");
      await expect(hrd).toHaveURL(/\/head-office\/data-karyawan\/$/);
      await expect(hrd.getByRole("heading", { name: "Data Karyawan" })).toBeVisible();
      await expect(hrd.getByRole("button", { name: "Undang pengelola" })).toHaveCount(0);
      await expect(hrd.getByRole("table", { name: "Data Karyawan" }).getByText(alamat, { exact: true })).toHaveCount(0);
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
      const navigasiMasuk: (string | null)[] = [];
      hrd.on("request", (request) => {
        const url = new URL(request.url());
        if (request.isNavigationRequest() && url.pathname === "/masuk/") {
          navigasiMasuk.push(url.searchParams.get("error_description"));
        }
      });
      // WebKit masih menjalankan dokumen lama saat respons navigasi tertahan.
      // Fokus pada saat itu tidak boleh memicu pengalihan kedua tanpa alasan.
      if (info.project.use.browserName === "webkit") {
        await hrd.route((url) => url.pathname === "/masuk/" && url.searchParams.get("error_description") === "AKSES_DICABUT",
          async (route) => {
            await hrd.evaluate(async () => {
              window.dispatchEvent(new Event("focus"));
              await new Promise<void>((selesai) => setTimeout(selesai, 0));
            });
            await route.continue();
          });
      }
      await page.bringToFront();
      await tindakan("Cabut", "Cabut akses");
      await expect(row).toContainText("Nonaktif");
      await row.getByRole("button", { name: /^Aksi / }).click();
      await page.getByRole("menuitem", { name: "Akses akun" }).click();
      const riwayat = dialog.getByRole("table", { name: "Riwayat akses" });
      await expect(riwayat.getByText("Akses dicabut")).toBeVisible();
      await expect(riwayat.getByText("Inventory → HRD")).toBeVisible();
      await expect(riwayat.getByText("Diundang sebagai Inventory")).toBeVisible();
      await expect(riwayat.getByText("Masuk terakhir")).toBeVisible();
      await dialog.getByRole("button", { name: "Batal", exact: true }).click();
      const refresh = await context.request.post(
        process.env.NEXT_PUBLIC_SUPABASE_URL + "/auth/v1/token?grant_type=refresh_token",
        {
          headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
          data: { refresh_token: sesiUjiRefresh.refresh_token },
        },
      );
      expect(refresh.ok()).toBe(false);
      expect((await refresh.json()).msg).toContain("AKSES_DICABUT");
      await hrd.bringToFront();
      // Browser headless dapat mempertahankan fokus ketika berpindah konteks.
      await hrd.evaluate(() => window.dispatchEvent(new Event("focus")));
      await expect(hrd.getByText("Akses kamu sudah dicabut")).toBeVisible({ timeout: 15000 });
      expect(navigasiMasuk).toEqual(["AKSES_DICABUT"]);
      await bukti(hrd, info, "dicabut");
      await tindakan("Aktifkan", "Aktifkan");
      await expect(row).toContainText("Aktif");
    } finally {
      await context.close();
    }
    if (page.viewportSize()!.width === 360)
      await page.getByRole("button", { name: "Buka atau tutup menu" }).click();
    await page.getByRole("button", { name: /Menu akun/ }).click();
    await bukti(page, info, "keluar");
    await page.getByRole("menuitem", { name: "Keluar" }).click();
    await expect(google).toBeVisible();
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Selamat datang" })).toBeVisible();
  },
);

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
  await expect(page.getByText("Gagal masuk. Coba lagi atau hubungi HRD.")).toBeVisible();
});

const periksaPeran = "**/rest/v1/rpc/peran_saya";

for (const [alamat, judul] of [
  ["/central-kitchen/?asal=uji#kembali", "Beranda Central Kitchen"],
  ["/outlet/", "Halo, Tim INVENTORY"],
] as const) {
  test("Refresh token yang ditolak mengarahkan pengguna ke Masuk dari " + alamat, async ({ browser, alias }, info) => {
    const sesi = await sesiUji(alias, "inventory", true);
    const context = await browser.newContext({ ...info.project.use, storageState: storageUji(sesi) });
    try {
      const page = await context.newPage();
      // Tahan pemeriksaan susulan dari peristiwa Auth agar hasil diuji pada kegagalan pertama.
      const mulai = Date.now();
      await page.clock.install({ time: mulai });
      await page.clock.pauseAt(mulai + 5_000);
      await page.goto(alamat);
      const halaman = page.getByRole("heading", { name: judul, exact: true });
      const tautanMasuk = page.getByRole("link", { name: "Masuk (Head Office/CK)" });
      await expect(halaman).toBeVisible();
      await expect(tautanMasuk).toHaveCount(0);
      const sesiKedaluwarsa = storageUji({
        ...sesi,
        expires_at: Math.floor(Date.now() / 1000) - 60,
        refresh_token: randomUUID(),
      });
      const ditolak = page.waitForResponse((r) => {
        const url = new URL(r.url());
        return url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "refresh_token";
      });
      await page.evaluate((simpanan) => {
        for (const { name, value } of simpanan) localStorage.setItem(name, value);
        window.dispatchEvent(new Event("focus"));
      }, sesiKedaluwarsa.origins[0].localStorage);
      expect((await ditolak).status()).toBe(400);
      await expect(page).toHaveURL(/\/masuk\/$/);
      await expect(page.getByRole("heading", { name: "Selamat datang" })).toBeVisible();
      expect(await page.evaluate(() => sessionStorage.getItem("ssn-kembali"))).toBe(alamat);
      await expect(page.getByRole("button", { name: "Coba lagi", exact: true })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });
}

for (const [alamat, peran, tujuan, judul, label] of [
  ["/", "hrd", "/head-office/", "Dashboard Head Office", "HRD"],
  ["/central-kitchen/", "inventory", "/central-kitchen/", "Beranda Central Kitchen", "Inventory"],
  ["/central-kitchen/", "purchasing", "/central-kitchen/", "Beranda Central Kitchen", "Purchasing"],
] as const) {
  test.describe("Akses " + peran, () => {
    test.use({ storageState: async ({ alias }, lanjut) => lanjut(storageUji(await sesiUji(alias, peran, true))) });

    test("Pemeriksaan akses dapat dicoba ulang dari " + alamat, async ({ page, isMobile }) => {
      const kunci = "qa-coba-akses";
      await page.addInitScript((kunci) => {
        const fetchAsli = window.fetch;
        let sudahPeriksa = false;
        window.fetch = (input, init) => {
          const url = input instanceof Request ? input.url : String(input);
          if (!url.endsWith("/rest/v1/rpc/peran_saya")) return fetchAsli(input, init);
          if (sudahPeriksa && !sessionStorage.getItem(kunci)) sessionStorage.setItem(kunci, "otomatis");
          sudahPeriksa = true;
          return fetchAsli(input, init);
        };
      }, kunci);
      // Ganggu sekali. Setelah itu browser membaca respons Supabase langsung.
      await page.route(periksaPeran, (route) => route.abort("internetdisconnected"), { times: 1 });
      await page.goto(alamat);

      const galat = page.getByRole("alert").filter({ hasText: "Koneksi lambat atau terputus." });
      const coba = galat.getByRole("button", { name: "Coba lagi", exact: true });
      await expect(coba).toBeVisible();
      await coba.evaluate((tombol, kunci) => {
        tombol.addEventListener("click", () => {
          if (!sessionStorage.getItem(kunci)) sessionStorage.setItem(kunci, "klik");
        }, { once: true, capture: true });
        window.dispatchEvent(new Event("focus"));
        document.dispatchEvent(new Event("visibilitychange"));
      }, kunci);
      await expect(galat).toBeVisible();
      await expect(page).toHaveURL((url) => url.pathname === alamat);
      const [izin] = await Promise.all([
        page.waitForResponse(periksaPeran),
        coba.click(),
      ]);
      expect(izin.ok()).toBe(true);
      await expect(page).toHaveURL((url) => url.pathname === tujuan);
      await expect(page.getByRole("heading", { name: judul, exact: true })).toBeVisible();
      expect(await page.evaluate((kunci) => sessionStorage.getItem(kunci), kunci)).toBe("klik");
      await expect(galat).toHaveCount(0);
      if (isMobile) await page.getByRole("button", { name: "Buka atau tutup menu" }).click();
      await expect(page.getByRole("button", { name: /Menu akun/ }).getByText(label, { exact: true })).toBeVisible();
    });
  });
}

test("Pemeriksaan berkala yang gagal mempertahankan halaman pengguna aktif", async ({ browser, alias }, info) => {
  const sesi = await sesiUji(alias, "inventory", true);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(sesi) });
  try {
    const page = await context.newPage();
    const mulai = Date.now();
    await page.clock.install({ time: mulai });
    await page.clock.pauseAt(mulai + 5_000);
    await page.goto("/central-kitchen/");
    const judul = page.getByRole("heading", { name: "Beranda Central Kitchen", exact: true });
    await expect(judul).toBeVisible();
    await judul.evaluate((el) => {
      const root = document.documentElement;
      root.dataset.ujiPeriksaSesi = "aktif";
      new MutationObserver(() => {
        if (!el.isConnected) root.dataset.ujiPeriksaSesi = "terlepas";
      }).observe(document.body, { childList: true, subtree: true });
    });

    await page.route(periksaPeran, (route) => route.abort("internetdisconnected"), { times: 1 });
    const gagal = page.waitForEvent("requestfailed", (r) => new URL(r.url()).pathname === "/rest/v1/rpc/peran_saya");
    await page.clock.fastForward(60_000);
    await gagal;
    await expect(judul).toBeVisible();
    await expect(page.getByRole("button", { name: "Coba lagi", exact: true })).toHaveCount(0);

    let responsPulih: Response | undefined;
    const catatPemulihan = (respons: Response) => {
      if (new URL(respons.url()).pathname === "/rest/v1/rpc/peran_saya") responsPulih ??= respons;
    };
    page.on("response", catatPemulihan);
    try {
      // requestfailed bisa tiba sebelum pemeriksaan selesai di browser. Interval
      // melewati pemeriksaan yang masih berjalan, lalu memeriksa lagi pada tick berikutnya.
      await expect.poll(async () => {
        if (!responsPulih) await page.clock.fastForward(60_000);
        return Boolean(responsPulih);
      }, { message: "Pemeriksaan berkala berikutnya mengembalikan respons peran" }).toBe(true);
    } finally {
      page.off("response", catatPemulihan);
    }
    const izin = responsPulih!;
    expect(izin.ok()).toBe(true);
    expect(await izin.json()).toBe("inventory");
    await expect(page).toHaveURL(/\/central-kitchen\/$/);
    await expect(judul).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-uji-periksa-sesi", "aktif");
  } finally {
    await context.close();
  }
});
