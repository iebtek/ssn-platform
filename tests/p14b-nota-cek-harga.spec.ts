import { lainnyaBilah, tombolBilah, ukurPasanganBilah } from "./bilah-aksi";
import { randomUUID } from "node:crypto";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { dataFotoNotaUji, lampirkanNotaUji } from "./p14b-nota-fixture";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";

const daftar = "/central-kitchen/faktur-pembelian/";
const cekHarga = daftar + "?cek=";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function gambar(page: Page, info: TestInfo, nama: string) {
  if (!process.env.P14B_GAMBAR || !info.project.name.startsWith("chromium")) return;
  await page.screenshot({ path: "/tmp/p14b/gambar/" + page.viewportSize()!.width + "-" + nama + ".png",
    animations: "disabled", scale: "css" });
}

async function fixture() {
  const kode = randomUUID().slice(0, 8);
  const purchasing = await sesiUji("qa-p14b-purchasing-" + kode, "purchasing", true);
  const { rpc, permintaan } = aksesProduksi(purchasing.access_token);
  const supplier = await rpc<string>("ck_simpan_supplier", { nama: "Pemasok P14b " + kode, telepon: "uji" });
  const nama = ["Kencur", "Lengkuas", "Daun Jeruk", "Cabai Merah", "Bawang Merah", "Tomat"];
  const bahan = await Promise.all(nama.map((nama, i) => rpc<string>("ck_simpan_bahan", {
    nama, sku: "P14B-" + kode + "-" + i, satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }],
  })));
  async function buatPO(harga: number) {
    return rpc<{ id: string; nomor: string }>("ck_simpan_po", { tanggal: hariProduksi, supplier_id: supplier,
      baris: [5, 3, 0.5].map((qty, i) => ({ bahan_id: bahan[i], satuan: "kg", qty, harga_satuan: [harga, 18000, 60000][i] })),
    });
  }
  return { kode, purchasing, supplier, bahan, buatPO, rpc, permintaan };
}

async function terima(page: Page, po: string, harga: string, info: TestInfo, bukti = false) {
  await page.goto(daftar + "?po=" + po);
  const barang = page.getByRole("table", { name: "Penerimaan Faktur" });
  const kencur = barang.getByRole("row").filter({ hasText: "Kencur" });
  await expect(barang).toBeVisible({ timeout: 20_000 });
  await expect(kencur.getByLabel("Harga Beli", { exact: true })).toBeDisabled();
  await expect(kencur.getByLabel("Harga Beli", { exact: true })).toHaveValue(harga);
  await kencur.getByLabel("Diterima", { exact: true }).fill("5");
  await barang.getByRole("row").filter({ hasText: "Lengkuas" }).getByLabel("Diterima", { exact: true }).fill("3");
  await barang.getByRole("row").filter({ hasText: "Daun Jeruk" }).getByLabel("Diterima", { exact: true }).fill("0,5");
  if (bukti) {
    await tombol(page, "Simpan Final").click();
    await expect(page.getByRole("alert").filter({ hasText: "Tambahkan minimal 1 foto nota supplier" })).toBeVisible();
    await gambar(page, info, "foto-wajib");
  }
  await lampirkanNotaUji(page, bukti ? process.env.P14B_FOTO_UJI : undefined);
  if (bukti) await gambar(page, info, "dari-po");
  const [hasil] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith("/rpc/ck_simpan_faktur") && r.ok()),
    (async () => { await tombol(page, "Simpan Final").click(); await tombol(page, "Ya, Simpan").click(); })(),
  ]);
  return await hasil.json() as { id: string; nomor: string };
}

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });
test.beforeEach(async ({ page }) => page.addInitScript(() => localStorage.setItem("ssn-theme", "light")));

test("P14b · Inventory unggah nota, Purchasing mengoreksi harga dan hanya jumlah diterima masuk stok", async ({ page, browser }, info) => {
  const uji = await fixture();
  const po = await uji.buatPO(40000);
  const hasil = await terima(page, po.id, "Rp40.000", info, true);
  const ringkasan = page.getByRole("tablist", { name: "Ringkasan Faktur" });
  await expect(page.getByRole("region", { name: "Pembayaran faktur" }).getByText("Perlu cek harga", { exact: true })).toBeVisible({ timeout: 15_000 });
  await page.goto(daftar);
  await expect(ringkasan).toHaveCount(0);
  await page.goto(cekHarga + hasil.id);
  await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();

  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(uji.purchasing) });
  try {
    const halaman = await context.newPage();
    await halaman.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    await halaman.goto(daftar);
    const tab = halaman.getByRole("tab", { name: /Cek harga/i });
    await tab.click();
    await tombol(halaman, "Buka atau tutup Perlu cek harga").click();
    const periksa = halaman.getByRole("link", { name: "Cek harga " + hasil.nomor });
    await expect(periksa).toBeVisible();
    await gambar(halaman, info, "kartu");
    await halaman.reload();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    await periksa.click();
    await expect(halaman.getByRole("heading", { name: /Cek harga/ })).toBeVisible();
    await expect(halaman.getByText("Contoh", { exact: true })).toBeVisible();
    const perbandingan = halaman.getByRole("table", { name: "Perbandingan harga nota" })
      .or(halaman.getByRole("list", { name: "Perbandingan harga nota" }));
    await expect(perbandingan.getByText("+12,5%", { exact: true })).toBeVisible();
    const bilah = halaman.getByRole("region", { name: "Ringkasan" });
    await expect(bilah).toHaveAttribute("data-bilah-aksi", "");
    await expect(bilah.getByText("Total nota", { exact: true })).toBeVisible();
    await expect(tombolBilah(halaman).getByRole("button", { name: /^Setujui / })).toBeVisible();
    await expect(lainnyaBilah(halaman)).toHaveCount(0);
    if (halaman.viewportSize()?.width === 360) await ukurPasanganBilah(tombolBilah(halaman));
    const foto = tombol(halaman, "Perbesar foto nota 1");
    await expect(foto).toBeEnabled();
    await expect.poll(() => foto.locator("img").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    expect(await halaman.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(halaman.viewportSize()!.width);
    await gambar(halaman, info, "perbandingan");
    await foto.click();
    await expect(halaman.getByRole("img", { name: "Nota supplier" })).toBeVisible();
    await halaman.keyboard.press("Escape");
    await halaman.getByRole("button", { name: /^(Harga nota|Ubah ke harga nota)$/ }).click();
    const dialog = halaman.getByRole("dialog", { name: "Ubah harga" });
    const harga = dialog.getByLabel("Kencur · Rp/kg", { exact: true });
    await expect(harga).toHaveValue("45.000");
    await gambar(halaman, info, "ubah-harga");
    await harga.fill("46000");
    await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(dialog.getByRole("alert")).toHaveText("Isi alasan jika harga berbeda dari nota.");
    await dialog.getByLabel("Alasan (wajib bila beda dari nota)").fill("Harga dikonfirmasi pemasok");
    await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(halaman.getByRole("status").filter({ hasText: "Harga Faktur tersimpan." })).toContainText("Faktur siap dibayar");
    await expect(halaman.getByText("Siap dibayar", { exact: true })).toBeVisible();
    const saldo = await uji.permintaan("ck_stok_saldo?select=saldo,harga_modal&item_id=eq." + uji.bahan[0]);
    expect(await saldo.json()).toEqual([{ saldo: 5, harga_modal: 46000 }]);
  } finally {
    await context.close();
  }
});

test("P14b · dari PO yang cocok langsung Siap dibayar", async ({ page }, info) => {
  const uji = await fixture();
  const po = await uji.buatPO(45000);
  await terima(page, po.id, "Rp45.000", info);
  await expect(page.getByRole("region", { name: "Pembayaran faktur" }).getByText("Siap dibayar", { exact: true })).toBeVisible({ timeout: 15_000 });
});

test("P14b · tanpa PO mengisi harga dari nota dan memberi jalan untuk isian manual", async ({ page }, info) => {
  const uji = await fixture();
  await page.goto(daftar);
  await tombol(page, "Buat dokumen").click();
  await page.getByRole("combobox", { name: "Supplier", exact: true }).click();
  await page.getByRole("option", { name: "Pemasok P14b " + uji.kode, exact: true }).click();
  await tombol(page, "Atur Barang").click();
  const pilihan = page.getByRole("dialog", { name: "Atur Barang" });
  for (const [i, nama] of ["Cabai Merah", "Bawang Merah", "Tomat"].entries()) {
    const cari = pilihan.getByLabel("Cari barang");
    await cari.fill(nama);
    const baris = pilihan.getByRole("row").filter({ hasText: "P14B-" + uji.kode + "-" + (i + 3) });
    await baris.getByRole("checkbox").check();
  }
  await pilihan.getByRole("button", { name: "Terapkan", exact: true }).click();
  const baca = page.waitForResponse((r) => r.request().method() === "POST" && r.url().endsWith("/functions/v1/nota-baca"));
  await lampirkanNotaUji(page);
  expect((await baca).ok(), "Edge Function membaca nota pada form").toBe(true);
  await expect(page.getByRole("status").filter({ hasText: /3 dari 3 baris diisi otomatis/ })).toBeVisible();
  await expect(page.getByText("dari nota", { exact: true })).toHaveCount(3);
  const tabel = page.getByRole("table", { name: "Penerimaan Faktur" });
  for (const [nama, qty, harga] of [["Cabai Merah", "4", "Rp55.000"], ["Bawang Merah", "3", "Rp38.000"], ["Tomat", "3", "Rp12.000"]]) {
    const baris = tabel.getByRole("row").filter({ hasText: nama });
    await expect(baris.getByLabel("Harga Beli", { exact: true })).toHaveValue(harga);
    await baris.getByLabel("Diterima", { exact: true }).fill(qty);
  }
  await expect(tabel.getByRole("row").filter({ hasText: "Tomat" }).getByLabel("Harga Beli")).toBeEditable();
  if (process.env.P14B_GAMBAR) await page.getByRole("status").filter({ hasText: /baris diisi otomatis/ }).scrollIntoViewIfNeeded();
  await gambar(page, info, "tanpa-po");
  await tombol(page, "Simpan Final").click();
  await tombol(page, "Ya, Simpan").click();
  await expect(page.getByRole("region", { name: "Pembayaran faktur" }).getByText("Siap dibayar", { exact: true })).toBeVisible({ timeout: 15_000 });
});

test("P14b · foto milik sesi lain tidak memenuhi persyaratan Final", async () => {
  const uji = await fixture();
  const inventory = await sesiUji("qa-p14b-inventory-" + uji.kode, "inventory", true);
  const foto = await dataFotoNotaUji(uji.purchasing.access_token);
  const respons = await aksesProduksi(inventory.access_token).permintaan("rpc/ck_simpan_faktur", {
    ...foto, tanggal: hariProduksi, supplier_id: uji.supplier,
    baris: [{ bahan_id: uji.bahan[0], satuan: "kg", qty: 1, harga_satuan: 40000 }],
  });
  expect(respons.ok).toBe(false);
  expect(await respons.json()).toMatchObject({ message: "Foto nota tidak tersedia." });
});

test("P14b · tanpa mode contoh dan tanpa konfigurasi penyedia bisa Baca ulang", async ({ page, browser }, info) => {
  test.skip(process.env.P14B_TANPA_KUNCI !== "1", "Dijalankan terpisah dengan mode Contoh mati.");
  const uji = await fixture();
  const po = await uji.buatPO(40000);
  const hasil = await terima(page, po.id, "Rp40.000", info);
  const pembayaran = page.getByRole("region", { name: "Pembayaran faktur" });
  await expect(pembayaran).toContainText("Nota belum terbaca", { timeout: 15_000 });
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(uji.purchasing) });
  try {
    const cek = await context.newPage();
    await cek.goto(cekHarga + hasil.id);
    await expect(cek.getByText("Contoh", { exact: true })).toHaveCount(0);
    const bacaUlang = cek.waitForResponse((r) => r.request().method() === "POST" && r.url().endsWith("/functions/v1/nota-baca"));
    await tombol(cek, "Baca ulang").click();
    expect((await bacaUlang).ok()).toBe(true);
    await expect(tombol(cek, "Baca ulang")).toBeEnabled();
  } finally {
    await context.close();
  }
});
