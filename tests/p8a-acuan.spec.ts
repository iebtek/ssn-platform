import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { test, expect, type Page, type TestInfo } from "@playwright/test";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { hitungHpp, nilaiResep, type Produk } from "../apps/web/app/central-kitchen/acuan-produksi/resep";

const alamat = "/central-kitchen/acuan-produksi/";
const nama = "[Contoh] Bumbu Kencur";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function bukaMenu(page: Page) {
  await page.goto("/central-kitchen/");
  const buka = tombol(page, "Buka atau tutup menu");
  await expect(buka).toBeVisible();
  if (await buka.getAttribute("aria-expanded") !== "true") await buka.click();
  const menu = page.getByRole("navigation", { name: "Menu Central Kitchen" });
  const produksi = tombol(page, "Produksi").and(menu.getByRole("button"));
  await expect(produksi).toBeVisible();
  if (await produksi.getAttribute("aria-expanded") !== "true") await produksi.click();
  await menu.getByRole("link", { name: "Acuan Produksi", exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === alamat);
  await expect(page.getByText("Prototipe · data contoh, belum tersimpan")).toBeVisible();
}

async function cek(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map((n) => [n.target, n.failureSummary])])).toEqual([]);
}
async function aturTema(page: Page, gelap: boolean) {
  await page.locator("html").evaluate(async (el, gelap) => {
    el.classList.toggle("dark", gelap);
    await new Promise<void>((selesai) => requestAnimationFrame(() => requestAnimationFrame(() => selesai())));
    await Promise.all(document.getAnimations().filter((a) => a instanceof CSSTransition)
      .map((a) => a.finished.catch(() => undefined)));
  }, gelap);
}
async function bukti(page: Page, info: TestInfo, layar: string) {
  await cek(page);
  if (process.env.P8A_SCREENSHOTS && info.project.name.startsWith("chromium")) {
    await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8a/" + page.viewportSize()!.width + "-" + layar + ".png" });
  }
  await aturTema(page, true);
  try {
    await cek(page);
  } finally {
    await aturTema(page, false);
  }
}

test("HPP standar dan batas sub-resep", () => {
  expect(hitungHpp([1_000_000, 500_000], 5, 25_000, 10, 25)).toEqual({
    batch: 1_575_000, porsi: 630, kemasan: 15_750,
  });
  expect(hitungHpp([100], 0, 250)).toEqual({ batch: 100 });
  const buat = (id: string, turunan: string): Produk => ({
    id, nama: id, jenis: "Produksi", versi: [{ nomor: 1, status: "Aktif", hasil: 10, addCost: 0,
      baris: [{ id: turunan, takaran: 2 }] }],
  });
  const [a, b, c, d] = [buat("a", "b"), buat("b", "c"), buat("c", "d"), buat("d", "bahan")];
  const bahan = [{ id: "bahan", nama: "Bahan uji", satuan: "g", harga: 10 }];
  const diukur = { ...d.versi[0], baris: [{ ...d.versi[0].baris[0], ditimbang: true, sebelum: 10, sesudah: 6 }] };
  expect(nilaiResep(d, diukur, [d], bahan).hpp.batch).toBe(20);
  expect(nilaiResep(b, b.versi[0], [b, c, d], bahan).hpp.batch).toBeCloseTo(0.8);
  expect(() => nilaiResep(a, a.versi[0], [a, b, c, d], bahan)).toThrow("maksimal 3");
  const putar = buat("b", "a");
  expect(() => nilaiResep(a, a.versi[0], [a, putar], bahan)).toThrow("berputar");
});

test("Owner menyimpan satu draf, mengaktifkan versi dan membuat acuan", async ({ browser }, info) => {
  const akun = await sesiUji("qa-p8a-owner-" + randomUUID().slice(0, 8), "owner", true);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(akun) });
  try {
    await context.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    const dariMenu = await context.newPage();
    await bukaMenu(dariMenu);
    await dariMenu.close();
    const page = await context.newPage();
    const permintaanCK: string[] = [];
    page.on("request", (r) => {
      const path = new URL(r.url()).pathname;
      if (/\/rest\/v1\/(rpc\/)?ck_/.test(path)) permintaanCK.push(path);
    });
    await page.goto(alamat);
    const daftar = page.getByRole("table", { name: "Acuan Produksi" });
    await expect(daftar.getByRole("row")).toHaveCount(4);
    await expect(daftar.getByText("[Contoh] Bumbu Kencur 250 g", { exact: true })).toHaveCount(0);
    await expect(daftar.getByText("[Contoh] Kerupuk Kemasan", { exact: true })).toHaveCount(0);
    await expect(daftar.getByText(/\+2 bahan/)).toBeVisible();
    if (page.viewportSize()!.width === 360) {
      const aksi = tombol(page, "Acuan Baru");
      expect((await aksi.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      const pertama = daftar.getByRole("row").nth(1).getByRole("cell").first();
      const sebelum = (await pertama.boundingBox())!.x;
      const wadah = daftar.locator("..");
      await wadah.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
      expect(await wadah.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
      expect((await pertama.boundingBox())!.x).toBeCloseTo(sebelum, 0);
      await wadah.evaluate((el) => { el.scrollLeft = 0; });
    }
    await bukti(page, info, "daftar");

    const cari = page.getByRole("searchbox", { name: "Cari produk atau bahan" });
    await cari.fill("Garam");
    await expect(daftar.getByRole("row")).toHaveCount(2);
    await tombol(page, "Lihat " + nama).click();
    await expect(page.getByRole("heading", { name: "HPP standar" })).toBeVisible();
    await expect(page.getByText(nama + " · Versi 1")).toBeVisible();
    await bukti(page, info, "detail");

    await tombol(page, "Ubah resep").click();
    await expect(page.getByRole("checkbox", { name: "Ditimbang proses [Contoh] Kencur" })).toBeChecked();
    await expect(page.getByLabel("Tanggal pengukuran [Contoh] Kencur")).toBeVisible();
    await page.getByLabel("Hasil standar per batch", { exact: true }).fill("26.000");
    await expect(page.getByText(/Hasil standar melebihi hasil real awal/)).toBeVisible();
    await tombol(page, "Simpan Draf").click();
    await expect(page.getByText("Draf versi 2 tersimpan.")).toBeVisible();
    await bukti(page, info, "draf");
    await page.getByRole("link", { name: "Kembali ke Acuan Produksi" }).click();
    await tombol(page, "Ubah " + nama).click();
    await expect(page.getByLabel("Hasil standar per batch", { exact: true })).toHaveValue("26.000");
    await expect(page.getByText(nama + " · Versi 2")).toBeVisible();

    const dialog = page.getByRole("dialog");
    await tombol(page, "Atur bahan dan sub-resep").click();
    await dialog.getByRole("checkbox", { name: /Plastik Vakum/ }).check();
    await bukti(page, info, "atur-bahan");
    await tombol(page, "Terapkan").click();
    await page.getByLabel("Takaran [Contoh] Plastik Vakum 250 g", { exact: true }).fill("1");
    await tombol(page, "Aktifkan").click();
    await tombol(page, "Aktifkan versi").click();
    await expect(dialog.getByRole("alert")).toContainText("Isi alasan perubahan");
    await dialog.getByLabel("Alasan perubahan").fill("Uji versi");
    await tombol(page, "Aktifkan versi").click();
    await expect(dialog.getByRole("alert")).toContainText("[Contoh] Plastik Vakum 250 g");
    await tombol(page, "Batal").click();
    await tombol(page, "Atur bahan dan sub-resep").click();
    await dialog.getByRole("checkbox", { name: /Plastik Vakum/ }).uncheck();
    await tombol(page, "Terapkan").click();

    await tombol(page, "Aktifkan").click();
    await dialog.getByLabel("Alasan perubahan").fill("Uji versi");
    await bukti(page, info, "aktivasi");
    await tombol(page, "Aktifkan versi").click();
    await expect(page.getByText("Versi 2 berhasil diaktifkan.")).toBeVisible();
    const riwayat = page.getByRole("table", { name: "Riwayat versi" });
    await expect(riwayat.getByRole("row").filter({ hasText: "Versi 1" })).toContainText("Diganti");
    await expect(riwayat.getByRole("row").filter({ hasText: "Versi 2" })).toContainText("Uji versi");
    await riwayat.scrollIntoViewIfNeeded();
    await bukti(page, info, "riwayat");
    await riwayat.getByRole("button", { name: "Versi 1", exact: true }).click();
    await expect(tombol(page, "Ubah resep")).toHaveCount(0);
    await page.getByRole("link", { name: "Kembali ke Acuan Produksi" }).click();

    await tombol(page, "Acuan Baru").click();
    await dialog.getByLabel("Nama produk").fill("  bumbu kencur ");
    await dialog.getByRole("combobox", { name: "Satuan hasil" }).click();
    await page.getByRole("option", { name: "g", exact: true }).click();
    await dialog.getByLabel("Hasil standar per batch", { exact: true }).fill("100");
    await bukti(page, info, "acuan-baru");
    await tombol(page, "Buat Draf").click();
    await expect(dialog.getByRole("alert")).toContainText("Nama produk sudah ada.");
    await dialog.getByLabel("Nama produk").fill("[Contoh] Resep baru");
    await tombol(page, "Buat Draf").click();
    await expect(page.getByText("Acuan baru dibuat sebagai Draf versi 1.")).toBeVisible();
    expect(permintaanCK).toEqual([]);
  } finally {
    await context.close();
  }
});

test("Inventory bisa mengubah draf tanpa melihat biaya atau aktivasi", async ({ browser }, info) => {
  const akun = await sesiUji("qa-p8a-inv-" + randomUUID().slice(0, 8), "inventory", true);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(akun) });
  try {
    const page = await context.newPage();
    await page.addInitScript(() => localStorage.setItem("ssn-theme", "dark"));
    await bukaMenu(page);
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expect(tombol(page, "Acuan Baru")).toHaveCount(0);
    await cek(page);
    await tombol(page, "Ubah " + nama).click();
    await expect(page.getByRole("heading", { name: "HPP standar" })).toHaveCount(0);
    await expect(page.getByRole("columnheader", { name: "Harga dasar (Rp)" })).toHaveCount(0);
    await expect(page.getByLabel("Add cost (%)", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("checkbox", { name: /Ditimbang proses/ })).toHaveCount(0);
    await expect(tombol(page, "Aktifkan")).toHaveCount(0);
    await tombol(page, "Simpan Draf").click();
    await expect(page.getByText("Draf versi 2 tersimpan.")).toBeVisible();
    await cek(page);
  } finally {
    await context.close();
  }
});
