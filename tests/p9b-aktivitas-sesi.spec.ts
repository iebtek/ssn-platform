import { expect, test, type Page } from "@playwright/test";
import { sesiUji, storageUji } from "./local-auth.mjs";

const aktivitas = "ssn:aktivitas-sesi";
const alamat = "/central-kitchen/";
const pesan = "Sesi berakhir karena tidak dipakai 24 jam. Silakan masuk lagi.";
const menit = 60_000;
const sehari = 24 * 60 * menit;

test.use({
  storageState: async ({}, pakai) => {
    const sesi = await sesiUji("qa-p9b", "inventory", true);
    // Supabase lokal tetap memakai jam asli. Panjangkan jadwal refresh SDK
    // agar loncatan jam browser hanya menguji batas aktivitas aplikasi.
    await pakai(storageUji({ ...sesi, expires_at: Math.floor((Date.now() + 2 * sehari) / 1_000) }));
  },
});

async function tanggalAwal(page: Page, usia: number, sesiLama = false) {
  await page.addInitScript(({ kunci, usia, sesiLama }) => {
    if (sessionStorage.getItem("p9b-disiapkan")) return;
    const auth = localStorage.getItem("sb-127-auth-token");
    if (!auth) return;
    const token = JSON.parse(auth).access_token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/");
    const { session_id } = JSON.parse(atob(token));
    localStorage.setItem(kunci, JSON.stringify({ sesi: sesiLama ? "sesi-sebelumnya" : session_id, waktu: Date.now() - usia }));
    sessionStorage.setItem("p9b-disiapkan", "ya");
  }, { kunci: aktivitas, usia, sesiLama });
}

async function beranda(page: Page) {
  await expect(page.getByRole("heading", { name: "Beranda Central Kitchen", exact: true })).toBeVisible();
}

async function berakhir(page: Page) {
  await expect(page).toHaveURL(/\/masuk\/\?sesi=berakhir$/);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(pesan);
  await expect(page.getByRole("button", { name: "Masuk dengan Google" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
}

async function bacaWaktu(page: Page): Promise<number> {
  return page.evaluate((kunci) => JSON.parse(localStorage.getItem(kunci)!).waktu, aktivitas);
}

test("23 jam 59 menit masih login dan membuka layar memperbarui aktivitas", async ({ page }) => {
  const sekarang = Date.now();
  await page.clock.setFixedTime(sekarang);
  await tanggalAwal(page, sehari - menit);
  await page.goto(alamat);
  await beranda(page);
  await expect.poll(() => bacaWaktu(page)).toBe(sekarang);
});

test("24 jam 1 menit saat membuka langsung keluar dengan pesan", async ({ page }, info) => {
  await page.clock.setFixedTime(Date.now());
  await tanggalAwal(page, sehari + menit);
  await page.goto(alamat);
  await berakhir(page);
  if (process.env.P9B_GAMBAR && info.project.name.startsWith("chromium")) {
    await page.screenshot({
      path: "docs/modul/produksi-ck/qa-screenshot/p9b/sesi-berakhir-" + page.viewportSize()!.width + ".png",
      animations: "disabled",
    });
  }
});

test("tab terbuka tanpa aktivitas keluar setelah 24 jam dan tab lain kehilangan sesi", async ({ page, context }) => {
  const sekarang = Date.now();
  await page.clock.install({ time: sekarang });
  await page.clock.pauseAt(sekarang + 5_000);
  await page.goto(alamat);
  await beranda(page);

  const lain = await context.newPage();
  await lain.goto(alamat);
  await beranda(lain);
  await page.bringToFront();
  const waktu = await bacaWaktu(page);
  await page.clock.fastForward(waktu + sehari + menit - await page.evaluate(() => Date.now()));
  await berakhir(page);
  await expect(lain).toHaveURL(/\/masuk\/(?:\?sesi=berakhir)?$/);
  await expect(lain.getByRole("heading", { name: "Masuk ke SSN Platform" })).toBeVisible();
});

test("aktivitas dicatat paling sering sekali per menit, termasuk gulir", async ({ page }) => {
  const sekarang = Date.now();
  await page.clock.setFixedTime(sekarang);
  await page.goto(alamat);
  await beranda(page);
  await expect.poll(() => bacaWaktu(page)).toBe(sekarang);

  await page.clock.setFixedTime(sekarang + 10_000);
  await page.keyboard.press("Shift");
  expect(await bacaWaktu(page)).toBe(sekarang);

  const waktuGulir = sekarang + 2 * menit;
  await page.clock.setFixedTime(waktuGulir);
  await page.evaluate(() => window.dispatchEvent(new Event("scroll")));
  await expect.poll(() => bacaWaktu(page)).toBe(waktuGulir);

  const waktuKetuk = waktuGulir + menit;
  await page.clock.setFixedTime(waktuKetuk);
  await page.getByRole("heading", { name: "Beranda Central Kitchen", exact: true }).click();
  await expect.poll(() => bacaWaktu(page)).toBe(waktuKetuk);
});

test("tab yang kembali terlihat memeriksa batas sebelum mencatat aktivitas baru", async ({ page }) => {
  const sekarang = Date.now();
  await page.clock.setFixedTime(sekarang);
  await page.goto(alamat);
  await beranda(page);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.clock.setFixedTime(sekarang + sehari + menit);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await berakhir(page);
});

test("login baru mengganti waktu sesi lama meski telah melewati 24 jam", async ({ page }) => {
  const sekarang = Date.now();
  await page.clock.setFixedTime(sekarang);
  await tanggalAwal(page, sehari + menit, true);
  await page.goto(alamat);
  await beranda(page);
  await expect.poll(() => bacaWaktu(page)).toBe(sekarang);
});

test("perpanjangan token otomatis tidak dihitung sebagai aktivitas", async ({ page }) => {
  const sekarang = Date.now();
  await page.clock.install({ time: sekarang });
  await page.clock.pauseAt(sekarang + 5_000);
  await page.goto(alamat);
  await beranda(page);
  const waktu = await bacaWaktu(page);
  await page.evaluate(() => {
    const kunciAuth = "sb-127-auth-token";
    const auth = JSON.parse(localStorage.getItem(kunciAuth)!);
    localStorage.setItem(kunciAuth, JSON.stringify({ ...auth, expires_at: Math.floor(Date.now() / 1_000) - 1 }));
  });
  const refresh = page.waitForResponse((r) => {
    const url = new URL(r.url());
    return url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "refresh_token";
  });
  const peran = page.waitForResponse((r) => new URL(r.url()).pathname === "/rest/v1/rpc/peran_saya");
  await page.clock.fastForward(menit);
  expect((await refresh).ok()).toBe(true);
  expect((await peran).ok()).toBe(true);
  await beranda(page);
  expect(await bacaWaktu(page)).toBe(waktu);
});

for (const metode of ["getItem", "setItem"] as const) {
  test("tetap login saat pencatatan aktivitas " + metode + " ditolak", async ({ page }) => {
    await page.clock.setFixedTime(Date.now());
    await tanggalAwal(page, sehari + menit);
    const errors: string[] = [];
    await page.addInitScript(({ kunci, metode }) => {
      const akses = Storage.prototype[metode] as (key: string, value?: string) => string | null | void;
      Object.defineProperty(Storage.prototype, metode, { configurable: true, value: function (this: Storage, key: string, value?: string) {
        if (key === kunci) throw new DOMException("Penyimpanan ditolak", "SecurityError");
        return akses.call(this, key, value);
      } });
    }, { kunci: aktivitas, metode });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(alamat);
    await beranda(page);
    await expect(page).toHaveURL(/\/central-kitchen\/$/);
    expect(errors).toEqual([]);
  });
}
