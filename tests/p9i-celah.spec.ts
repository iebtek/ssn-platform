import { tungguDaftarLog } from "./siap-daftar-log";
import { fixtureProduksi } from "./fixture-produksi-db";
import { penjualanContohUntukTes } from "./p11e-contoh-fixture";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const ck = "/central-kitchen/";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

async function bukti(page: Page, nama: string) {
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (process.env.P9I_GAMBAR && test.info().project.name.startsWith("chromium")) {
    await page.screenshot({
      path: "docs/modul/produksi-ck/qa-screenshot/p9i/" + nama + "-" + lebar + ".png",
      animations: "disabled",
    });
  }
}

test("Pembeli dari database dipakai di Nota dan WhatsApp, lalu dinonaktifkan", async ({ page }) => {
  await penjualanContohUntukTes(page);
  const pembeli = "[Contoh] Pembeli P9i " + randomUUID().slice(0, 6);
  const telepon = "fiktif";
  const tujuan = ck + "penjualan-ke-outlet/";
  await page.goto(ck + "data-pembeli/");
  await tombol(page, "Tambah pembeli").click();
  await page.getByLabel("Nama pembeli").fill(pembeli);
  await page.getByLabel("Telepon", { exact: true }).fill(telepon);
  await page.getByLabel("Kota *", { exact: true }).fill("Kota Contoh");
  await page.getByLabel("Alamat *", { exact: true }).fill("Alamat Contoh");
  await page.getByLabel("Keterangan *", { exact: true }).fill("Uji master Pembeli");
  await tombol(page, "Simpan").click();
  await expect(page.getByRole("status").filter({ hasText: "Pembeli tersimpan" })).toBeVisible();

  await page.goto(tujuan);
  await tombol(page, "Buat dokumen").click();
  const pilihan = page.getByRole("combobox", { name: /Pembeli/ });
  await pilihan.click();
  await page.getByRole("option", { name: pembeli, exact: true }).click();
  await tombol(page, "Atur Barang").click();
  await page.getByRole("checkbox", { name: /Minyak Bawang Botol 150 ml$/ }).check();
  await tombol(page, "Terapkan (1)").click();
  await page.getByLabel("Jumlah [Contoh] Minyak Bawang Botol 150 ml").fill("1");
  await tombol(page, "Simpan Final").click();
  await tombol(page, "Ya, Simpan").click();
  await tombol(page, "Kirim ke WA").click();
  const wa = page.getByRole("dialog", { name: "Kirim Nota ke WhatsApp" });
  await expect(wa.getByRole("textbox", { name: /Penerima/ })).toHaveValue(telepon);
  await expect(wa.getByRole("status")).toContainText("A4");
  await bukti(page, "nota-wa");
  await tombol(page, "Batal").click();
  await page.getByRole("link", { name: "Kembali ke Penjualan" }).click();
  await tombol(page, "Filter Pembeli").click();
  await page.getByRole("option", { name: pembeli, exact: true }).click();
  await page.keyboard.press("Escape");
  const daftar = page.getByRole("table", { name: "Penjualan" });
  await expect(daftar.getByRole("row").filter({ hasText: pembeli })).toBeVisible();
  await expect(daftar.getByRole("row").filter({ hasText: "Outlet Contoh 1" })).toHaveCount(0);

  await page.goto(ck + "data-pembeli/");
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill(pembeli);
  await tombol(page, "Ubah " + pembeli).click();
  await page.getByRole("switch", { name: "Status" }).click();
  await tombol(page, "Simpan").click();
  await expect(page.getByRole("status").filter({ hasText: "Pembeli tersimpan" })).toBeVisible();
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill(pembeli);
  await expect(page.getByRole("row").filter({ hasText: pembeli })).toContainText("Nonaktif");

  await page.goto(tujuan);
  await expect(daftar.getByRole("row").filter({ hasText: pembeli })).toBeVisible();
  await tombol(page, "Buat dokumen").click();
  const kosong = page.getByText("Belum ada pembeli aktif. Tambahkan di menu Pembeli.");
  await expect(pilihan.and(page.locator(":enabled")).or(kosong)).toBeVisible();
  if (await pilihan.isEnabled()) {
    await pilihan.click();
    await expect(page.getByRole("option", { name: pembeli, exact: true })).toHaveCount(0);
  } else {
    await expect(kosong).toBeVisible();
  }
});

test("koreksi masak Produk, hasil sampingan, minus packing, dan rujukan QC dua arah", async ({ page }) => {
  const uji = await fixtureProduksi();
  await page.goto(ck + "log-produksi/");
  await tungguDaftarLog(page);
  await tombol(page, "Di luar rencana").click();
  await page.getByRole("combobox", { name: "Produk", exact: true }).click();
  await page.getByRole("option", { name: uji.nama, exact: true }).click();
  const sebelum = page.getByRole("textbox", { name: "Berat sebelum diproses " + uji.namaBahan, exact: true });
  await expect(sebelum).toHaveValue("80");
  await sebelum.fill("70");
  await page.getByRole("textbox", { name: "Hasil Real", exact: true }).fill("700");
  await page.getByRole("textbox", { name: "Hasil sampingan", exact: true }).fill("120");
  const simpanMasak = async () => {
    await tombol(page, "Simpan hasil masak").click();
    await tombol(page, "Ya, Simpan").click();
  };
  await simpanMasak();
  await expect(page.getByText("120 g · Rp0", { exact: true })).toBeVisible();
  await tombol(page, "Ubah hasil masak").click();
  await expect(sebelum).toHaveValue("70");
  await sebelum.fill("60");
  await expect(page.getByRole("textbox", { name: "Hasil sampingan", exact: true })).toHaveValue("120");
  await bukti(page, "koreksi-masak");
  await simpanMasak();
  await expect(page.getByRole("status").filter({ hasText: "Koreksi hasil masak tersimpan" })).toBeVisible();

  await page.getByRole("textbox", { name: "Layak jual " + uji.namaPacking, exact: true }).fill("58");
  await page.getByRole("textbox", { name: "Tidak layak " + uji.namaPacking, exact: true }).fill("2");
  await page.getByRole("textbox", { name: "Catatan", exact: true }).fill("Segel contoh bocor");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNgYGAAAAAEAAH2FzhVAAAAAElFTkSuQmCC", "base64");
  await page.locator('input[type="file"][aria-label="Foto QC"]').setInputFiles({ name: "qc.png", mimeType: "image/png", buffer: png });
  await expect(page.getByRole("img", { name: "Foto QC 1" })).toBeVisible();
  await tombol(page, "Simpan packing").click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog.getByRole("status").filter({ hasText: uji.namaPacking })).toContainText(uji.namaPacking + " akan minus");
  await expect(dialog.getByRole("status").filter({ hasText: uji.namaPacking })).toContainText("Packing tetap bisa disimpan.");
  await bukti(page, "minus-packing");
  const [simpanPacking] = await Promise.all([
    page.waitForResponse((r) => new URL(r.url()).pathname.endsWith("/rpc/ck_simpan_packing")),
    tombol(page, "Ya, Simpan").click(),
  ]);
  expect(simpanPacking.ok(), "Simpan packing QC berhasil").toBe(true);
  await expect(dialog).toBeHidden();

  const tautan = page.getByRole("link", { name: /^Stok Terbuang ST-/ });
  await tautan.click();
  await expect(page.getByRole("heading", { name: "Stok Terbuang", exact: false })).toBeVisible();
  const baris = page.getByRole("row").filter({ hasText: uji.namaPacking });
  await expect(baris.getByRole("textbox", { name: /^Jumlah / })).toHaveValue("2");
  await expect(baris.getByRole("textbox", { name: /^Alasan / })).toHaveValue("Tidak layak");
  await bukti(page, "detail-qc");
  await page.getByRole("link", { name: /^Log LP-/ }).click();
  await expect(tautan).toBeVisible();
});
