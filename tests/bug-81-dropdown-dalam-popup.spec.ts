import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const cepat = { timeout: 5000 };
const daftarTerbuka = "[data-slot=select-content][data-open]";
const saringanTerbuka = "[data-slot=faceted-content][data-open]";

const rpc = (page: Page, nama: string, hasil: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (route) => route.fulfill({ json: hasil }));

async function diDalamLayar(page: Page, daftar: Locator) {
  await expect(daftar).toBeVisible(cepat);
  await expect.poll(async () => {
    const kotak = (await daftar.boundingBox())!;
    const layar = page.viewportSize()!;
    return kotak.x >= 0 && kotak.y >= 0 && kotak.x + kotak.width <= layar.width + 1
      && kotak.y + kotak.height <= layar.height + 1;
  }, cepat).toBe(true);
  await expect.poll(() => daftar.evaluate((el) => {
    const kotak = el.getBoundingClientRect();
    return [kotak.top + 6, kotak.bottom - 6].every((y) =>
      el.contains(document.elementFromPoint(kotak.left + kotak.width / 2, y)));
  }), cepat).toBe(true);
}

async function tangkap(page: Page, kotak: Locator, daftar: string, nama: string) {
  if (!process.env.BUG81_BUKTI || !test.info().project.name.startsWith("chromium")) return;
  const folder = "docs/modul/ui/qa-screenshot/bug-81";
  await mkdir(folder, { recursive: true });
  await kotak.click(cepat);
  await diDalamLayar(page, page.locator(daftar));
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + "-terang.png",
    animations: "disabled" });
  await page.keyboard.press("Escape");
  await expect(page.locator(daftar)).toHaveCount(0);
}

async function klikPilihan(page: Page, kotak: Locator, nama: string) {
  await kotak.click(cepat);
  await diDalamLayar(page, page.locator(daftarTerbuka));
  await page.getByRole("option", { name: nama, exact: true }).click(cepat);
  await expect(page.locator(daftarTerbuka)).toHaveCount(0);
  await expect(kotak).toContainText(nama);
}

async function periksaPilihan(page: Page, popup: Locator, kotak: Locator, pertama: string, terakhir: string) {
  const daftar = page.locator(daftarTerbuka);
  await klikPilihan(page, kotak, terakhir);
  await expect(popup).toBeVisible();
  await expect(kotak).toBeFocused();
  await klikPilihan(page, kotak, pertama);

  await kotak.press("Enter");
  await expect(daftar).toBeVisible(cepat);
  await expect(page.getByRole("option", { name: pertama, exact: true })).toBeFocused(cepat);
  await page.keyboard.press("End");
  await expect(page.getByRole("option", { name: terakhir, exact: true })).toBeFocused(cepat);
  await page.keyboard.press("Enter");
  await expect(daftar).toHaveCount(0);
  await expect(kotak).toContainText(terakhir);
  await expect(popup).toBeVisible();
  await expect(kotak).toBeFocused();

  await kotak.click(cepat);
  await expect(daftar).toBeVisible(cepat);
  await page.mouse.click(4, 4);
  await expect(daftar).toHaveCount(0);
  await expect(popup).toBeVisible();

  const tinggi = page.viewportSize()!.height;
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 420 });
  await klikPilihan(page, kotak, pertama);
  await page.setViewportSize({ width: page.viewportSize()!.width, height: tinggi });

  await kotak.press("Enter");
  await expect(daftar).toBeVisible(cepat);
  await page.keyboard.press("Escape");
  await expect(daftar).toHaveCount(0);
  await expect(popup).toBeVisible();
  await expect(kotak).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();
}

for (const laptop of [false, true]) {
  test.describe(laptop ? "BUG-81 · WebKit laptop" : "BUG-81 · dropdown dalam popup", () => {
    test.beforeEach(async ({ page, browserName }, info) => {
      test.skip(laptop && (browserName !== "webkit" || info.project.use.viewport!.width !== 360),
        "Chromium sudah punya proyek laptop sendiri.");
      await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
      if (laptop) await page.setViewportSize({ width: 1280, height: 900 });
    });

    test.describe("Owner", () => {
      test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

      test("Lapor kerusakan: Outlet dan Lokasi kerusakan", async ({ page }) => {
        await rpc(page, "hrd_daftar_maintenance", {
          sekarang: "2026-12-16T10:00:00+07:00", outlet: null, aturan: null, bulan: [], laporan: [],
          outlet_pelapor: [{ id: "01", nama: "Outlet Uji A" }, { id: "02", nama: "Outlet Uji B" }],
        });
        await page.goto("/outlet/lapor-kerusakan/");
        const tombol = page.getByRole("main").locator("header")
          .getByRole("button", { name: "Lapor kerusakan", exact: true });
        const popup = page.getByRole("dialog", { name: "Lapor kerusakan", exact: true });
        const lokasi = popup.locator("#lokasi-rusak");
        await tombol.click();
        await klikPilihan(page, popup.locator("#outlet-pelapor"), "Outlet Uji B");
        await klikPilihan(page, lokasi, "Kendaraan");
        await klikPilihan(page, lokasi, "Outlet");
        const terakhir = await (async () => {
          await lokasi.click(cepat);
          const nama = (await page.getByRole("option").last().innerText()).trim();
          await page.keyboard.press("Escape");
          return nama;
        })();
        await tangkap(page, lokasi, daftarTerbuka, "lapor-kerusakan");
        await periksaPilihan(page, popup, lokasi, "Outlet", terakhir);
      });

      test("Checkpoint: Status akhir pada Koreksi pengambilan", async ({ page }) => {
        const tanggal = "2026-12-14";
        const nomor = "PO-UJI-BUG81";
        await rpc(page, "hrd_checkpoint_hari", {
          sekarang: tanggal + "T07:00:00Z", tanggal, boleh_catat: true,
          rute: { outlet: [], tiba: [], pengecualian: "Tidak jalan" }, catatan: [], lokasi: [],
        });
        await rpc(page, "hrd_daftar_ambil", {
          hari_ini: tanggal, koreksi: true, lapor: true,
          daftar: [{ id: "00000000-0000-4000-8000-000000000081", nomor, tanggal, supplier: "Pemasok Uji", barang: [],
            tujuan: "ck", antar_ke: "Central Kitchen", status: "Terambil", status_sistem: "Terambil",
            boleh_lapor: false, boleh_koreksi: true, hasil: "Sudah diambil" }],
        });
        await page.goto("/head-office/checkpoint/");
        await page.getByRole("tab", { name: "Pantau", exact: true }).click();
        await page.getByRole("button", { name: "Koreksi " + nomor, exact: true }).click();
        const popup = page.getByRole("dialog", { name: "Koreksi · " + nomor });
        const status = popup.locator("[data-slot=select-trigger]");
        await tangkap(page, status, daftarTerbuka, "koreksi-pengambilan");
        await periksaPilihan(page, popup, status, "Tidak terambil", "Dibatalkan");
      });

      test("Penjaga · Atur Barang (popup Base UI) tetap bisa memilih saringan", async ({ page }) => {
        await page.goto("/central-kitchen/penjualan-ke-outlet/");
        await page.getByRole("main").locator("header").getByRole("button", { name: "Buat dokumen", exact: true }).click();
        await page.getByRole("button", { name: "Atur Barang", exact: true }).click();
        const popup = page.getByRole("dialog", { name: "Atur Barang" });
        const saringan = popup.getByRole("button", { name: "Filter Jenis" });
        await saringan.click(cepat);
        const daftar = page.locator(saringanTerbuka);
        await diDalamLayar(page, daftar);
        const pilihan = daftar.getByRole("option").first();
        await pilihan.click(cepat);
        await expect(pilihan.locator("[data-slot=faceted-item-indicator], [data-selected=true]").first()).toBeAttached();
        await page.keyboard.press("Escape");
        await expect(daftar).toHaveCount(0);
        await expect(popup).toBeVisible();
        await expect(saringan).toBeFocused();
        await expect(saringan).toContainText("1");
        const cari = popup.locator("input:not([type=checkbox]):visible").first();
        await saringan.click(cepat);
        await expect(daftar).toBeVisible(cepat);
        await cari.click(cepat);
        await expect(daftar).toHaveCount(0);
        await expect(popup).toBeVisible();
        await expect(cari).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(popup).toBeHidden();
      });
    });

    test.describe("Manager", () => {
      test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

      test("Dokumen: Langkah onboarding pada kategori", async ({ page }) => {
        await rpc(page, "hrd_sumber_dokumen", [{ id: "kategori-uji", nama: "Panduan Uji", target: "team_outlet",
          wajib: true, langkah: 2, template_spk: false, aktif: true, drive_id: "folder-contoh",
          sync_pada: null, hasil_sinkron: null }]);
        await rpc(page, "hrd_daftar_dokumen", { dokumen: [] });
        await rpc(page, "hrd_ringkasan_onboarding", { bacaan_kosong: [], berjalan: [] });
        await page.goto("/head-office/dokumen/?kelola=kategori");
        await page.getByRole("table", { name: "Kategori dokumen" }).getByRole("button", { name: /^Ubah/ }).click();
        const popup = page.getByRole("dialog", { name: "Ubah kategori “Panduan Uji”" });
        const langkah = popup.getByRole("combobox", { name: "Langkah onboarding" });
        await tangkap(page, langkah, daftarTerbuka, "kategori-dokumen");
        await periksaPilihan(page, popup, langkah, "Langkah 2 · Peraturan", "Langkah 3 · SOP");
      });
    });

    test.describe("HRD", () => {
      test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")) });

      test("Pakai pola contoh: tombol Kolom bisa dipilih", async ({ page }) => {
        const hariIni = "2026-12-21";
        const orang = { id: "UJI-1", nama: "Crew Contoh", jabatan: "Staff", outlet_asal: "01",
          jenis_kelamin: null, tampil: true };
        const outlet = [{ id: "00", nama: "Central Kitchen" }, { id: "01", nama: "Outlet Uji A" }];
        await rpc(page, "hrd_jadwal_pengelola", { hari_ini: hariIni, paling_cepat: hariIni, boleh_ubah: true,
          outlet_id: "01", outlet, versi: null, versi_berikutnya: null, versi_berikutnya_id: null, revisi: null,
          anggota: [{ ...orang, pola: "1111100" }], calon: [orang], jam: null });
        await rpc(page, "hrd_baca_pengaturan_jadwal", { hari_ini: hariIni, boleh_ubah: true, outlet, bulan_omzet: [],
          kebutuhan: { revisi: 1, aturan: { tangga: [{ omzet: 0, orang: 3 }], pengali_merah: 1,
            libur_berurutan: false, cek_kasir: false } } });
        await rpc(page, "hrd_baca_jam_kerja_jadwal", { hari_ini: hariIni, outlet: [], boleh_ubah: true });
        await rpc(page, "hrd_baca_bulan_jadwal", { bulan: "2026-12-01", omzet: [], abaikan: [], tanggal_merah: [] });
        await rpc(page, "hrd_jadwal_lintas", []);
        await page.goto("/head-office/jadwal/");
        await page.getByRole("button", { name: "Pakai pola contoh", exact: true }).click();
        const popup = page.getByRole("dialog", { name: "Pakai pola contoh" });
        const tabel = popup.getByRole("table", { name: "Pratinjau pola contoh" });
        const jumlahKolom = await tabel.getByRole("columnheader").count();
        const kolom = popup.getByRole("button", { name: "Kolom", exact: true });
        await tangkap(page, kolom, saringanTerbuka, "pola-contoh");
        await kolom.click(cepat);
        const daftar = page.locator(saringanTerbuka);
        await diDalamLayar(page, daftar);
        await daftar.getByRole("option").last().click(cepat);
        await page.keyboard.press("Escape");
        await expect(daftar).toHaveCount(0);
        await expect(popup).toBeVisible();
        await expect(kolom).toBeFocused();
        await expect(tabel.getByRole("columnheader")).toHaveCount(jumlahKolom - 1);
        await popup.evaluate((wadah) => {
          const isian = document.createElement("input");
          isian.setAttribute("aria-label", "Isian uji fokus");
          isian.style.cssText = "position:absolute;top:4px;left:4px;width:120px;z-index:1";
          wadah.appendChild(isian);
        });
        const isian = popup.getByRole("textbox", { name: "Isian uji fokus" });
        await kolom.click(cepat);
        await expect(daftar).toBeVisible(cepat);
        await isian.click(cepat);
        await expect(daftar).toHaveCount(0);
        await page.waitForTimeout(400);
        await expect(isian).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(popup).toBeHidden();
      });
    });
  });
}
