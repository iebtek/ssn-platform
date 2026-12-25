import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { tanpaPengecualianSnara } from "./audit-aksesibilitas";
import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, lanjut) => lanjut(await storagePeran("inventory")) });

async function cek(page: Page) {
  await page.evaluate(async () => {
    await Promise.allSettled(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished));
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect((await tanpaPengecualianSnara(page, violations)).map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
}

test("P7k · Inventory mengatur kategori Bahan Baku", async ({ page }, info) => {
  page.setDefaultTimeout(10000);
  const kode = randomUUID().slice(0, 8);
  const namaBahan = "[Contoh] Bahan " + kode;
  const tetap = "P7k " + kode;
  const ganti = tetap + " Baru";
  const lepas = tetap + " Kosong";
  const kategori = page.getByRole("combobox", { name: "Kategori", exact: true });
  const dialog = page.getByRole("dialog", { name: "Atur Kategori", exact: true });
  const tambah = dialog.getByRole("button", { name: "Tambah", exact: true });
  const selesai = dialog.getByRole("button", { name: "Selesai", exact: true });
  const isian = dialog.getByRole("textbox", { name: "Nama kategori baru", exact: true });
  const row = (nama: string) => dialog.getByRole("row").filter({
    has: page.getByRole("cell", { name: nama, exact: true }),
  });

  const folder = "docs/modul/produksi-ck/qa-screenshot/p7k";
  async function tangkap(nama: string) {
    if (process.env.P7K_GAMBAR !== "1" || !info.project.name.startsWith("chromium")) return;
    await mkdir(folder, { recursive: true });
    await page.screenshot({
      path: folder + "/" + nama + "-" + page.viewportSize()!.width + ".png",
      animations: "disabled", scale: "css",
    });
  }

  async function buka(gambar = false) {
    await kategori.click();
    const pilihan = page.getByRole("option");
    const atur = pilihan.last();
    await expect(atur).toHaveText("Atur kategori…");
    await expect(atur).toHaveCSS("font-weight", "500");
    await expect(atur.locator("svg.lucide-pencil").first()).toBeVisible();
    await expect(page.locator('[data-slot="select-separator"] + [role="option"]')).toHaveText("Atur kategori…");
    if (gambar && process.env.P7K_GAMBAR === "1") {
      await atur.scrollIntoViewIfNeeded();
      await tangkap("pilihan-kategori");
    }
    const [daftar] = await Promise.all([
      page.waitForResponse((r) => new URL(r.url()).pathname.endsWith("/rpc/ck_kategori_daftar")),
      atur.click(),
    ]);
    expect(daftar.ok(), daftar.ok() ? undefined : await daftar.text()).toBe(true);
    await expect(dialog.getByRole("table", { name: "Kategori" })).toBeVisible();
  }
  async function buat(nama: string) {
    await isian.fill(nama);
    await tambah.click();
    await expect(row(nama)).toBeVisible();
  }

  await page.goto("/central-kitchen/bahan-baku/");
  await page.getByRole("button", { name: "Buat bahan baku", exact: true }).click();
  await buka(true);
  await buat(tetap);
  await isian.fill(tetap.toUpperCase());
  await tambah.click();
  await expect(dialog.getByRole("alert")).toContainText("Nama kategori sudah dipakai.");
  await selesai.click();
  await expect(dialog).toHaveCount(0);
  await kategori.click();
  await page.getByRole("option", { name: tetap, exact: true }).click();
  await page.getByLabel("Nama bahan", { exact: true }).fill(namaBahan);
  await page.getByLabel("SKU bahan", { exact: true }).fill("P7K-" + kode);
  await page.getByLabel("Nama satuan", { exact: true }).press("g");
  await page.getByRole("switch", { name: "Monitor", exact: true }).click();
  await expect(page.getByLabel("Stok minimum (g)", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Bahan baku tersimpan." })).toBeVisible();
  await expect(page.getByRole("table", { name: "Bahan Baku" })).not.toHaveAttribute("aria-busy", "true");
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill(namaBahan);
  const satuanHarga = page.waitForResponse((r) => r.url().includes("/ck_bahan_satuan?") && r.url().includes("harga_beli"));
  const modal = page.waitForResponse((r) => r.url().includes("/ck_stok_saldo?") && r.url().includes("harga_modal"));
  await page.getByRole("button", { name: "Ubah " + namaBahan, exact: true }).click();

  const [resSatuan, resModal] = await Promise.all([satuanHarga, modal]);
  expect(resSatuan.ok()).toBe(true);
  expect(resModal.ok()).toBe(true);
  const idSatuan = new URL(resSatuan.url()).searchParams.get("bahan_id");
  expect(idSatuan).toMatch(/^eq\.[a-f0-9-]{36}$/);
  expect(new URL(resModal.url()).searchParams.get("item_id")).toBe(idSatuan);
  await expect(kategori).toContainText(tetap);
  await buka();
  const terpakai = row(tetap).getByRole("button", { name: "Hapus " + tetap, exact: true });
  await expect(row(tetap).getByRole("cell").nth(1)).toHaveText("1");
  await expect(terpakai).toBeDisabled();
  await terpakai.focus();
  await expect(dialog.getByRole("alertdialog")).toHaveCount(0);
  await expect(dialog.getByRole("status")).toContainText("Dipakai 1 bahan. Pindahkan dulu ke kategori lain.");
  await cek(page);

  await row(tetap).getByRole("button", { name: "Ubah " + tetap, exact: true }).click();
  await dialog.getByRole("textbox", { name: "Nama kategori " + tetap, exact: true }).fill(ganti);
  await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(row(ganti)).toBeVisible();
  await buat(lepas);
  await cek(page);
  if (process.env.P7K_GAMBAR === "1") {
    await row(ganti).scrollIntoViewIfNeeded();
    await tangkap("atur-kategori");
  }

  await row(lepas).getByRole("button", { name: "Hapus " + lepas, exact: true }).click();
  const konfirmasi = page.getByRole("alertdialog");
  await expect(konfirmasi.getByRole("button", { name: "Batal", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(row(lepas)).toBeVisible();
  await row(lepas).getByRole("button", { name: "Hapus " + lepas, exact: true }).click();
  await konfirmasi.getByRole("button", { name: "Hapus", exact: true }).click();
  await expect(row(lepas)).toHaveCount(0);
  await selesai.click();
  await expect(kategori).toContainText(ganti);
  await kategori.click();
  await expect(page.getByRole("option", { name: lepas, exact: true })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Batal", exact: true }).click();
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill(namaBahan);
  await expect(page.getByRole("row").filter({ hasText: namaBahan })).toContainText(ganti);
});
