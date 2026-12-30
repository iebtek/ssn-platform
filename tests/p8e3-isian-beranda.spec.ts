import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const ujiInventory = test.extend({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

async function bukti(page: Page, info: TestInfo, nama: string) {
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (process.env.P8E3_GAMBAR && info.project.name.startsWith("chromium")) {
    await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8e3/" + nama + "-" + lebar + ".png",
      animations: "disabled", scale: "css" });
  }
}

ujiInventory("P8e3 · Beranda memberi tempat untuk grafik Pembelian sejak kartu tampil", async ({ page }, info) => {
  const folder = join(process.env.SSN_QA_OUT || "apps/web/out", "_next/static/chunks");
  const chunk = readdirSync(folder).find((nama) => nama.endsWith(".js") &&
    readFileSync(join(folder, nama), "utf8").includes("dotted-background-pattern-penjualan"));
  expect(chunk).toBeDefined();
  let lanjut: () => void = () => {};
  const tahan = new Promise<void>((selesai) => { lanjut = selesai; });
  await page.route("**/" + chunk, async (route) => {
    await tahan;
    await route.continue();
  });

  await page.goto("/central-kitchen/", { waitUntil: "commit" });
  const kerangka = page.locator("[data-kerangka-pembelian]");
  const kartu = page.locator("[data-grafik-penjualan]");
  try {
    await expect(kartu.getByText("Penjualan vs pembelian")).toBeVisible();
    await expect(kerangka).toHaveAttribute("aria-busy", "true");
    const awal = await kartu.boundingBox();
    if (process.env.P8E3_GAMBAR) await kerangka.scrollIntoViewIfNeeded();
    await bukti(page, info, "beranda-memuat");
    lanjut();
    const grafik = kartu.filter({ has: page.locator(".recharts-area-curve") });
    await expect(grafik).toBeVisible();
    await expect(kerangka).toHaveCount(0);
    const akhir = await grafik.boundingBox();
    expect(Math.abs(awal!.height - akhir!.height)).toBeLessThanOrEqual(1);
    if (process.env.P8E3_GAMBAR) await grafik.scrollIntoViewIfNeeded();
    await bukti(page, info, "beranda");
  } finally {
    lanjut();
  }
});

async function cekEditAngka(jumlah: Locator, awalan = "") {
  await jumlah.fill("1000");
  await expect(jumlah).toHaveValue(awalan + "1.000");
  await jumlah.evaluate((input: HTMLInputElement, pos) => input.setSelectionRange(pos, pos), awalan.length + 2);
  await jumlah.press("Backspace");
  await expect(jumlah).toHaveValue(awalan + "1.000");
  expect(await jumlah.evaluate((input: HTMLInputElement) => input.selectionStart)).toBe(awalan.length + 1);
  await jumlah.press("9");
  await expect(jumlah).toHaveValue(awalan + "19.000");
  await jumlah.press("Backspace");
  await expect(jumlah).toHaveValue(awalan + "1.000");
  await jumlah.evaluate((input: HTMLInputElement) => input.setSelectionRange(input.value.length, input.value.length));
  await jumlah.press("Backspace");
  await expect(jumlah).toHaveValue(awalan + "100");
  await jumlah.fill("12345");
  await expect(jumlah).toHaveValue(awalan + "12.345");
  await jumlah.evaluate((input: HTMLInputElement, pos) => input.setSelectionRange(pos, pos), awalan.length + 4);
  await jumlah.press("Backspace");
  await expect(jumlah).toHaveValue(awalan + "1.245");
  expect(await jumlah.evaluate((input: HTMLInputElement) => input.selectionStart)).toBe(awalan.length + 3);
  await jumlah.press("3");
  await expect(jumlah).toHaveValue(awalan + "12.345");
  expect(await jumlah.evaluate((input: HTMLInputElement) => input.selectionStart)).toBe(awalan.length + 4);
  await jumlah.evaluate((input: HTMLInputElement) => input.setSelectionRange(input.value.length, input.value.length));
  await jumlah.press(",");
  await jumlah.press("2");
  await expect(jumlah).toHaveValue(awalan + "12.345,2");
}

ujiInventory("P8e3 · angka berkelompok tetap bisa diedit di tengah", async ({ page }, info) => {
  await page.goto("/central-kitchen/contoh-komponen/");
  await page.getByRole("button", { name: "Buat dokumen", exact: true }).click();
  const jumlah = page.getByRole("textbox", { name: "Jumlah", exact: true });
  await cekEditAngka(jumlah);
  await bukti(page, info, "isian-angka");
});

async function katalogSatuBahan(page: Page) {
  const kolomId = new Map([
    ["/rest/v1/ck_bahan", "id"],
    ["/rest/v1/ck_bahan_satuan", "bahan_id"],
    ["/rest/v1/ck_stok_saldo", "item_id"],
    ["/rest/v1/ck_daftar_stok", "item_id"],
  ]);
  let idBahan: Promise<string> | undefined;
  // Uji isian memerlukan satu bahan nyata beserta satuannya. Data lain tetap dibaca seperti biasa.
  await page.route((url) => kolomId.has(url.pathname), async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    const url = new URL(route.request().url());
    idBahan ??= (async () => {
      const cari = new URL("/rest/v1/ck_bahan?select=id&status=eq.aktif&order=id&limit=1", url);
      const respons = await route.fetch({ url: cari.href });
      expect(respons.ok()).toBe(true);
      const [bahan] = await respons.json() as { id: string }[];
      expect(bahan?.id).toBeTruthy();
      return bahan.id;
    })();
    url.searchParams.set(kolomId.get(url.pathname)!, "eq." + await idBahan);
    await route.continue({ url: url.href });
  });
}

const ujiPurchasing = test.extend({ storageState: async ({}, pakai) => pakai(await storagePeran("purchasing")) });

for (const slug of ["bahan-baku", "purchase-order", "faktur-pembelian", "stok-opname", "stok-terbuang", "penjualan-ke-outlet"]) {
  const uji = slug === "bahan-baku" || slug === "purchase-order" ? ujiPurchasing : ujiInventory;
  uji("P8e3 · isian angka di " + slug, async ({ page }, info) => {
    page.setDefaultTimeout(10_000);
    if (slug !== "penjualan-ke-outlet") await katalogSatuBahan(page);
    await page.goto("/central-kitchen/" + slug + "/");
    const tombol = (name: string) => page.getByRole("button", { name, exact: true });
    const bahan = slug === "bahan-baku";
    await page.getByRole("button", { name: bahan ? /^Buat bahan baku$/i : /^Buat dokumen$/i }).click();
    if (!bahan) {
      await tombol("Atur Barang").click();
      const dialog = page.getByRole("dialog");
      await dialog.getByRole("row").filter({ has: page.getByRole("cell") }).getByRole("checkbox").first().check();
      await tombol("Terapkan (1)").click();
      // Dialog dapat mengembalikan fokus saat animasi tutup selesai.
      await expect(page.locator('[data-slot="dialog-content"]')).toHaveCount(0);
    }

    const harga = bahan || slug === "purchase-order" || slug === "faktur-pembelian";
    const input = (harga ? page.getByRole("textbox", { name: /^Harga (beli|satuan)$/i })
      : page.locator('main input[inputmode="decimal"]')).first();
    await cekEditAngka(input, harga ? "Rp" : "");
    if (process.env.P8E3_GAMBAR) {
      await input.evaluate((el) => {
        const tabel = el.closest("[data-slot=table-container]");
        const geser = tabel?.scrollLeft ?? 0;
        el.scrollIntoView({ block: "center", inline: "nearest" });
        if (tabel) tabel.scrollLeft = geser;
      });
    }
    await bukti(page, info, "isian-" + slug);
  });
}
