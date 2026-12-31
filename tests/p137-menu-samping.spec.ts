import { mkdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const folderQA = "docs/modul/ui/qa-screenshot/p137";
const ruang = {
  crew: ["/outlet/", "Crew", "Aktivitas karyawan"],
  outlet: ["/outlet/inventori-stok/", "Outlet", "Operasional outlet"],
  ck: ["/central-kitchen/", "Central Kitchen", "Operasional dapur"],
  ho: ["/head-office/", "Head Office", "Operasional kantor"],
} as const;

type Peran = "owner" | "manager" | "hrd" | "finance" | "purchasing" | "inventory" | "logistik" | "crew";
type Isi = (string | [string, string[]])[];

const ck: Isi = ["Beranda Central Kitchen", "Bahan Baku", "Supplier", "Pembeli", "Inventori Stok", "Stok Opname",
  "Stok Terbuang", "Purchase Order", "Faktur Pembelian", "Acuan Produksi", "Acuan Packing", "Rencana Produksi",
  "Log Produksi", "Harga Produk", "Penjualan"];
const hrd = (tunjangan: boolean): Isi => ["Beranda HRD", "Data Karyawan", "Freelance", "Verifikasi pengajuan", "Jadwal",
  ["Absensi", ["Rekap absen", "Periksa foto"]],
  ["Gaji", ["Periode gaji", ...(tunjangan ? ["Tunjangan/Penyesuaian"] : []), "Komponen Gaji"]]];
const komunikasi = ["Broadcast", "Dokumen"];
const logistik = ["Checkpoint Logistik", "Pengantaran barang", "Laporan CheckPoint", "Atur rute"];
const ho = (isi: Isi): Isi => ["Dashboard Head Office", ...isi];
const crewDataDiri: Isi = ["Beranda Crew", "Payslip saya", "Data diri"];
const crewPengelola: Isi = ["Beranda Crew", "Panduan", "Payslip saya", "Data diri"];

const menu: Record<Peran, Partial<Record<keyof typeof ruang, Isi>>> = {
  owner: {
    outlet: ["Daftar Outlet", "Bahan Baku", "Supplier", "Inventori Stok", "Stok Opname", "Kirim Mutasi", "Terima Mutasi", "Stok Terbuang", "Master Resep", "Produk Ekstra", "Produk Utama", "Produk Paket", "Purchase Order", "Faktur Pembelian"],
    crew: ["Beranda Crew", "Panduan", "Riwayat absen", "Jadwal", "Pengajuan saya", "Lapor kerusakan",
      "Payslip saya", "Data diri"],
    ck,
    ho: ho([...hrd(true), ...komunikasi, "Maintenance", "Tugas maintenance", ...logistik,
      "Pembayaran Supplier", "Pembayaran karyawan", "Pengaturan Wallet"]),
  },
  manager: {
    crew: crewPengelola,
    outlet: ["Daftar Outlet", "Bahan Baku", "Supplier", "Inventori Stok", "Stok Opname", "Kirim Mutasi", "Terima Mutasi", "Stok Terbuang", "Master Resep", "Produk Ekstra", "Produk Utama", "Produk Paket", "Purchase Order", "Faktur Pembelian"],
    ck,
    ho: ho([...hrd(false), ...komunikasi, "Maintenance", ...logistik, "Pembayaran Supplier", "Pembayaran karyawan"]),
  },
  hrd: { crew: crewPengelola, ho: ho([...hrd(true), ...komunikasi]) },
  finance: {
    crew: crewDataDiri,
    outlet: ["Bahan Baku", "Supplier", "Inventori Stok", "Stok Opname", "Kirim Mutasi", "Terima Mutasi", "Stok Terbuang", "Purchase Order", "Faktur Pembelian"],
    ck,
    ho: ho([["Gaji", ["Periode gaji"]], "Pembayaran Supplier", "Pembayaran karyawan"]),
  },
  purchasing: { crew: crewDataDiri, outlet: ["Bahan Baku", "Supplier", "Inventori Stok", "Stok Opname", "Kirim Mutasi", "Terima Mutasi", "Stok Terbuang", "Master Resep", "Produk Ekstra", "Produk Utama", "Produk Paket", "Purchase Order", "Faktur Pembelian"], ck, ho: ho(["Pengantaran barang", "Pembayaran Supplier"]) },
  inventory: { crew: crewDataDiri, ck, ho: ho([]) },
  logistik: { crew: crewDataDiri, ho: ho(["Tugas maintenance", "Checkpoint Logistik", "Pengantaran barang"]) },
  crew: {
    outlet: ["Inventori Stok", "Stok Opname", "Terima Mutasi", "Stok Terbuang", "Faktur Pembelian"],
    crew: ["Beranda Crew", "Panduan", "Riwayat absen", "Jadwal", "Pengajuan saya", "Lapor kerusakan",
      "Payslip saya", "Data diri"],
  },
};

async function siapkan(page: Page, peran: Peran, tema: "light" | "dark" = "light") {
  const jawaban: Record<string, unknown> = {
    hrd_team_outlet: peran === "crew",
    hrd_boleh_ajukan_kompensasi: peran === "crew",
    hrd_pengumuman: [],
    ...(peran === "crew" && {
      peran_saya: "crew",
      hrd_data_diri: { id: "p137-crew", nama_lengkap: "Karyawan Uji", outlet_id: "03", outlet: "Lokasi Uji" },
    }),
  };
  for (const [nama, json] of Object.entries(jawaban))
    await page.route("**/rpc/" + nama, (rute) => rute.fulfill({ json }));
  await page.addInitScript((pilihan) => {
    localStorage.setItem("ssn-theme", pilihan);
    if (!localStorage.getItem("ssn-sidebar-aplikasi")) localStorage.setItem("ssn-sidebar-aplikasi", "terbuka");
  }, tema);
}

const pemicuMenu = (page: Page) => page.locator('header [data-sidebar="trigger"]');
const isiMenu = (page: Page) => page.locator('[data-sidebar="content"]');
const petunjuk = (page: Page) => page.locator("[data-petunjuk-lagi]");
const hp = (page: Page) => page.viewportSize()!.width < 768;

async function bukaMenu(page: Page, namaRuang: string) {
  const nav = page.getByRole("navigation", { name: "Menu " + namaRuang, exact: true });
  await expect(pemicuMenu(page)).toHaveAttribute("aria-expanded", /^(true|false)$/);
  if (await pemicuMenu(page).getAttribute("aria-expanded") !== "true") await pemicuMenu(page).click();
  if (hp(page)) {
    await page.locator('[data-slot="sheet-content"][data-sidebar="sidebar"]').evaluate(async (laci) => {
      await Promise.all(laci.getAnimations().map((animasi) => animasi.finished));
    });
  }
  await expect(nav).toBeVisible();
  return nav;
}

async function ciutkan(page: Page) {
  if (await pemicuMenu(page).getAttribute("aria-expanded") === "true") await pemicuMenu(page).click();
  await expect(pemicuMenu(page)).toHaveAttribute("aria-expanded", "false");
  if (!hp(page)) {
    await page.locator('[data-sidebar="sidebar"]').evaluate(async (panel) => {
      await Promise.all(panel.getAnimations().map((animasi) => animasi.finished));
    });
  }
}

async function aktifTerlihat(page: Page) {
  await expect.poll(() => isiMenu(page).evaluate((kotak) => {
    const aktif = kotak.querySelector('[aria-current="page"], [data-ikon-subgrup][aria-current="true"]');
    if (!aktif) return "tidak ada menu aktif";
    const batas = kotak.getBoundingClientRect();
    const baris = aktif.getBoundingClientRect();
    const tertutup = kotak.parentElement!.querySelector("[data-petunjuk-lagi]")?.getBoundingClientRect().height ?? 0;
    return baris.top >= batas.top - 1 && baris.bottom <= batas.bottom - tertutup + 1
      ? "terlihat" : "terpotong " + Math.round(baris.bottom - batas.bottom + tertutup);
  })).toBe("terlihat");
}

async function periksaPetunjuk(page: Page) {
  const daftar = isiMenu(page);
  const meluap = await daftar.evaluate((kotak) => kotak.scrollHeight - kotak.clientHeight > 1);
  // Gulir otomatis ke menu aktif dapat terjadi saat pemeriksaan dimulai.
  await expect.poll(() => daftar.evaluate((kotak) => {
    if (kotak.scrollTop > 1) {
      kotak.scrollTop = 0;
      return null;
    }
    return kotak.parentElement!.querySelectorAll("[data-petunjuk-lagi]").length;
  })).toBe(meluap ? 1 : 0);
  await isiMenu(page).evaluate((kotak) => { kotak.scrollTop = kotak.scrollHeight; });
  await expect(petunjuk(page)).toHaveCount(0);
  return meluap;
}

async function jarak(page: Page, ciut: boolean) {
  await isiMenu(page).evaluate((kotak) => { kotak.scrollTop = 0; });
  const kotak = async (cari: ReturnType<Page["locator"]>) => (await cari.boundingBox())!;
  const logo = await kotak(page.getByRole("link", { name: /^Logo / }));
  const pemilih = await kotak(page.locator(".workspace-trigger"));
  const pertama = await kotak(ciut
    ? isiMenu(page).locator("a").first()
    : isiMenu(page).locator('[data-sidebar="group-label"]').first());
  expect(Math.round(pemilih.y - logo.y - logo.height)).toBe(ciut ? 20 : 8);
  // Owner mengembalikan jarak terbuka sebelum P165. Tengah label 36px berarti tepi atasnya 27px dari pemilih, sementara ciut tetap 20px.
  expect(Math.round(pertama.y - pemilih.y - pemilih.height)).toBe(ciut ? 20 : 27);
}

async function foto(page: Page, nama: string) {
  if (process.env.P137_GAMBAR !== "1" || !test.info().project.name.startsWith("chromium")) return;
  await mkdir(folderQA, { recursive: true });
  await page.screenshot({
    path: folderQA + "/" + nama + "-" + page.viewportSize()!.width + ".png", animations: "disabled", scale: "css",
    mask: [page.getByRole("button", { name: /Menu akun/ })], maskColor: "#888888",
  });
}

async function axeMenu(page: Page) {
  const { violations } = await new AxeBuilder({ page }).include('[data-sidebar="sidebar"]').analyze();
  expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
}

for (const peran of Object.keys(menu) as Peran[]) {
  test.describe("P137 · " + peran, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran === "crew" ? "owner" : peran)) });

    test("daftar menu sama persis, terbuka dan ciut", async ({ page }) => {
      await siapkan(page, peran);
      const menuPeran = Object.entries(menu[peran]) as [keyof typeof ruang, Isi][];
      for (const [kunci, isi] of menuPeran) {
        const [alamat, nama, deskripsi] = ruang[kunci];
        await page.goto(alamat);
        const nav = await bukaMenu(page, nama);
        const subjudul = page.locator(".workspace-trigger").getByText(deskripsi, { exact: true });
        await expect(subjudul).toBeVisible();
        expect(await subjudul.evaluate((el) => el.scrollWidth <= el.parentElement!.clientWidth)).toBe(true);
        const sub = isi.filter((butir): butir is [string, string[]] => Array.isArray(butir));
        await expect(nav.locator("button")).toHaveText(sub.map(([judul]) => judul));
        for (const [judul] of sub) await nav.getByRole("button", { name: judul, exact: true }).click();
        await expect(nav.locator("a, button")).toHaveText(
          isi.flatMap((butir) => (Array.isArray(butir) ? [butir[0], ...butir[1]] : [butir])));
        if (hp(page)) {
          await page.keyboard.press("Escape");
          await expect(nav).toBeHidden();
          continue;
        }
        await ciutkan(page);
        await expect(nav.locator("a, button")).toHaveText(
          isi.map((butir) => (Array.isArray(butir) ? butir[0] : butir)));
        await expect(nav.locator("a svg, button svg")).toHaveCount(isi.length);
        for (const [judul, anak] of sub) {
          const ikon = nav.getByRole("button", { name: judul, exact: true });
          await ikon.click();
          const popup = page.getByRole("dialog", { name: "Menu " + judul });
          await expect(popup.getByRole("link")).toHaveText(anak);
          await page.keyboard.press("Escape");
          await expect(popup).toBeHidden();
        }
        await pemicuMenu(page).click();
        if (!hp(page)) {
          await page.locator('[data-sidebar="sidebar"]').evaluate(async (panel) => {
            await Promise.all(panel.getAnimations().map((animasi) => animasi.finished));
          });
        }
      }

      const kunciTerakhir = menuPeran.at(-1)![0];
      await bukaMenu(page, ruang[kunciTerakhir][1]);
      await page.locator(".workspace-trigger").click();
      await expect(page.getByRole("menuitem")).toHaveText(
        Object.entries(ruang).filter(([kunci]) => kunci in menu[peran])
          .map(([, [, nama, deskripsi]]) => nama + " " + deskripsi),
      );
    });
  });
}

test.describe("P164 · tautan langsung Crew dan Outlet", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("menunjukkan workspace dan menu aktif yang tepat", async ({ page }) => {
    await siapkan(page, "owner");
    for (const [alamat, ruangAktif, menuAktif] of [
      ["/outlet/daftar-outlet/", "Outlet", "Daftar Outlet"],
      ["/outlet/bahan-baku/", "Outlet", "Bahan Baku"],
      ["/outlet/inventori-stok/", "Outlet", "Inventori Stok"],
      ["/outlet/stok-opname/", "Outlet", "Stok Opname"],
      ["/outlet/panduan/", "Crew", "Panduan"],
      ["/outlet/data-diri/", "Crew", "Data diri"],
    ]) {
      await page.goto(alamat);
      const nav = await bukaMenu(page, ruangAktif);
      await expect(nav.getByRole("link", { name: menuAktif, exact: true })).toHaveAttribute("aria-current", "page");
      if (hp(page)) {
        await page.keyboard.press("Escape");
        await expect(nav).toBeHidden();
      }
      await expect(page.getByRole("navigation", { name: "Jejak halaman" }).getByRole("link", {
        name: ruangAktif, exact: true,
      })).toBeVisible();
    }
  });
});

test.describe("P137 · tata letak dan perilaku", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  for (const tema of ["light", "dark"] as const) {
    for (const tinggi of [860, 640]) {
      test("laptop " + tinggi + " " + tema, async ({ page }) => {
        test.skip(page.viewportSize()!.width < 768, "Khusus laptop.");
        await page.setViewportSize({ width: 1280, height: tinggi });
        await siapkan(page, "owner", tema);
        const gambar = tema === "light" && tinggi === 860;

        await page.goto("/head-office/pengaturan-wallet/");
        let nav = await bukaMenu(page, "Head Office");
        await expect(page.locator("html")).toHaveClass(tema === "dark" ? /dark/ : /^(?!.*dark).*$/);
        await aktifTerlihat(page);
        expect(await periksaPetunjuk(page)).toBe(true);
        await jarak(page, false);
        await axeMenu(page);

        await page.goto("/head-office/komponen-gaji/");
        nav = await bukaMenu(page, "Head Office");
        await expect(nav.getByRole("button", { name: "Gaji", exact: true })).toHaveAttribute("aria-expanded", "true");
        await expect(nav.getByRole("button", { name: "Absensi", exact: true })).toHaveAttribute("aria-expanded", "false");
        await aktifTerlihat(page);
        if (gambar) await foto(page, "ho-terbuka");

        await isiMenu(page).evaluate((kotak) => { kotak.scrollTop = kotak.scrollHeight; });
        await page.getByRole("button", { name: /^Pilih workspace/ }).click();
        const pilihan = page.getByRole("menuitem");
        for (const [, , deskripsi] of Object.values(ruang)) {
          const subjudul = pilihan.getByText(deskripsi, { exact: true });
          await expect(subjudul).toBeVisible();
          expect((await subjudul.boundingBox())!.height).toBeLessThan(24);
        }
        if (gambar) await foto(page, "pemilih-ruang-kerja");
        await pilihan.filter({ hasText: "Head Office" }).click();
        await expect(page).toHaveURL(/\/head-office\/$/);
        await aktifTerlihat(page);

        await page.goto("/head-office/periksa-foto/");
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await isiMenu(page).evaluate((kotak) => { kotak.scrollTop = kotak.scrollHeight; });
        await page.getByRole("navigation", { name: "Jejak halaman" }).getByRole("link", { name: "HRD" }).click();
        await expect(page).toHaveURL(/\/head-office\/dashboard-hrd\/$/);
        await aktifTerlihat(page);

        await page.goto("/head-office/periksa-foto/");
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await isiMenu(page).evaluate((kotak) => { kotak.scrollTop = kotak.scrollHeight; });
        await page.getByRole("navigation", { name: "Jejak halaman" }).getByRole("link", { name: "Head Office" }).click();
        await expect(page).toHaveURL(/\/head-office\/$/);
        await expect.poll(() => isiMenu(page).evaluate((kotak) => kotak.scrollTop)).toBe(0);
        await expect(nav.locator('[data-sidebar="group-label"]').first()).toBeInViewport({ ratio: 1 });

        await page.goto("/head-office/pengaturan-wallet/");
        await ciutkan(page);
        nav = page.getByRole("navigation", { name: "Menu Head Office" });
        await aktifTerlihat(page);
        expect(await periksaPetunjuk(page)).toBe(true);
        await jarak(page, true);
        await axeMenu(page);

        await page.goto("/head-office/komponen-gaji/");
        const gaji = nav.getByRole("button", { name: "Gaji", exact: true });
        const absensi = nav.getByRole("button", { name: "Absensi", exact: true });
        await expect(gaji).toHaveAttribute("aria-current", "true");
        await expect(gaji.locator("[data-tanda-aktif]")).toHaveCount(1);
        await expect(absensi.locator("[data-tanda-aktif]")).toHaveCount(0);
        await aktifTerlihat(page);
        if (gambar) await foto(page, "ho-ciut");

        const tautan = nav.getByRole("link", { name: "Data Karyawan", exact: true });
        const tooltip = page.getByRole("tooltip");
        await tautan.hover();
        await expect(tooltip).toContainText("Data Karyawan");
        await page.mouse.move(700, 400, { steps: 12 });
        await expect(tooltip).toHaveCount(0);
        await tautan.focus();
        await expect(tooltip).toContainText("Data Karyawan");
        await tautan.blur();

        const popup = page.getByRole("dialog", { name: "Menu Gaji" });
        await gaji.hover();
        await expect(popup).toBeVisible();
        await popup.getByRole("link", { name: "Periode gaji" }).hover();
        await page.waitForTimeout(400);
        await expect(popup).toBeVisible();
        await page.mouse.move(700, 400, { steps: 12 });
        await expect(popup).toBeHidden();
        await gaji.click();
        await page.mouse.move(700, 400, { steps: 12 });
        await page.waitForTimeout(400);
        await expect(popup).toBeVisible();
        await axeMenu(page);
        if (gambar) await foto(page, "ho-ciut-popup");
        await gaji.click();
        await expect(popup).toBeHidden();
        await page.mouse.move(700, 400, { steps: 12 });

        await page.reload();
        await expect(gaji).toBeVisible();
        await absensi.focus();
        await page.keyboard.press("Tab");
        await expect(gaji).toBeFocused();
        await expect(tooltip).toContainText("Gaji");
        await page.keyboard.press("Shift+Tab");
        await expect(absensi).toBeFocused();
        await expect(tooltip).toContainText("Absensi");
        await page.keyboard.press("Enter");
        await expect(page.getByRole("dialog", { name: "Menu Absensi" })).toBeVisible();
        await expect(tooltip).toHaveCount(0);
        await page.keyboard.press("Escape");
        await expect(absensi).toBeFocused();

        const tombolTema = page.getByRole("button", { name: "Ganti tema terang atau gelap" });
        await tombolTema.focus();
        await expect(tooltip.filter({ hasText: /^(Absensi|Gaji)$/ })).toHaveCount(0);
        await gaji.hover();
        await expect(popup).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(popup).toBeHidden();
        await expect(tombolTema).toBeFocused();
        await page.mouse.move(700, 400, { steps: 12 });

        for (const tombol of ["Enter", "Space", "ArrowRight"]) {
          await gaji.focus();
          await page.keyboard.press(tombol);
          await expect(popup).toBeVisible();
          await expect(popup.getByRole("link", { name: "Komponen Gaji" })).toBeFocused();
          await page.keyboard.press("ArrowDown");
          await expect(popup.getByRole("link", { name: "Periode gaji" })).toBeFocused();
          await page.keyboard.press("Escape");
          await expect(popup).toBeHidden();
          await expect(gaji).toBeFocused();
        }
        await gaji.press("Enter");
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Enter");
        await expect(page).toHaveURL(/\/head-office\/periode-gaji\/$/);
        await expect(popup).toBeHidden();

        await page.reload();
        await expect(pemicuMenu(page)).toHaveAttribute("aria-expanded", "false");

        await page.goto("/central-kitchen/penjualan-ke-outlet/");
        nav = page.getByRole("navigation", { name: "Menu Central Kitchen" });
        await aktifTerlihat(page);
        await jarak(page, true);
        await nav.getByRole("link", { name: "Bahan Baku", exact: true }).click();
        await expect(page).toHaveURL(/\/central-kitchen\/bahan-baku\/$/);
        await aktifTerlihat(page);
        if (gambar) await foto(page, "ck-ciut");
        await pemicuMenu(page).click();
        await page.locator('[data-sidebar="sidebar"]').evaluate(async (panel) => {
          await Promise.allSettled(panel.parentElement!.getAnimations({ subtree: true }).map((animasi) => animasi.finished));
        });
        await jarak(page, false);
        if (gambar) await foto(page, "ck-terbuka");
      });
    }

    test("HP 360x780 " + tema, async ({ page }) => {
      test.skip(page.viewportSize()!.width >= 768, "Khusus HP.");
      await page.setViewportSize({ width: 360, height: 780 });
      await siapkan(page, "owner", tema);

      await page.goto("/head-office/pengaturan-wallet/");
      await bukaMenu(page, "Head Office");
      await expect(page.locator("html")).toHaveClass(tema === "dark" ? /dark/ : /^(?!.*dark).*$/);
      await aktifTerlihat(page);
      expect(await periksaPetunjuk(page)).toBe(true);
      await jarak(page, false);
      await axeMenu(page);
      await isiMenu(page).evaluate((kotak) => { kotak.scrollTop = 0; });
      await expect(petunjuk(page)).toHaveCount(1);
      if (tema === "light") await foto(page, "ho-laci");
      await isiMenu(page).evaluate((kotak) => { kotak.scrollTop = kotak.scrollHeight; });
      await expect(petunjuk(page)).toHaveCount(0);
      if (tema === "light") await foto(page, "ho-laci-bawah");

      await page.getByRole("button", { name: /^Pilih workspace/ }).click();
      for (const [, , deskripsi] of Object.values(ruang)) {
        const subjudul = page.getByRole("menuitem").getByText(deskripsi, { exact: true });
        await expect(subjudul).toBeVisible();
        expect((await subjudul.boundingBox())!.height).toBeLessThan(24);
      }
      if (tema === "light") await foto(page, "pemilih-ruang-kerja");
      await page.getByRole("menuitem").filter({ hasText: "Central Kitchen" }).click();
      await expect(page).toHaveURL(/\/central-kitchen\/$/);
      const nav = await bukaMenu(page, "Central Kitchen");
      await aktifTerlihat(page);
      await jarak(page, false);
      if (tema === "light") await foto(page, "ck-laci");
      await nav.getByRole("link", { name: "Penjualan", exact: true }).click();
      await expect(page).toHaveURL(/\/central-kitchen\/penjualan-ke-outlet\/$/);
      await expect(nav).toBeHidden();
      await bukaMenu(page, "Central Kitchen");
      await aktifTerlihat(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    });
  }
});
