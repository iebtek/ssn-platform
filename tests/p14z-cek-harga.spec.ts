import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { dataFotoNotaUji } from "./p14b-nota-fixture";
import { sesiUji, storagePeran } from "./local-auth.mjs";
import { ukurBilah } from "./p14z-bilah";
import type { RincianCekNota } from "../apps/web/app/central-kitchen/faktur-pembelian/data-nota";

const daftar = "/central-kitchen/faktur-pembelian/";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const harga = (page: Page, nama: string) => page.getByLabel("Penyesuaian Harga Satuan " + nama, { exact: true }).filter({ visible: true });
const bilah = (page: Page) => page.locator("[data-bilah-aksi]").filter({ visible: true });
test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
test.beforeEach(async ({ page }) => page.addInitScript(() => localStorage.setItem("ssn-theme", "light")));

async function banding(page: Page, info: TestInfo, nomor: number) {
  const url = process.env.P14Z_MOCKUP;
  if (!url || !info.project.name.startsWith("chromium")) return;
  const lebar = page.viewportSize()!.width;
  if (lebar === 360 && nomor !== 4 && nomor !== 5) return;
  const folder = "docs/modul/finance/qa-screenshot/p14z";
  await mkdir(folder, { recursive: true });
  const aplikasi = await page.screenshot({ animations: "disabled", scale: "css" });
  const pembanding = await page.context().newPage();
  try {
    await pembanding.setViewportSize({ width: 2800, height: 1200 });
    await pembanding.goto(url);
    const mockup = await pembanding.locator(".screen").nth(nomor - 1).locator(nomor === 4 ? ".hp" : ".desk").screenshot();
    await pembanding.setContent(`<style>body{margin:0;font:16px system-ui}main{display:flex;align-items:start;gap:12px;width:max-content;background:#eee;padding:8px}img{display:block}h2{font-size:16px;margin:0 0 6px}</style><main>
      <section><h2>Mockup Owner</h2><img src="data:image/png;base64,${mockup.toString("base64")}"></section>
      <section><h2>Aplikasi ${lebar} px</h2><img src="data:image/png;base64,${aplikasi.toString("base64")}"></section></main>`);
    await pembanding.locator("main").screenshot({ path: `${folder}/banding-${nomor}-${lebar}.png` });
  } finally { await pembanding.close(); }
}

async function fixtureDasar() {
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p14z-" + kode, "owner", true);
  const { rpc } = aksesProduksi(sesi.access_token);
  const nama = "Kol Uji " + kode;
  const namaSupplier = "Pemasok Uji " + kode;
  const [supplier, bahan] = await Promise.all([
    rpc<string>("ck_simpan_supplier", { nama: namaSupplier, telepon: "uji" }),
    rpc<string>("ck_simpan_bahan", { nama, sku: "P14Z-" + kode, satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }] }),
  ]);
  return { nama, namaSupplier, supplier, bahan, rpc, token: sesi.access_token };
}

async function fixture() {
  const { nama, namaSupplier, supplier, bahan, rpc } = await fixtureDasar();
  const po = await rpc<{ id: string }>("ck_simpan_po", { tanggal: hariProduksi, supplier_id: supplier,
    baris: [{ bahan_id: bahan, satuan: "kg", qty: 10, harga_satuan: 8000 }] });
  return { nama, namaSupplier, po };
}

async function isiFotoBarang(page: Page) {
  const input = page.getByLabel("Pilih foto barang", { exact: true });
  await input.setInputFiles("tests/fixtures/p14z-foto-barang.jpg");
  await expect(tombol(page, "Perbesar foto barang diterima 1")).toBeEnabled();
}

async function final(page: Page) {
  await tombol(page, "Simpan Final").click();
  const hasil = page.waitForResponse((r) => r.url().endsWith("/rpc/ck_simpan_faktur") && r.ok());
  await tombol(page, "Ya, Simpan").click();
  return await (await hasil).json() as { id: string; nomor: string; status_bayar: string };
}

test("P14z · tanpa nota dari PO langsung siap, lalu harga masih bisa dikoreksi", async ({ page }, info) => {
  const uji = await fixture();
  await page.goto(daftar + "?po=" + uji.po.id);
  await page.getByRole("radio", { name: "Tidak ada nota", exact: true }).click();
  await page.getByLabel("Diterima", { exact: true }).fill("10");
  await tombol(page, "Simpan Final").click();
  await expect(page.getByText("Isi alasan tidak ada nota.").first()).toBeVisible();
  await page.getByLabel("Alasan tidak ada nota", { exact: true }).fill("Pedagang tidak memberi nota");
  await tombol(page, "Simpan Final").click();
  await expect(page.getByText("Tambahkan minimal 1 foto barang diterima sebelum Simpan Final.").first()).toBeVisible();
  await isiFotoBarang(page);
  await banding(page, info, 5);
  const fp = await final(page);
  expect(fp.status_bayar).toBe("siap_bayar");
  await expect(page.getByText("Tanpa nota", { exact: true }).filter({ visible: true })).toHaveCount(1);
  await expect(page.locator("[data-kepala-detail]").getByText("Tanpa nota", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Cek harga", exact: true }).click();
  await expect(harga(page, uji.nama)).toHaveValue("8.000");
  await expect(tombol(page, "Lihat Faktur")).toBeVisible();
  await harga(page, uji.nama).fill("8500");
  await ukurBilah(bilah(page));
  await tombol(page, "Batal").click();
  await expect(page.getByRole("alertdialog", { name: "Buang perubahan?" })).toBeVisible();
  await tombol(page, "Lanjut mengubah").click();
  await expect(harga(page, uji.nama)).toHaveValue("8.500");
  await tombol(page, "Batal").click();
  await tombol(page, "Buang").click();
  await expect(harga(page, uji.nama)).toHaveValue("8.000");
  await expect(tombol(page, "Lihat Faktur")).toBeVisible();
  await harga(page, uji.nama).fill("8500");
  await page.getByLabel("Alasan", { exact: true }).fill("Harga pasar uji");
  await tombol(page, "Simpan perubahan").click();
  await expect(page.getByRole("status").filter({ hasText: "Perubahan harga tersimpan." })).toBeVisible();
  await expect(harga(page, uji.nama)).toHaveValue("8.500");
  await expect(page.getByText("Siap dibayar", { exact: true })).toBeVisible();
});

test.describe("Harga dari PO oleh Inventory", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

  test("P14z · harga PO hanya bisa diubah tanpa nota dan masuk Perlu cek harga", async ({ page }) => {
    const uji = await fixture();
    let dibaca = 0;
    page.on("request", (r) => { if (r.url().endsWith("/functions/v1/nota-baca")) dibaca++; });
    await page.route((url) => url.pathname.endsWith("/ck_faktur") && !url.searchParams.has("id"),
      (route) => route.fulfill({ status: 503 }));
    await page.goto(daftar + "?po=" + uji.po.id);
    const hargaBeli = page.getByLabel("Harga Beli", { exact: true });
    const total = page.getByLabel("Total (Rp)", { exact: true });
    await expect(hargaBeli).toBeDisabled();
    await expect(total).toBeDisabled();
    await page.getByLabel("Diterima", { exact: true }).fill("10");
    await page.getByRole("radio", { name: "Tidak ada nota", exact: true }).click();
    await expect(hargaBeli).toBeEditable();
    await expect(total).toBeEditable();
    await hargaBeli.fill("8500");
    await page.getByRole("radio", { name: "Ada nota", exact: true }).click();
    await expect(hargaBeli).toBeDisabled();
    await expect(hargaBeli).toHaveValue("Rp8.000");
    await expect(total).toBeDisabled();
    await page.getByRole("radio", { name: "Tidak ada nota", exact: true }).click();
    await hargaBeli.fill("8500");
    await page.getByLabel("Alasan tidak ada nota", { exact: true }).fill("Pedagang tidak memberi nota");
    await isiFotoBarang(page);
    const fp = await final(page);
    expect(fp.status_bayar).toBe("perlu_cek");
    const kepala = page.locator("[data-kepala-detail]");
    const pembayaran = kepala.getByRole("region", { name: "Pembayaran faktur" });
    const lencanaBayar = pembayaran.getByText("Perlu cek harga", { exact: true });
    const lencanaTanpaNota = pembayaran.getByText("Tanpa nota", { exact: true });
    await expect(lencanaBayar).toBeVisible();
    await expect(lencanaTanpaNota).toBeVisible();
    await expect(page.getByText("Tanpa nota", { exact: true }).filter({ visible: true })).toHaveCount(1);
    const [kotakBayar, kotakTanpaNota] = await Promise.all([lencanaBayar.boundingBox(), lencanaTanpaNota.boundingBox()]);
    expect(kotakBayar && kotakTanpaNota).toBeTruthy();
    expect(kotakTanpaNota!.x - (kotakBayar!.x + kotakBayar!.width)).toBeGreaterThanOrEqual(6);
    expect(Math.abs(kotakBayar!.y - kotakTanpaNota!.y)).toBeLessThanOrEqual(1);
    await expect(hargaBeli).toHaveValue("Rp8.500");
    expect(dibaca).toBe(0);
  });
});

test("P14z · tanpa PO perlu dicek dan muncul pada filter Tanpa nota", async ({ page }, info) => {
  const uji = await test.step("Siapkan bahan dan Supplier tanpa PO", fixtureDasar);
  let dibaca = 0;
  page.on("request", (r) => { if (r.url().endsWith("/functions/v1/nota-baca")) dibaca++; });
  await test.step("Isi Faktur tanpa PO dan tanpa nota", async () => {
    await page.goto(daftar);
    await tombol(page, "Buat dokumen").click();
    await page.getByRole("radio", { name: "Tidak ada nota", exact: true }).click();
    await page.getByRole("combobox", { name: "Supplier", exact: true }).click();
    await page.getByRole("option", { name: uji.namaSupplier, exact: true }).click();
    await page.getByLabel("Alasan tidak ada nota", { exact: true }).fill("Belanja pasar uji");
    await tombol(page, "Atur Barang").click();
    const dialog = page.getByRole("dialog", { name: "Atur Barang" });
    await dialog.getByLabel("Cari barang").fill(uji.nama);
    await dialog.getByRole("row").filter({ hasText: uji.nama }).getByRole("checkbox").check();
    await dialog.getByRole("button", { name: "Terapkan", exact: true }).click();
    await page.getByLabel("Diterima", { exact: true }).fill("10");
    await page.getByLabel("Harga Beli", { exact: true }).fill("9000");
  });
  const fp = await test.step("Unggah foto dan simpan Final", async () => {
    await isiFotoBarang(page);
    const fp = await final(page);
    expect(fp.status_bayar).toBe("perlu_cek");
    expect(dibaca).toBe(0);
    return fp;
  });
  await test.step("Periksa dan pakai kembali harga Faktur", async () => {
    await page.getByRole("button", { name: "Cek harga", exact: true }).click();
    await expect(page.getByText("Alasan: Belanja pasar uji", { exact: true })).toBeVisible();
    await expect(harga(page, uji.nama)).toHaveValue("9.000");
    await harga(page, uji.nama).fill("8500");
    await page.getByLabel("Alasan", { exact: true }).fill("Harga pasar uji");
    const turun = page.getByText("−Rp5.000", { exact: true }).filter({ visible: true });
    const jumlahSelisih = page.viewportSize()!.width >= 640 ? 2 : 1;
    await expect(turun).toHaveCount(jumlahSelisih);
    for (let i = 0; i < jumlahSelisih; i++) await expect(turun.nth(i)).toHaveClass(/\btext-success-foreground\b/);
    const fotoBarang = tombol(page, "Perbesar foto barang diterima 1").locator("img");
    await expect.poll(() => fotoBarang.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await banding(page, info, 6);
    await tombol(page, "Pakai Harga Faktur").click();
    await expect(page.getByRole("status").filter({ hasText: "Harga Faktur tersimpan" })).toBeVisible();
    await expect(harga(page, uji.nama)).toHaveValue("9.000");
  });
  await test.step("Bandingkan dua Faktur sebelum dan sesudah filter Tanpa nota", async () => {
    const pembanding = await uji.rpc<{ nomor: string; status_bayar: string }>("ck_simpan_faktur", {
      tanggal: hariProduksi, supplier_id: uji.supplier,
      baris: [{ bahan_id: uji.bahan, satuan: "kg", qty: 1, harga_satuan: 9000 }],
      ...await dataFotoNotaUji(uji.token),
    });
    expect(pembanding.status_bayar).toBe("menunggu_baca");
    await page.goto(daftar);
    const tabel = page.getByRole("table", { name: "Faktur Pembelian", exact: true });
    await expect(tabel).not.toHaveAttribute("aria-busy", "true");
    await page.getByRole("textbox", { name: "Cari dokumen", exact: true }).fill(uji.namaSupplier);
    const barisFaktur = (nomor: string) => tabel.getByRole("row").filter({
      has: page.getByRole("cell", { name: nomor, exact: true }),
    });
    const tanpaNota = barisFaktur(fp.nomor);
    const denganNota = barisFaktur(pembanding.nomor);
    await expect(tanpaNota.getByText("Tanpa nota", { exact: true })).toBeVisible();
    await expect(denganNota).toBeVisible();
    await expect(denganNota.getByText("Tanpa nota", { exact: true })).toHaveCount(0);
    const filter = tombol(page, "Tanpa nota");
    // Bilah filter dapat digeser pada HP. Uji aktivasi tombol lewat papan ketik.
    await expect(filter).toBeEnabled();
    await filter.press("Enter");
    await expect(filter).toHaveAttribute("aria-pressed", "true");
    await expect(tanpaNota.getByText("Tanpa nota", { exact: true })).toBeVisible();
    await expect(denganNota).toHaveCount(0);
    await expect(page.getByText(/Tanpa nota · /)).toHaveCount(0);
    await banding(page, info, 7);
  });
});

test("P14z · perbandingan nota di tabel, AI kurang yakin, dan edit Siap dibayar", async ({ page }, info) => {
  const id = "00000000-0000-4000-8000-000000000014";
  const buatBaris = (nama: string, jumlah: number, po: number, nota: number, satuan = "kg") => ({
    id: randomUUID(), nama, jumlah, harga: po, hargaPO: po, satuan, nota: { jumlahNota: jumlah, hargaNota: nota },
  });
  const baca: RincianCekNota = {
    id, nomor: "FP-20261203-001", tanggal: "2026-12-03", supplier: "Pemasok Uji",
    po: "PO-20261202-003", dibuat: "2026-12-03T08:42:00+07:00", selesai: "2026-12-03T08:43:00+07:00",
    peran: "inventory", status: "perlu_cek", alasan: "Harga beda", contoh: false,
    foto: [], upaya: id, total: 284000,
    baris: [buatBaris("Kencur", 5, 40000, 45000), buatBaris("Lengkuas", 3, 18000, 18000), buatBaris("Daun Jeruk", 0.5, 60000, 60000)],
  };
  const fotoUji = process.env.P14Z_FOTO_UJI;
  if (fotoUji) {
    baca.foto = ["foto-uji.png"];
    await page.route("**/storage/v1/object/sign/ck-nota", (route) => route.fulfill({
      json: [{ path: baca.foto[0], signedURL: "/p14z-foto-uji.png", error: null }],
    }));
    await page.route("**/storage/v1/p14z-foto-uji.png", (route) => route.fulfill({ path: fotoUji }));
  }
  await page.route("**/rest/v1/rpc/ck_rincian_cek_nota", (route) => route.fulfill({ json: baca }));
  await page.goto(daftar + "?cek=" + id);
  await expect(harga(page, "Kencur")).toHaveValue("45.000");
  await expect(page.getByText("+Rp25.000", { exact: true }).filter({ visible: true }).first()).toHaveClass(/\btext-destructive\b/);
  await expect(bilah(page)).toContainText("Rp309.000");
  const lebar = page.viewportSize()!.width;
  if (lebar >= 640) {
    const tabel = page.getByRole("table", { name: "Perbandingan harga nota" });
    const total = tabel.getByRole("row").filter({ has: page.getByRole("cell", { name: "Total", exact: true }) });
    await expect(total.getByRole("cell")).toHaveText([
      "Total", "Rp284.000total PO", "309.000", "Rp309.000total bayar", "+Rp25.000sesuai nota",
    ]);
    await expect.poll(() => harga(page, "Kencur").evaluate((input) => {
      const sel = input.closest("td")!;
      return {
        lebar: input.getBoundingClientRect().width,
        jarakKanan: sel.getBoundingClientRect().right - input.getBoundingClientRect().right,
        terlaluLebar: sel.getBoundingClientRect().width > sel.closest("table")!.getBoundingClientRect().width / 4,
      };
    })).toEqual({ lebar: 96, jarakKanan: 6, terlaluLebar: false });
  } else {
    await expect.poll(() => harga(page, "Kencur").evaluate((input) =>
      input.getBoundingClientRect().width - input.closest("label")!.getBoundingClientRect().width)).toBe(0);
  }
  await expect(page.getByText("sesuai nota", { exact: true }).filter({ visible: true })).toHaveClass(/\btext-success-foreground\b/);
  await ukurBilah(bilah(page));
  if (fotoUji) await expect(tombol(page, "Perbesar foto nota 1")).toBeEnabled();
  await banding(page, info, 1);
  await banding(page, info, 4);

  baca.penyebab = "yakin_rendah";
  baca.alasan = "AI kurang yakin, cek manual";
  baca.baris = [buatBaris("Telur uji", 10, 22000, 22000, "pcs")];
  await page.reload();
  await expect(page.getByText("AI kurang yakin, cek manual", { exact: true })).toBeVisible();
  await expect(harga(page, "Telur uji")).toHaveValue("22.000");
  await expect(page.getByText("Cek manual", { exact: true }).filter({ visible: true })).toBeVisible();
  await banding(page, info, 2);

  baca.penyebab = "berhasil";
  baca.status = "siap_bayar";
  baca.alasan = null;
  baca.baris = [buatBaris("Gula Pasir", 10, 16000, 16000)];
  await page.reload();
  await expect(harga(page, "Gula Pasir")).toHaveValue("16.000");
  await expect(tombol(page, "Lihat Faktur")).toBeVisible();
  await harga(page, "Gula Pasir").fill("15500");
  await page.getByLabel("Alasan", { exact: true }).fill("Diskon supplier, nota salah tulis");
  await expect(page.getByText("−Rp5.000", { exact: true }).filter({ visible: true }).first()).toHaveClass(/\btext-success-foreground\b/);
  await expect(page.getByText("beda Rp5.000 dari nota", { exact: true }).filter({ visible: true })).toHaveClass(/\bbg-warning\b/);
  await expect(page.getByText("sesuai nota", { exact: true }).filter({ visible: true })).toHaveCount(0);
  await banding(page, info, 3);
});
