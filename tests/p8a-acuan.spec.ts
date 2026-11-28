import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { test, expect, type Page, type TestInfo } from "@playwright/test";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { bahanContoh, packingContoh, produkContoh } from "../apps/web/app/central-kitchen/acuan-produksi/contoh";
import { hitungModal, hitungModalKemasan, modalPacking, nilaiResep, type Produk } from "../apps/web/app/central-kitchen/acuan-produksi/resep";

const minyak = "[Contoh] Minyak Bawang";
const botol = "[Contoh] Botol 150 ml";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function bukaMenu(page: Page, menu: "Acuan Produksi" | "Acuan Packing") {
  const sidebar = tombol(page, "Buka atau tutup menu");
  await expect(sidebar).toBeVisible();
  if (await sidebar.getAttribute("aria-expanded") !== "true") await sidebar.click();
  const navigasi = page.getByRole("navigation", { name: "Menu Central Kitchen" });
  const grup = navigasi.getByRole("button", { name: "Produksi", exact: true });
  if (await grup.getAttribute("aria-expanded") !== "true") await grup.click();
  await navigasi.getByRole("link", { name: menu, exact: true }).click();
  await expect(page.getByRole("heading", { name: menu, exact: true })).toBeVisible();
  if (page.viewportSize()!.width > 768 && await sidebar.getAttribute("aria-expanded") === "true") await sidebar.click();
}

async function cek(page: Page) {
  await page.evaluate(async () => {
    await new Promise<void>((selesai) => requestAnimationFrame(() => requestAnimationFrame(() => selesai())));
    await Promise.all(document.getAnimations().filter((a) => a instanceof CSSTransition)
      .map((a) => a.finished.catch(() => undefined)));
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map((n) => [n.target, n.failureSummary])])).toEqual([]);
}
async function aturTema(page: Page, gelap: boolean) {
  await page.locator("html").evaluate((el, gelap) => el.classList.toggle("dark", gelap), gelap);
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

async function cekDuaKolom(page: Page, ringkasan: string, informasi: string, modal: string) {
  const asal = page.viewportSize()!;
  const posisiRingkasan = page.getByRole("heading", { name: ringkasan, exact: true });
  const posisiInformasi = page.getByRole("heading", { name: informasi, exact: true });
  const angkaBilah = page.locator("footer[aria-label='Aksi acuan']").getByText(modal, { exact: true });
  const cekSempit = async () => {
    await expect(angkaBilah).toBeVisible();
    expect((await posisiRingkasan.boundingBox())!.y).toBeLessThan((await posisiInformasi.boundingBox())!.y);
  };
  if (asal.width === 1280) {
    expect((await posisiRingkasan.boundingBox())!.x).toBeGreaterThan((await posisiInformasi.boundingBox())!.x);
    await expect(angkaBilah).toBeHidden();
    const sidebar = tombol(page, "Buka atau tutup menu");
    await sidebar.click();
    await expect(sidebar).toHaveAttribute("aria-expanded", "true");
    await cekSempit();
    await sidebar.click();
    await expect(angkaBilah).toBeHidden();
  } else {
    await cekSempit();
  }
  await page.setViewportSize({ width: 820, height: asal.height });
  try {
    await cekSempit();
    await cek(page);
    await aturTema(page, true);
    await cek(page);
  } finally {
    await aturTema(page, false);
    await page.setViewportSize(asal);
  }
}

test("Modal Minyak Bawang dan batas sumber produk", () => {
  const [minyakBawang] = produkContoh;
  const hasil = nilaiResep(minyakBawang, minyakBawang.versi[1], produkContoh, bahanContoh).modal;
  expect(hasil).toEqual({ bahan: 180000, tambahan: 18000, batch: 198000, perSatuan: 44 });
  expect(hitungModal([96000, 72000, 12000], 10, 4500).perSatuan * 100).toBe(4400);
  expect(packingContoh.slice(0, 3).map((p) => modalPacking(p, bahanContoh))).toEqual([3000, 3500, 1000]);
  expect(minyakBawang.versi[1].kemasan.map(({ id, isi }) =>
    hitungModalKemasan(isi, hasil.perSatuan, modalPacking(packingContoh.find((p) => p.id === id)!, bahanContoh))))
    .toEqual([9600, 14500, 12000]);

  const buat = (id: string, sumber: string): Produk => ({
    ...minyakBawang, id, nama: id, versi: [{ ...minyakBawang.versi[0], baris: [{ id: sumber, takaran: 2 }] }],
  });
  const [a, b, c, d] = [buat("a", "b"), buat("b", "c"), buat("c", "d"), buat("d", "kulit-ayam")];
  expect(nilaiResep(b, b.versi[0], [b, c, d], bahanContoh).modal.batch).toBeGreaterThan(0);
  expect(() => nilaiResep(a, a.versi[0], [a, b, c, d], bahanContoh)).toThrow("maksimal 3");
  expect(() => nilaiResep(a, a.versi[0], [a, buat("b", "a")], bahanContoh)).toThrow("berputar");
});

test("Owner menyimpan Packing, mengaktifkan resep, dan mencetak tanpa modal", async ({ browser }, info) => {
  const akun = await sesiUji("qa-p8a-owner-" + randomUUID().slice(0, 8), "owner", true);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(akun) });
  try {
    await context.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    const page = await context.newPage();
    await page.goto("/central-kitchen/");
    await bukaMenu(page, "Acuan Packing");
    await bukti(page, info, "packing-daftar");
    await tombol(page, "Ubah " + botol).click();
    await cekDuaKolom(page, "Modal packing", "Informasi", "Rp3.000");
    await bukti(page, info, "packing-form");
    await tombol(page, "Batal").click();
    await tombol(page, "Tambah Acuan Packing").click();
    await page.getByLabel("Nama packing").fill("[Contoh] Botol uji");
    await page.getByRole("combobox", { name: "Satuan kemasan" }).click();
    await page.getByRole("option", { name: "botol", exact: true }).click();
    await tombol(page, "Atur Bahan").click();
    await page.getByRole("dialog").getByRole("checkbox", { name: /Segel Botol/ }).check();
    await tombol(page, "Terapkan").click();
    await tombol(page, "Simpan").click();
    await expect(page.getByText("Acuan Packing berhasil disimpan.")).toBeVisible();

    await bukaMenu(page, "Acuan Produksi");
    const daftar = page.getByRole("table", { name: "Acuan Produksi" });
    await expect(daftar.getByRole("row")).toHaveCount(5);
    await expect(daftar.getByText("Sub Produk")).toBeVisible();
    await bukti(page, info, "daftar");
    await tombol(page, "Lihat " + minyak).click();
    await expect(page.getByText("Rp4.200", { exact: true }).first()).toBeVisible();
    await bukti(page, info, "detail");
    await tombol(page, "Ubah").click();
    await cekDuaKolom(page, "Modal resep", "Informasi produk", "Rp4.400");
    await expect(page.getByRole("checkbox", { name: "Menyusut [Contoh] Kulit Ayam" })).toBeChecked();
    await expect(page.getByRole("table", { name: "Kemasan jual" }).getByText("Rp9.600")).toBeVisible();
    await expect(page.locator("footer[aria-label='Aksi acuan']").getByRole("button")).toHaveText(["Hapus", "Cetak kartu resep", "Simpan Draf", "Aktifkan"]);
    await bukti(page, info, "draf");

    await tombol(page, "Atur Kemasan").click();
    await expect(page.getByRole("dialog").getByRole("checkbox", { name: /Botol uji/ })).toBeVisible();
    await bukti(page, info, "atur-kemasan");
    await tombol(page, "Batal").click();

    await tombol(page, "Atur Bahan").click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("checkbox", { name: /Bahan tanpa harga/ }).check();
    await bukti(page, info, "atur-bahan");
    await tombol(page, "Terapkan").click();
    await page.getByLabel("Takaran [Contoh] Bahan tanpa harga").fill("1");
    await tombol(page, "Aktifkan").click();
    await tombol(page, "Aktifkan versi").click();
    await expect(dialog.getByRole("alert")).toContainText("Isi alasan perubahan");
    await dialog.getByLabel("Alasan perubahan").fill("Uji versi");
    await tombol(page, "Aktifkan versi").click();
    await expect(dialog.getByRole("alert")).toContainText("[Contoh] Bahan tanpa harga");
    await tombol(page, "Batal").click();
    await page.getByRole("button", { name: "Hapus [Contoh] Bahan tanpa harga" }).click();

    await tombol(page, "Simpan Draf").click();
    await expect(page.getByText("Draf versi 3 tersimpan.")).toBeVisible();
    await page.getByRole("link", { name: "Kembali", exact: true }).click();
    await tombol(page, "Ubah " + minyak).click();
    await expect(page.getByText(/versi 3 \(aktif: versi 2\)/)).toBeVisible();
    await tombol(page, "Aktifkan").click();
    await dialog.getByLabel("Alasan perubahan").fill("Uji versi");
    await bukti(page, info, "aktivasi");
    await tombol(page, "Aktifkan versi").click();
    await expect(page.getByText("Versi 3 berhasil diaktifkan.")).toBeVisible();
    const riwayat = page.getByRole("table", { name: "Riwayat versi" });
    await expect(riwayat.getByRole("row").filter({ hasText: "Versi 2" })).toContainText("Diganti");
    await riwayat.scrollIntoViewIfNeeded();
    await bukti(page, info, "riwayat");

    await tombol(page, "Cetak kartu resep").click();
    const kartu = page.getByRole("article").filter({ has: page.getByRole("heading", { name: /Kartu Resep/ }) });
    await expect(kartu).toBeVisible();
    await expect(kartu.getByRole("heading", { name: /Kartu Resep/ })).toBeInViewport();
    await expect(kartu.getByText("9.000 g")).toBeVisible();
    await expect(kartu.getByText("timbang sebelum dan sesudah")).toHaveCount(2);
    await expect(kartu.getByRole("table", { name: "Bahan packing" })).toContainText("Segel Botol");
    await expect(kartu).not.toContainText("Rp");
    await bukti(page, info, "cetak");
    await page.emulateMedia({ media: "print" });
    const cetakan = page.locator(".kartu-resep-cetak");
    await expect(cetakan).toBeVisible();
    await expect(cetakan).not.toContainText("Rp");
    await expect(page.getByRole("navigation", { name: "Jejak halaman" })).toHaveCount(0);
    await page.emulateMedia({ media: "screen" });

    await page.getByRole("link", { name: "Kembali", exact: true }).click();
    await page.getByRole("link", { name: "Kembali", exact: true }).click();
    await tombol(page, "Acuan Baru").click();
    await dialog.getByLabel("Nama produk").fill(" minyak bawang ");
    await tombol(page, "Buat Draf").click();
    await expect(dialog.getByRole("alert")).toContainText("Nama produk sudah ada.");
    await dialog.getByLabel("Nama produk").fill("[Contoh] Resep baru");
    await dialog.getByRole("combobox", { name: "Satuan hasil" }).click();
    await page.getByRole("option", { name: "g", exact: true }).click();
    await dialog.getByLabel("Hasil standar per batch").fill("100");
    await bukti(page, info, "acuan-baru");
    await tombol(page, "Buat Draf").click();
    await expect(page.getByText("Acuan baru dibuat sebagai Draf versi 1.")).toBeVisible();
  } finally {
    await context.close();
  }
});

test("Inventory melihat modal dan bisa menyimpan draf dengan hak terbatas", async ({ browser }, info) => {
  const akun = await sesiUji("qa-p8a-inv-" + randomUUID().slice(0, 8), "inventory", true);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(akun) });
  try {
    await context.addInitScript(() => localStorage.setItem("ssn-theme", "dark"));
    const page = await context.newPage();
    await page.goto("/central-kitchen/");
    await bukaMenu(page, "Acuan Packing");
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expect(tombol(page, "Tambah Acuan Packing")).toHaveCount(0);
    await expect(tombol(page, "Ubah " + botol)).toHaveCount(0);
    await tombol(page, "Lihat " + botol).click();
    await expect(page.getByText("Rp3.000", { exact: true })).toBeVisible();
    await expect(tombol(page, "Simpan")).toHaveCount(0);
    await cek(page);

    await bukaMenu(page, "Acuan Produksi");
    await expect(tombol(page, "Acuan Baru")).toHaveCount(0);
    await tombol(page, "Ubah " + minyak).click();
    await expect(page.getByText("Rp4.400", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("table", { name: "Bahan masak" }).getByText("Rp96.000")).toBeVisible();
    await expect(tombol(page, "Aktifkan")).toHaveCount(0);
    await tombol(page, "Simpan Draf").click();
    await expect(page.getByText("Draf versi 3 tersimpan.")).toBeVisible();
    await cek(page);
  } finally {
    await context.close();
  }
});
