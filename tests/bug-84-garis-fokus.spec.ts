import { expect, test, type Locator, type Page } from "@playwright/test";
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

async function ukurTengah(daftar: Locator, tombol: Locator) {
  await tombol.evaluate((el) => (el as HTMLElement).click());
  return daftar.evaluate((el) => {
    const isi = el.firstElementChild;
    if (!(isi instanceof HTMLElement)) throw new Error("Pembungkus subkelompok tidak ditemukan");
    const transisi = el.getAnimations({ subtree: true }).filter((animasi) => animasi instanceof CSSTransition);
    if (!transisi.length) throw new Error("Transisi subkelompok tidak ditemukan");
    for (const animasi of transisi) {
      animasi.pause();
      animasi.currentTime = 140;
    }
    const tautan = isi.querySelector("a");
    if (!tautan) throw new Error("Tautan subkelompok tidak ditemukan");
    const kotakIsi = isi.getBoundingClientRect();
    const kotakTautan = tautan.getBoundingClientRect();
    const hasil = {
      tinggi: el.getBoundingClientRect().height,
      terbuka: el.getAttribute("data-open"),
      overflow: getComputedStyle(isi).overflow,
      jarakKanan: kotakIsi.right - kotakTautan.right,
    };
    for (const animasi of transisi) animasi.finish();
    return hasil;
  });
}

test("BUG-84 ring fokus utuh dan isi tertahan di tengah gerak", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 768, "Transisi subkelompok inline diuji di desktop.");
  await siapkanMenu(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/head-office/periode-gaji/");

  const daftar = page.locator('[data-subgrup="Gaji"]');
  const tombol = page.getByRole("navigation", { name: "Menu Head Office" }).getByRole("button", { name: "Gaji", exact: true });
  const tautan = daftar.getByRole("link", { name: "Periode gaji", exact: true });
  await expect(daftar).toHaveAttribute("data-open", "true");
  await tombol.press("Tab");
  await expect(tautan).toBeFocused();
  await expect(tautan).toHaveCSS("outline-style", "solid");
  await expect(tautan).toHaveCSS("outline-width", "2px");
  await expect(tautan).toHaveCSS("outline-offset", "-4px");
  await expect(daftar.locator(":scope > div")).toHaveCSS("overflow", "hidden");

  const tinggiBuka = (await daftar.boundingBox())!.height;
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const tutup = await ukurTengah(daftar, tombol);
  expect(tutup.terbuka).toBeNull();
  expect(tutup.overflow).toBe("hidden");
  expect(tutup.tinggi).toBeGreaterThan(0);
  expect(tutup.tinggi).toBeLessThan(tinggiBuka);
  expect(tutup.jarakKanan).toBeGreaterThanOrEqual(0);
  await expect.poll(async () => (await daftar.boundingBox())?.height ?? 0).toBe(0);

  const buka = await ukurTengah(daftar, tombol);
  expect(buka.terbuka).toBe("true");
  expect(buka.overflow).toBe("hidden");
  expect(buka.tinggi).toBeGreaterThan(0);
  expect(buka.tinggi).toBeLessThan(tinggiBuka);
  expect(buka.jarakKanan).toBeGreaterThanOrEqual(0);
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
