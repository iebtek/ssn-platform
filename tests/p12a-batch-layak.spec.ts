import { klikAksiBilah } from "./bilah-aksi";
import { cariDaftarLog, tungguDaftarLog } from "./siap-daftar-log";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { fixtureProduksi, hariProduksi } from "./fixture-produksi-db";
import { storagePeran } from "./local-auth.mjs";
import { pilihTanggal } from "./pilih-tanggal";

const ck = "/central-kitchen/";
const foto = {
  name: "uji.png", mimeType: "image/png",
  buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aEksAAAAASUVORK5CYII=", "base64"),
};
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const isian = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
const ringkasan = (page: Page) => page.locator("[data-ringkasan]");

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
});

async function angka(page: Page, label: string, nilai: string) {
  await expect(ringkasan(page).locator("dt").filter({ hasText: label }).locator("+ dd")).toHaveText(nilai);
}
async function isiAngka(page: Page, label: string, nilai: string) {
  const input = isian(page, label);
  await input.fill("");
  await input.pressSequentially(nilai);
  await expect(input).toHaveValue(new Intl.NumberFormat("id-ID").format(Number(nilai)));
}
async function simpan(page: Page, aksi: string, konfirmasi = "Ya, Simpan") {
  await tombol(page, aksi).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("status").filter({ hasText: "Memeriksa patokan opname…" })).toBeHidden();
  await dialog.getByRole("button", { name: konfirmasi, exact: true }).click();
}
async function pasangFoto(page: Page) {
  await page.locator('input[type="file"][accept="image/*"]').setInputFiles(foto);
  await expect(page.getByRole("img", { name: "Foto QC 1", exact: true })).toBeVisible();
}
async function bukti(page: Page, info: TestInfo, nama: string) {
  const lebar = page.viewportSize()!.width;
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (!process.env.P12A_SCREENSHOTS || !info.project.name.startsWith("chromium")) return;
  if (nama.startsWith("packing")) {
    await page.getByRole("table", { name: "Packing ke-1", exact: true })
      .evaluate((el) => el.scrollIntoView({ block: "center" }));
  }
  await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p12a/" + lebar + "-" + nama + ".png",
    animations: "disabled", scale: "css" });
}

test("P12a · Rencana 10 batch, Log 5 batch, packing menolak 1.000 g dari hasil 950 g", async ({ page }, info) => {
  const uji = await fixtureProduksi(200, "Mie P12a", 100);
  const rencana = await uji.rpc<{ tanggal: string }[]>("ck_rencana", {});
  const hari = new Date(hariProduksi + "T00:00:00Z");
  hari.setUTCDate(hari.getUTCDate() + 30 + info.parallelIndex);
  const iso = () => hari.toISOString().slice(0, 10);
  while (rencana.some((h) => h.tanggal === iso())) hari.setUTCDate(hari.getUTCDate() + info.config.workers);
  const { id } = await uji.rpc<{ id: string }>("ck_simpan_rencana", {
    tanggal: iso(), baris: [{ produk_id: uji.produkId, batch: 10, pic: "Tim uji" }],
  });

  await page.goto(ck + "log-produksi/");
  await cariDaftarLog(page, uji.nama);
  await tombol(page, "Catat hasil masak " + uji.nama).click();
  await pilihTanggal(page, hariProduksi, "Tanggal Masak");
  await isiAngka(page, "Batch", "5");
  await expect(page.getByText("Rencana 10 batch · sisa 5", { exact: true })).toBeVisible();
  await isiAngka(page, "Hasil Real", "950");
  await simpan(page, "Simpan hasil masak");
  await expect(page.getByRole("status").filter({ hasText: "tersimpan sebagai Dimasak" })).toBeVisible();

  await isiAngka(page, "Layak jual " + uji.namaPacking, "8");
  await isiAngka(page, "Tidak layak " + uji.namaPacking, "2");
  await expect(page.getByRole("alert").filter({ hasText: "Melebihi hasil masak" })).toContainText("Hasil masak 950 g, kemasan memakai 1.000 g (kelebihan 50 g).");
  await expect(tombol(page, "Simpan packing")).toBeDisabled();
  await angka(page, "Sisa belum dikemas", "−50 g");
  if (page.viewportSize()?.width === 360) {
    const [layak, tidakLayak] = await Promise.all([
      isian(page, "Layak jual " + uji.namaPacking).boundingBox(),
      isian(page, "Tidak layak " + uji.namaPacking).boundingBox(),
    ]);
    expect(layak!.height).toBeGreaterThanOrEqual(44);
    expect(tidakLayak!.y).toBe(layak!.y);
    expect(tidakLayak!.x).toBeGreaterThanOrEqual(layak!.x + layak!.width);
    await bukti(page, info, "packing-melebihi-hasil");
  }

  await isiAngka(page, "Layak jual " + uji.namaPacking, "7");
  await expect(page.getByRole("alert").filter({ hasText: "Melebihi hasil masak" })).toHaveCount(0);
  await angka(page, "Sisa belum dikemas", "50 g");
  await isian(page, "Catatan").fill("Dua kemasan sobek");
  await pasangFoto(page);
  await bukti(page, info, "packing");
  await simpan(page, "Simpan packing");
  await expect(page.getByRole("status").filter({ hasText: "Packing ke-1 tersimpan." })).toBeVisible();
  expect(await uji.saldo(uji.varian)).toBe(7);
  expect(await uji.saldo(uji.produkId)).toBe(50);
  await simpan(page, "Selesaikan Log", "Selesaikan");
  await expect(page.getByRole("status").filter({ hasText: "Log Produksi selesai." })).toBeVisible();

  await page.goto(ck + "rencana-produksi/");
  await isian(page, "Cari tanggal atau produk").fill(uji.nama);
  const baris = page.getByRole("table", { name: "Rencana Produksi" }).getByRole("row").filter({ hasText: uji.nama });
  await expect(baris).toContainText("5/10 batch");
  await expect(baris).toContainText("Berjalan");
  await bukti(page, info, "rencana");
  await baris.getByRole("button", { name: /^Lihat rencana/ }).click();
  await expect(page.getByRole("table", { name: "Produk yang Dimasak" })).toContainText("5/10 batch");
  await klikAksiBilah(page, "Void");
  const voidRencana = page.getByRole("alertdialog");
  await expect(voidRencana).toContainText("Sisa batch");
  await voidRencana.getByLabel("Alasan Void").fill("Sisa lima batch dibatalkan");
  await voidRencana.getByRole("button", { name: "Void Rencana", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "dibatalkan" })).toBeVisible();
  const [hasil] = await uji.rpc<{ status: string; baris: { batch_void: number }[] }[]>("ck_rencana", { id });
  expect(hasil).toMatchObject({ status: "Selesai", baris: [{ batch_void: 5 }] });

  const beranda = page.waitForResponse((r) => r.url().endsWith("/rpc/ck_beranda") && r.ok());
  await page.goto(ck);
  const data = await (await beranda).json();
  const { batchDimasak, batchRencana, selesai } = data.produksi.hariIni;
  expect(batchDimasak).toBeGreaterThanOrEqual(5);
  expect(selesai).toBeGreaterThanOrEqual(1);
  await expect(page.getByRole("region", { name: "Daftar Produksi hari ini" })
    .getByRole("listitem").filter({ hasText: uji.nama })).toContainText("Selesai");
  const kartu = page.locator("[data-kartu-angka]").filter({ hasText: "Produksi hari ini" });
  await expect(kartu).toContainText("dimasak " + batchDimasak.toLocaleString("id-ID") + " dari rencana " + batchRencana.toLocaleString("id-ID") + " batch");
  await expect(kartu).toContainText(/sedang dimasak \d+ · sedang dipacking \d+/);
  await bukti(page, info, "beranda");
});

test("P12a · Tidak layak pada masak memerlukan catatan dan foto, lalu masuk Stok Terbuang", async ({ page }, info) => {
  const uji = await fixtureProduksi(200, "Mie Masak P12a");
  await page.goto(ck + "log-produksi/");
  await tungguDaftarLog(page);
  await tombol(page, "Di luar rencana").click();
  await page.getByRole("combobox", { name: "Produk", exact: true }).click();
  await page.getByRole("option", { name: uji.namaSub, exact: true }).click();
  await isiAngka(page, "Batch", "5");
  await isiAngka(page, "Hasil Real", "950");
  await isiAngka(page, "Tidak layak saat masak", "100");
  await angka(page, "Selisih hasil real dari standar", "−50 g (5%)");
  await angka(page, "Total tidak terpakai", "150 g (15%)");
  await angka(page, "Masuk stok Sub Produk", "850 g");
  await tombol(page, "Simpan hasil masak").click();
  await expect(page.getByRole("alert").filter({ hasText: "Isi Catatan bila ada hasil masak Tidak layak." })).toBeVisible();
  await isian(page, "Catatan").fill("Satu loyang gosong");
  await tombol(page, "Simpan hasil masak").click();
  await expect(page.getByRole("alert").filter({ hasText: "Tambahkan minimal 1 foto" })).toBeVisible();
  await pasangFoto(page);
  await bukti(page, info, "masak");
  await simpan(page, "Simpan hasil masak");
  await expect(page.getByRole("status").filter({ hasText: "tersimpan sebagai Dimasak" })).toBeVisible();
  expect(await uji.saldo(uji.subId)).toBe(850);
  await page.getByRole("link", { name: /^Stok Terbuang ST-/ }).click();
  await expect(page.getByLabel("Jumlah " + uji.namaSub, { exact: true })).toHaveValue("100");
  await expect(page.getByLabel("Alasan " + uji.namaSub, { exact: true })).toHaveValue("Tidak layak");
  await expect(page.getByRole("link", { name: /^Log LP-/ })).toBeVisible();
  await bukti(page, info, "stok-terbuang");
});
