import { expect, test, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { sesiUji, storageUji } from "./local-auth.mjs";

const alamatLama = "/head-office/sumber-dokumen/";
const alamatKelola = "/head-office/dokumen/?kelola=kategori";
const alamatDokumen = "/head-office/dokumen/";
const contohKategori = { id: "kategori-uji", nama: "Panduan Shift", target: "team_outlet", wajib: true,
  langkah: 3, template_spk: false, aktif: true, drive_id: "folder-contoh", sync_pada: null, jumlah_dokumen: 2 };
const contohDokumen = { id: "dokumen-uji", judul: "Tutup toko", kategori: contohKategori.nama,
  kategori_id: contohKategori.id, template_spk: false, langkah: 3, target: "team_outlet",
  wajib: true, ikut_onboarding: true, dikecualikan: false, versi_terbaru_id: "versi-uji",
  sinkron_pada: "2026-12-09T06:00:00+07:00", berubah: false, status: "Tampil" };

async function bukti(page: Page, nama: string) {
  const folder = process.env.P24_BUKTI;
  if (!folder) return;
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()?.width + ".png", animations: "disabled" });
}

test("P24 · Manager menguji link, menyimpan kategori, dan melihat hasil sinkron", async ({ browser }, info) => {
  const sesi = await sesiUji("qa-p24-manager", "manager", true);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(sesi) });
  try {
    const page = await context.newPage();
    let arsip = false;
    let simpan = false;
    const disinkronkan: string[] = [];
    const tanpaLink = { ...contohKategori, id: "tanpa-link", nama: "Template tanpa link", drive_id: null, template_spk: true,
      target: null, langkah: null, wajib: false };
    const galatSinkron = "Bagikan sumber ke akun robot sebagai Pelihat.";
    const galatKategori = { ...contohKategori, id: "izin-uji", nama: "Kategori tanpa izin" };
    await page.route("**/rest/v1/rpc/hrd_sumber_dokumen", (r) => r.fulfill({
      json: [{ ...contohKategori, aktif: !arsip, drive_id: arsip ? null : contohKategori.drive_id },
        { ...galatKategori, hasil_sinkron: disinkronkan.includes(galatKategori.id) ? { galat: galatSinkron } : null }, tanpaLink],
    }));
    await page.route("**/functions/v1/dokumen-sinkron", async (r) => {
      const headers = { "access-control-allow-origin": "*",
        "access-control-allow-headers": "authorization, apikey, x-client-info, content-type" };
      if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers });
      const data = r.request().postDataJSON();
      if (data.aksi === "uji") {
        expect(data.link).toContain("/folders/folder-contoh");
        return r.fulfill({ headers, json: { jumlah: 2, judul: ["Tutup toko", "Buka toko"] } });
      }
      if (data.aksi === "simpan") {
        simpan = true;
        arsip = data.aktif === false;
        return r.fulfill({ headers, json: { id: contohKategori.id } });
      }
      disinkronkan.push(data.kategori_id);
      if (data.kategori_id === galatKategori.id) return r.fulfill({ headers, json: { hasil: [
        { id: galatKategori.id, nama: galatKategori.nama, galat: galatSinkron },
      ] } });
      if (data.kategori_id === tanpaLink.id) return r.fulfill({ headers, json: { hasil: [
        { id: tanpaLink.id, nama: tanpaLink.nama },
      ], jumlah: 0 } });
      expect(data.kategori_id).toBe(contohKategori.id);
      return r.fulfill({ headers, json: { hasil: [{ id: contohKategori.id, nama: contohKategori.nama, jumlah: 2, dilewati: 1 }] } });
    });
    await page.goto(alamatLama);
    await expect(page).toHaveURL(alamatKelola);
    await expect(page.getByRole("heading", { name: "Kelola kategori", exact: true })).toBeVisible();
    await expect(page.getByText(contohKategori.nama, { exact: true })).toBeVisible();
    await expect(page.getByText("Baris per halaman")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()?.width);
    const sidebar = page.locator("[data-sidebar=content]");
    const menuDokumen = sidebar.getByRole("link", { name: "Dokumen", exact: true });
    const pemicuMenu = page.getByRole("button", { name: "Buka atau tutup menu" });
    if (await pemicuMenu.getAttribute("aria-expanded") === "false") await pemicuMenu.click();
    await expect(sidebar).toBeVisible();
    if (!await menuDokumen.isVisible()) await sidebar.getByRole("button", { name: "Komunikasi", exact: true }).click();
    await expect(menuDokumen).toHaveAttribute("href", alamatDokumen);
    await expect(sidebar.getByRole("link", { name: "Sumber dokumen", exact: true })).toHaveCount(0);
    if (page.viewportSize()?.width === 360) await page.keyboard.press("Escape");
    await bukti(page, "sumber-dokumen");
    const supplier = await context.newPage();
    try {
      await supplier.goto("/central-kitchen/supplier/");
      for (const [layar, judul] of [[page, "Kelola kategori"], [supplier, "Supplier"]] as const) {
        const kepala = layar.getByRole("heading", { name: judul, exact: true });
        await expect(kepala).toBeVisible();
        for (const bagian of [layar.getByRole("searchbox"), layar.locator("[data-slot=table-container]").first()]) {
          await expect(bagian).toBeVisible();
          const [judulKotak, bagianKotak] = await Promise.all([kepala.boundingBox(), bagian.boundingBox()]);
          expect(Math.abs(bagianKotak!.x - judulKotak!.x)).toBeLessThanOrEqual(2);
        }
      }
    } finally { await supplier.close(); }

    await page.getByRole("button", { name: "Ubah Panduan Shift" }).click();
    const editor = page.getByRole("dialog", { name: "Ubah kategori “Panduan Shift”" });
    await editor.getByRole("button", { name: "Uji link" }).click();
    await expect(editor.getByRole("status")).toContainText("2 Google Docs ditemukan");
    expect(simpan).toBe(false);
    await bukti(page, "uji-link");
    await editor.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Kategori tersimpan." })).toBeVisible();
    expect(simpan).toBe(true);
    await expect(page.getByRole("button", { name: "Sinkron sekarang" })).toHaveCount(0);
    await page.getByRole("link", { name: "Kembali ke Dokumen" }).click();
    await page.getByRole("button", { name: "Sinkron sekarang" }).click();
    const hasil = page.getByRole("dialog", { name: "Hasil sinkron" });
    await expect(hasil.getByText("2 dokumen tersinkron · 1 dilewati")).toBeVisible();
    for (const teks of ["1 berhasil", "1 gagal", "1 belum diisi", galatKategori.nama]) {
      await expect(hasil.getByText(teks, { exact: true })).toBeVisible();
    }
    await expect(hasil.getByText(galatSinkron)).toHaveCount(0);
    expect(disinkronkan).toEqual([contohKategori.id, galatKategori.id, tanpaLink.id]);
    await expect(hasil.getByRole("button")).toHaveCount(1);
    await expect(hasil.getByRole("button", { name: "Tutup" })).toHaveAttribute("data-tutup-popup", "true");
    await bukti(page, "hasil-sinkron");
    await hasil.getByRole("link", { name: "Lihat status per kategori" }).click();
    await expect(hasil).toHaveCount(0);
    await expect(page).toHaveURL(alamatKelola);
    await expect(page.getByRole("row").filter({ hasText: galatKategori.nama }).getByRole("button", { name: galatSinkron })).toBeVisible();
    await page.getByRole("button", { name: "Ubah Template tanpa link" }).click();
    const template = page.getByRole("dialog", { name: "Ubah kategori “Template tanpa link”" });
    const sumberSPK = template.getByRole("switch", { name: "Sumber Template SPK" });
    await expect(sumberSPK).toBeChecked();
    await expect(sumberSPK).toBeDisabled();
    await expect(template.getByRole("button", { name: "Nonaktifkan" })).toBeDisabled();
    await template.getByRole("button", { name: "Batal" }).click();
    await page.getByRole("button", { name: "Ubah Panduan Shift" }).click();
    await page.getByRole("dialog", { name: "Ubah kategori “Panduan Shift”" }).getByRole("button", { name: "Nonaktifkan" }).click();
    const konfirmasi = page.getByRole("dialog", { name: "Nonaktifkan “Panduan Shift”?" });
    await expect(konfirmasi.getByText(/riwayat konfirmasi/)).toBeVisible();
    await expect(konfirmasi.getByText("2 dokumen", { exact: true })).toBeVisible();
    await konfirmasi.getByRole("button", { name: "Nonaktifkan" }).click();
    await expect(page.getByText("Nonaktif", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Kembali ke Dokumen" }).click();
    await page.getByRole("button", { name: "Sinkron sekarang" }).click();
    await expect(hasil.getByRole("button", { name: "Tutup" })).toBeEnabled();
    expect(disinkronkan).toEqual([contohKategori.id, galatKategori.id, tanpaLink.id, galatKategori.id, tanpaLink.id]);
  } finally { await context.close(); }
});

test("P24 · HRD membuka dokumen melalui ikon mata dan melihat konfirmasi", async ({ browser }, info) => {
  const sesi = await sesiUji("qa-p24-hrd", "hrd", true);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(sesi) });
  try {
    const page = await context.newPage();
    let pengaturan: object | undefined;
    await page.route("**/rest/v1/rpc/hrd_atur_dokumen", (r) => {
      pengaturan = r.request().postDataJSON().data;
      return r.fulfill({ json: null });
    });
    await page.route("**/rest/v1/rpc/hrd_sumber_dokumen", (r) => r.fulfill({ json: [contohKategori] }));
    await page.route("**/rest/v1/rpc/hrd_daftar_dokumen", (r) => r.fulfill({ json: {
      folder_url: "https://drive.google.com/drive/folders/folder-contoh", dokumen: [contohDokumen,
        { ...contohDokumen, id: "template-uji", judul: "Template SPK", kategori: "Template",
          template_spk: true, wajib: false, langkah: null, ikut_onboarding: false, status: "Kolom tidak dikenal" },
        { ...contohDokumen, id: "baru-uji", judul: "Dokumen baru" }],
    } }));
    await page.route("**/rest/v1/rpc/hrd_lihat_dokumen", (r) => r.fulfill({ json: r.request().postDataJSON()?.data?.id === "template-uji" ? {
      isi: [{ jenis: "paragraf", teks: "Nama {{nama}} · {{no_ktp}} · {{Nama}}" }],
      diperbarui: contohDokumen.sinkron_pada, konfirmasi: null,
    } : {
      isi: [{ jenis: "paragraf", teks: "Cocokkan catatan kas sebelum menutup outlet." },
        { jenis: "gambar", berkas: "contoh.png", alt: "Gambar prosedur contoh" }],
      diperbarui: contohDokumen.sinkron_pada, konfirmasi: { jumlah: 5, total: 7 },
    } }));
    await page.route("**/storage/v1/object/sign/hrd-dokumen/contoh.png", async (r) => {
      const headers = { "access-control-allow-origin": "*",
        "access-control-allow-headers": "authorization, apikey, x-client-info, content-type" };
      if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers });
      if (r.request().method() === "POST") return r.fulfill({ headers, json: { signedURL: "/object/sign/hrd-dokumen/contoh.png" } });
      return r.fulfill({ headers, contentType: "image/png",
        body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2CYAAAAASUVORK5CYII=", "base64") });
    });
    await page.goto(alamatDokumen);
    await expect(page.getByRole("table", { name: "Dokumen" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Buka folder Drive" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Kolom", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sinkron sekarang" })).toHaveCount(1);
    const baru = page.getByRole("row").filter({ hasText: "Dokumen baru" });
    await expect(baru.getByText("Tampil", { exact: true })).toBeVisible();
    await bukti(page, "dokumen");
    await page.getByRole("button", { name: "Atur Dokumen baru" }).click();
    const atur = page.getByRole("dialog", { name: "Dokumen baru" });
    await expect(atur.getByText(/Mengikuti bawaan kategori/)).toBeVisible();
    await expect(atur.getByRole("radio", { name: "Crew Outlet", exact: true })).toBeChecked();
    await expect(atur.getByRole("switch", { name: "Wajib dibaca" })).toBeChecked();
    await expect(atur.getByRole("switch", { name: "Ikut onboarding" })).toBeChecked();
    await expect(atur.getByRole("button", { name: "Terbitkan" })).toHaveCount(0);
    await bukti(page, "atur-dokumen");
    await atur.getByRole("radio", { name: "Head Office", exact: true }).click();
    await atur.getByRole("switch", { name: "Wajib dibaca" }).click();
    await atur.getByRole("button", { name: "Simpan" }).click();
    await expect(atur).toHaveCount(0);
    expect(pengaturan).toMatchObject({ id: "baru-uji", target: "head_office", wajib: false, ikut_onboarding: true });
    await page.getByRole("button", { name: "Lihat Tutup toko" }).click();
    const lihat = page.getByRole("dialog", { name: "Tutup toko" });
    await expect(lihat.getByText("5 dari 7 sudah konfirmasi")).toBeVisible();
    await expect(lihat.getByText(/Cocokkan catatan kas/)).toBeVisible();
    const foto = lihat.getByRole("img", { name: "Gambar prosedur contoh" });
    await expect.poll(() => foto.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
    await bukti(page, "pratinjau");
    await lihat.getByRole("button", { name: "Tutup" }).click();
    await page.getByRole("button", { name: "Atur Tutup toko" }).click();
    await expect(page.getByRole("switch", { name: "Wajib dibaca" })).toBeChecked();
    await page.getByRole("dialog", { name: "Tutup toko" }).getByRole("button", { name: "Batal" }).click();
    await page.getByRole("button", { name: "Lihat Template SPK" }).click();
    const template = page.getByRole("dialog", { name: "Template SPK · pratinjau dengan data contoh" });
    await expect(template.locator("ul code")).toHaveCount(10);
    await expect(template.locator("mark").filter({ hasText: "Nomor KTP contoh" })).toBeVisible();
    await expect(template.getByRole("alert")).toContainText("{{Nama}}");
    await expect(template.getByText(/sudah konfirmasi/)).toHaveCount(0);
    await bukti(page, "template");
  } finally { await context.close(); }
});
