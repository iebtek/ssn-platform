import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { ukurBilah } from "./p14z-bilah";

const dokumen = "/head-office/dokumen/";
const kelola = dokumen + "?kelola=kategori";
const waktu = "2026-12-09T12:38:00+07:00";
const judul = "Panduan Shift Contoh";
const kategori = { id: "kategori-uji", nama: "Panduan Shift", target: "team_outlet", wajib: true,
  langkah: 3, template_spk: false, aktif: true, drive_id: "folder-contoh", sync_pada: waktu, hasil_sinkron: { jumlah: 1 } };
const terbit = { id: "dok-uji", judul, kategori: kategori.nama, kategori_id: kategori.id, versi_terbaru_id: "versi-uji",
  template_spk: false, langkah: 3, target: "team_outlet", wajib: true, ikut_onboarding: true,
  dikecualikan: false, sinkron_pada: waktu, berubah: true, status: "Tampil" };
const rpc = (page: Page, nama: string, json: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (r) => r.fulfill({ json }));

async function bukti(page: Page, nama: string) {
  if (!process.env.P30_BUKTI || page.context().browser()?.browserType().name() !== "chromium") return;
  const folder = process.env.P30_BUKTI;
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: `${folder}/${nama}-${page.viewportSize()?.width}.png`, animations: "disabled" });
}

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

test("P30 · satu menu Dokumen, kategori, dan hanya satu tempat sinkron", async ({ page }) => {
  await rpc(page, "hrd_sumber_dokumen", [kategori]);
  await rpc(page, "hrd_daftar_dokumen", { dokumen: [terbit] });
  await rpc(page, "hrd_ringkasan_onboarding", { bacaan_kosong: [], berjalan: [] });
  let jumlahSinkron = 0;
  await page.route("**/functions/v1/dokumen-sinkron", (r) => {
    const headers = { "access-control-allow-origin": "*",
      "access-control-allow-headers": "authorization, apikey, x-client-info, content-type" };
    if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers });
    expect(r.request().postDataJSON()).toEqual({ kategori_id: kategori.id });
    jumlahSinkron++;
    return r.fulfill({ headers, json: { hasil: [{ id: kategori.id, nama: kategori.nama, jumlah: 1 }] } });
  });
  await page.goto(dokumen);
  const daftarDokumen = page.getByRole("table", { name: "Dokumen" });
  await expect(daftarDokumen.getByRole("row").filter({ hasText: judul })).toBeVisible();
  await expect(daftarDokumen.getByRole("columnheader", { name: "Diperbarui" })).toBeVisible();
  const hp = page.viewportSize()?.width === 360;
  await expect(daftarDokumen.getByRole("columnheader")).toHaveText(
    ["Judul", "Status", "Kategori", "Berlaku untuk", "Wajib", "Onboarding", "Diperbarui", "Aksi"]);
  const kelolaKategori = page.getByRole("link", { name: "Kelola kategori" });
  await expect(kelolaKategori).toHaveAttribute("data-variant", "outline");
  await expect(kelolaKategori.locator("svg.lucide-settings-2")).toHaveCount(1);
  await expect(kelolaKategori).toHaveCSS("border-top-width", "1px");
  const sinkron = page.getByRole("button", { name: "Sinkron sekarang" });
  await expect(sinkron).toHaveAttribute("data-variant", "default");
  const merahTema = await sinkron.evaluate((tombol) => {
    const contoh = document.createElement("span");
    contoh.style.backgroundColor = "var(--primary)";
    tombol.append(contoh);
    const warna = getComputedStyle(contoh).backgroundColor;
    contoh.remove();
    return warna;
  });
  await expect(sinkron).toHaveCSS("background-color", merahTema);
  await expect(sinkron).toHaveCount(1);
  await expect(sinkron.locator("svg.lucide-refresh-cw")).toHaveCount(1);
  await expect(sinkron).toBeEnabled();
  await bukti(page, "dokumen");

  const sidebar = page.locator("[data-sidebar=content]");
  const pemicuMenu = page.getByRole("button", { name: "Buka atau tutup menu" });
  if (await pemicuMenu.getAttribute("aria-expanded") === "false") await pemicuMenu.click();
  await expect(sidebar).toBeVisible();
  const grup = sidebar.getByRole("button", { name: "Komunikasi", exact: true });
  const menuDokumen = sidebar.getByRole("link", { name: "Dokumen", exact: true });
  if (!await menuDokumen.isVisible()) await grup.click();
  await expect(menuDokumen).toBeVisible();
  await expect(sidebar.getByRole("link", { name: "Broadcast", exact: true })).toBeVisible();
  await expect(sidebar.getByRole("link", { name: "Sumber dokumen", exact: true, includeHidden: true })).toHaveCount(0);
  if (page.viewportSize()?.width === 360) await page.keyboard.press("Escape");
  await kelolaKategori.click();
  await expect(page).toHaveURL(kelola);
  const tabel = page.getByRole("table", { name: "Kategori dokumen" });
  await expect(tabel.getByRole("columnheader")).toHaveText(
    ["Kategori", "Status sinkron", "Sumber Drive", "Berlaku untuk", "Wajib", "Onboarding", "Sinkron terakhir", "Aksi"]);
  if (hp) {
    const wadah = tabel.locator("..");
    expect(await wadah.evaluate((el) => el.scrollWidth)).toBeGreaterThan(await wadah.evaluate((el) => el.clientWidth));
  }
  const ubah = tabel.getByRole("button", { name: "Ubah Panduan Shift" });
  await expect(ubah).toBeVisible();
  await expect(tabel.getByText("Tersinkron", { exact: false })).toBeVisible();
  await expect(ubah).toHaveCSS("width", "32px");
  await expect(tabel.getByRole("button", { name: "Nonaktifkan Panduan Shift" })).toHaveCount(0);
  await expect(sinkron).toHaveCount(0);
  await expect(page.getByText("Baris per halaman")).toHaveCount(0);
  await bukti(page, "kategori");
  await page.getByRole("button", { name: "Tambah kategori" }).click();
  await expect(page.getByRole("dialog", { name: "Tambah kategori" }).getByLabel("Nama kategori")).toBeEditable();
  await page.getByRole("dialog").getByRole("button", { name: "Batal" }).click();
  await page.getByRole("link", { name: "Kembali ke Dokumen" }).click();
  await expect(page).toHaveURL(dokumen);
  await sinkron.click();
  const hasil = page.getByRole("dialog", { name: "Hasil sinkron" });
  await expect(hasil.getByText("1 dokumen tersinkron · 0 dilewati", { exact: true })).toBeVisible();
  await expect(hasil.getByText("1 berhasil", { exact: true })).toBeVisible();
  await expect(hasil.getByText("0 gagal", { exact: true })).toHaveCount(0);
  await expect(hasil.getByText("0 belum diisi", { exact: true })).toHaveCount(0);
  expect(jumlahSinkron).toBe(1);
  await hasil.getByRole("button", { name: "Tutup" }).click();
  await page.goto("/head-office/sumber-dokumen/");
  await expect(page).toHaveURL(kelola);
  await expect(tabel).toBeVisible();
  await expect(sinkron).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()?.width);
});

test("P30 · Panduan menunggu akhir bacaan dan menampilkan konfirmasi sekali", async ({ page, viewport }) => {
  const awal = { jenis: "judul", tingkat: 1, teks: "Menyiapkan outlet" };
  const kalimatBiasa = "Contoh penerapan dipilih sesuai kebutuhan outlet.";
  const panduan = { ...terbit, versi_id: "versi-uji", diperbarui: waktu, catatan_perubahan: "Langkah penutupan diperjelas.",
    perlu_konfirmasi: true, isi: [awal, { jenis: "daftar", butir: ["Periksa peralatan.", "Siapkan meja layanan."] },
      { jenis: "paragraf", teks: "Contoh: Letakkan catatan serah terima di meja layanan." },
      { jenis: "paragraf", teks: kalimatBiasa },
      ...Array.from({ length: 8 }, (_, i) => ({ jenis: "paragraf", teks: "Langkah contoh " + (i + 1) + " untuk persiapan dan penutupan shift." })),
      { ...awal, teks: "Akhir panduan" }] };
  let dikonfirmasi: string | null = null;
  let jumlahKonfirmasi = 0;
  const tahanSegarkan = Promise.withResolvers<void>();
  await page.route("**/rest/v1/rpc/hrd_panduan", async (r) => {
    if (dikonfirmasi) await tahanSegarkan.promise;
    await r.fulfill({ json: [{ ...panduan, dikonfirmasi }] });
  });
  await page.route("**/rest/v1/rpc/hrd_konfirmasi_panduan", (r) => {
    expect(r.request().postDataJSON()).toEqual({ data: { id: panduan.id, versi_id: panduan.versi_id } });
    dikonfirmasi = waktu;
    jumlahKonfirmasi++;
    return r.fulfill({ json: null });
  });
  await page.goto("/outlet/panduan/");
  await page.getByRole("link", { name: judul, exact: true }).click();
  const bacaan = page.getByRole("region", { name: "Isi bacaan" });
  const konfirmasi = page.getByRole("button", { name: "Saya paham" });
  await expect(page.getByRole("heading", { name: judul })).toBeVisible();
  await expect(page.getByText("Terbit", { exact: true })).toBeVisible();
  const banner = page.getByText("Yang berubah", { exact: true }).locator("..");
  await expect(banner).toBeVisible();
  await expect(bacaan.getByRole("heading", { name: awal.teks })).toHaveCSS("font-size", "20px");
  const teksIsi = bacaan.getByText("Periksa peralatan.");
  await expect(teksIsi).toHaveCSS("font-size", "16px");
  await expect(teksIsi).toHaveCSS("line-height", "28px");
  const contoh = bacaan.getByText("Contoh", { exact: true });
  await expect(contoh).toHaveCount(1);
  await expect(contoh.locator("..")).toContainText("Letakkan catatan serah terima di meja layanan.");
  const paragraf = bacaan.getByText(kalimatBiasa, { exact: true });
  await expect(paragraf).toBeVisible();
  await expect(paragraf).toHaveCSS("font-size", "16px");
  const kartu = bacaan.locator("..");
  const kolom = kartu.locator("..");
  const areaBaca = kolom.locator("..");
  await expect.poll(async () => {
    const [peringatan, isi, wadah, halaman] = await Promise.all(
      [banner, kartu, kolom, areaBaca].map((el) => el.boundingBox()),
    );
    if (!peringatan || !isi || !wadah || !halaman) return false;
    const lebar = viewport?.width === 1280 ? 720 : halaman.width;
    return wadah.width === lebar && isi.width === lebar && peringatan.width === lebar &&
      isi.x === wadah.x && peringatan.x === wadah.x &&
      Math.abs(2 * wadah.x + wadah.width - 2 * halaman.x - halaman.width) <= 1;
  }).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()?.width);
  await expect(konfirmasi).toBeDisabled();
  await expect(page.getByText("Gulir sampai akhir untuk konfirmasi")).toBeVisible();
  await bukti(page, "baca-awal");
  await bacaan.evaluate((el) => { el.scrollTop = el.scrollHeight; });
  await expect(konfirmasi).toBeEnabled();
  await expect(page.getByText("Anda sudah sampai akhir dokumen")).toBeVisible();
  await bukti(page, "baca-akhir");
  await konfirmasi.click();
  const tercatat = page.getByRole("status").filter({ hasText: "Konfirmasi tercatat" });
  try {
    await expect(tercatat).toHaveCount(1);
    await expect(tercatat.locator("time")).toHaveCount(0);
    await expect(konfirmasi).toHaveCount(0);
  } finally {
    tahanSegarkan.resolve();
  }
  await expect(tercatat.locator("time")).toHaveAttribute("datetime", waktu);
  expect(jumlahKonfirmasi).toBe(1);
  await bukti(page, "baca-tercatat");
  await page.getByRole("link", { name: "Kembali ke Panduan" }).click();
  await expect(page).toHaveURL("/outlet/panduan/");
});

test("P30 · panduan pendek langsung siap dikonfirmasi", async ({ page }) => {
  await rpc(page, "hrd_panduan", [{ ...terbit, versi_id: "versi-uji", diperbarui: waktu,
    perlu_konfirmasi: true, dikonfirmasi: null,
    isi: [{ jenis: "paragraf", teks: "Periksa meja layanan sebelum membuka outlet." }] }]);
  await page.goto("/outlet/panduan/?id=" + terbit.id);
  const bacaan = page.getByRole("region", { name: "Isi bacaan" });
  await expect(bacaan).toBeVisible();
  expect(await bacaan.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
  await expect(page.getByRole("button", { name: "Saya paham" })).toBeEnabled();
  await expect(page.getByText("Anda sudah sampai akhir dokumen", { exact: true })).toBeVisible();
  await ukurBilah(page.locator("[data-bilah-aksi]"));
  await bukti(page, "baca-pendek");
});

test("P30 · alamat lama memakai hak akses Dokumen", async ({ browser }, info) => {
  for (const peran of ["owner", "hrd", "inventory"]) {
    const context = await browser.newContext({ ...info.project.use, storageState: await storagePeran(peran) });
    try {
      const page = await context.newPage();
      await rpc(page, "hrd_sumber_dokumen", [kategori]);
      await page.goto("/head-office/sumber-dokumen/");
      if (peran === "inventory") {
        await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
        await expect(page.getByRole("table", { name: "Kategori dokumen" })).toHaveCount(0);
      } else {
        await expect(page).toHaveURL(kelola);
        await expect(page.getByRole("table", { name: "Kategori dokumen" })).toBeVisible();
      }
    } finally { await context.close(); }
  }
});
