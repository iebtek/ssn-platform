import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, lanjut) => lanjut(await storagePeran("owner")) });

const layar = "/central-kitchen/stok-opname/";
const pola = "**/rest/v1/ck_stok_opname?*";
const data = [{
  id: "e40ac521-9a93-4833-adcc-8821053502bc",
  nomor: "SO-UJI-MUAT",
  tanggal: "2026-11-27",
  dibuat_pada: "2026-11-27T00:00:00Z",
  status: "Draf",
}];
const baris = (page: Page) => page.getByRole("cell", { name: "SO-UJI-MUAT", exact: true });
const kerangka = (page: Page) => page.locator("[data-kerangka]");

test("memuat kembali sesudah dua permintaan masing-masing mencapai 15 detik", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium-1280", "Batas waktu aktual diuji sekali.");
  const mulai: number[] = [];
  let pulih = false;
  let lepas!: () => void;
  const tertahan = new Promise<void>((resolve) => { lepas = resolve; });
  await page.route(pola, async (route) => {
    mulai.push(Date.now());
    if (pulih) await route.fulfill({ json: data });
    else {
      await tertahan;
      await route.abort().catch(() => {});
    }
  });
  try {
    await page.goto(layar);
    await expect(kerangka(page)).toHaveCount(5);
    const galat = page.getByRole("alert").filter({ hasText: "Data belum berhasil dimuat" });
    await expect(galat).toBeVisible({ timeout: 38_000 });
    expect(mulai).toHaveLength(2);
    expect(mulai[1] - mulai[0]).toBeGreaterThanOrEqual(14_000);
    expect(Date.now() - mulai[1]).toBeGreaterThanOrEqual(14_000);
    await expect(kerangka(page)).toHaveCount(0);
    pulih = true;
    await galat.getByRole("button", { name: "Coba lagi" }).click();
    await expect(baris(page)).toBeVisible();
    expect(mulai).toHaveLength(3);
  } finally {
    lepas();
  }
});

for (const tema of ["terang", "gelap"]) {
  test("kerangka, galat koneksi, dan hasil pembacaan CK · " + tema, async ({ page }, info) => {
    let lanjut!: () => void;
    const tunggu = new Promise<void>((resolve) => { lanjut = resolve; });
    let pulih = false;
    let jumlah = 0;
    await page.route(pola, async (route) => {
      jumlah++;
      if (pulih) await route.fulfill({ json: data });
      else {
        await tunggu;
        await route.abort("internetdisconnected").catch(() => {});
      }
    });
    try {
      await page.goto(layar);
      await expect(kerangka(page)).toHaveCount(5);
      if (tema === "gelap") {
        await page.getByRole("button", { name: /Ganti tema/ }).click();
        await expect(page.locator("html")).toHaveClass(/dark/);
      }
      await expect(page.getByRole("columnheader", { name: "Status" })).toBeVisible();
      await expect(kerangka(page).first().locator("td").first()).toHaveCSS("padding-left", "16px");
      const animasi = kerangka(page).first().locator("td > [aria-hidden]").first();
      await expect(animasi).toHaveCSS("animation-name", "none");
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await expect(animasi).not.toHaveCSS("animation-name", "none");
      async function tangkap(nama: string) {
        if (!process.env.P3_MEMUAT_SCREENSHOTS || !info.project.name.startsWith("chromium")) return;
        await page.screenshot({
          animations: "disabled",
          path: "docs/modul/produksi-ck/qa-screenshot/p3/" + info.project.name + "-memuat-" + tema + "-" + nama + ".png",
        });
      }
      await tangkap("kerangka");
      lanjut();
      const galat = page.getByRole("alert").filter({ hasText: "Data belum berhasil dimuat" });
      await expect(galat).toContainText("Koneksi lambat atau terputus. Data Anda aman.");
      expect(jumlah).toBe(2);
      await tangkap("galat");
      pulih = true;
      await galat.getByRole("button", { name: "Coba lagi" }).click();
      await expect(baris(page)).toBeVisible();
      await expect(kerangka(page)).toHaveCount(0);
    } finally {
      lanjut();
    }
  });
}

test("kunci Web Locks yang tertahan tidak menghambat CK", async ({ page }) => {
  await page.addInitScript(() => {
    if (navigator.locks) navigator.locks.request = () => new Promise(() => {});
  });
  await page.route(pola, (r) => r.fulfill({ json: data }));
  await page.goto(layar, { waitUntil: "commit" });
  await expect(baris(page)).toBeVisible({ timeout: 6000 });
});

test("tab aktif kembali menyegarkan sesi lalu mengambil ulang daftar", async ({ page }) => {
  await page.route(pola, (r) => r.fulfill({ json: data }));
  await page.goto(layar);
  await expect(baris(page)).toBeVisible();
  const urutan: string[] = [];
  page.on("request", (r) => {
    const url = new URL(r.url());
    if (url.pathname.endsWith("/auth/v1/token") && url.searchParams.get("grant_type") === "refresh_token")
      urutan.push("sesi");
    if (url.pathname.endsWith("/rest/v1/ck_stok_opname")) urutan.push("daftar");
  });
  await page.evaluate(() => {
    const sekarang = Date.now;
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    Date.now = () => sekarang() - 61_000;
    document.dispatchEvent(new Event("visibilitychange"));
    Date.now = sekarang;
    Reflect.deleteProperty(document, "hidden");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(() => urutan.slice(0, 2)).toEqual(["sesi", "daftar"]);
});

test("galat database mempertahankan pesan dan tidak diulang", async ({ page }) => {
  let jumlah = 0;
  await page.route(pola, (r) => {
    jumlah++;
    return r.fulfill({ status: 403, json: { code: "42501", message: "AKSES_DITOLAK" } });
  });
  await page.goto(layar);
  await expect(page.getByRole("alert").filter({ hasText: "AKSES_DITOLAK" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Coba lagi" })).toHaveCount(0);
  expect(jumlah).toBe(1);
});

test("kerangka langsung diganti data saat respons pertama tiba", async ({ page }) => {
  let lanjut!: () => void;
  const tunda = new Promise<void>((resolve) => { lanjut = resolve; });
  await page.route(pola, async (r) => {
    await tunda;
    await r.fulfill({ json: data });
  });
  try {
    await page.goto(layar);
    await expect(kerangka(page)).toHaveCount(5);
    lanjut();
    await expect(baris(page)).toBeVisible();
    await expect(kerangka(page)).toHaveCount(0);
  } finally {
    lanjut();
  }
});

test("detail Purchase Order memakai kerangka selama isi dokumen dimuat", async ({ page }) => {
  const id = data[0].id;
  let lanjut!: () => void;
  const tunda = new Promise<void>((resolve) => { lanjut = resolve; });
  for (const view of ["ck_supplier", "ck_bahan", "ck_bahan_satuan", "ck_kategori"]) {
    await page.route("**/rest/v1/" + view + "?*", (r) => r.fulfill({ json: [] }));
  }
  await page.route("**/rest/v1/ck_purchase_order?*", (r) =>
    r.fulfill({ json: [{ ...data[0], nomor: "PO-UJI-MUAT", total: 0 }] }),
  );
  await page.route("**/rest/v1/ck_purchase_order_baris?*", async (r) => {
    await tunda;
    await r.fulfill({ json: [] });
  });
  try {
    const muatBaris = page.waitForRequest("**/rest/v1/ck_purchase_order_baris?*");
    await page.goto("/central-kitchen/purchase-order/?id=" + id);
    await muatBaris;
    await expect(kerangka(page)).toHaveCount(5);
    lanjut();
    await expect(page.getByRole("heading", { name: "Barang Dipesan" })).toBeVisible();
    await expect(kerangka(page)).toHaveCount(0);
  } finally {
    lanjut();
  }
});
