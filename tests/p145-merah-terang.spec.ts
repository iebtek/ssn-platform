import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { auditAksesibilitas } from "./audit-aksesibilitas";
import { contohPagination } from "./p21f-fixture-pagination";
import { storagePeran } from "./local-auth.mjs";

const folderQA = "docs/modul/ui/qa-screenshot/p145";
const merahTerang = "rgb(255, 123, 115)";
const merah = { light: "rgb(200, 16, 46)", dark: "rgb(224, 16, 16)" };
const oranye = "rgb(253, 87, 32)";
const bulan = "2026-12-01";

type Tema = "light" | "dark";

async function pakaiTema(page: Page, tema: Tema) {
  await page.addInitScript((pilihan) => {
    localStorage.setItem("ssn-theme", pilihan);
    if (!localStorage.getItem("ssn-sidebar-aplikasi")) localStorage.setItem("ssn-sidebar-aplikasi", "terbuka");
  }, tema);
}

async function tunggu(page: Page) {
  await expect(page.getByRole("main").first()).toBeVisible();
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 30_000 });
}

async function foto(page: Page, nama: string, tema: Tema) {
  const tahap = process.env.P145_GAMBAR;
  if (!tahap || !test.info().project.name.startsWith("chromium")) return;
  await mkdir(folderQA, { recursive: true });
  await page.screenshot({
    path: `${folderQA}/${nama}-${tahap}-${tema === "light" ? "terang" : "gelap"}-${page.viewportSize()!.width}.png`,
    animations: "disabled", scale: "css",
    mask: [page.getByRole("button", { name: /Menu akun/ })], maskColor: "#888888",
  });
}

async function kontrasKurang(page: Page) {
  const hasil = await auditAksesibilitas(page);
  return hasil.violations.filter(({ id }) => id === "color-contrast").flatMap(({ nodes }) => nodes)
    .map((simpul) => [simpul.target.join(" "), simpul.failureSummary]);
}

async function contohBerkah(page: Page) {
  await page.route("**/rest/v1/rpc/hrd_baca_tarif_gaji", (rute) => rute.fulfill({ json: {
    periode: bulan, boleh_ubah: true, umum: null, per_karyawan: {},
    karyawan: [{ id: "P145-1", nama: "Karyawan Uji", outlet_id: "01", outlet: "Outlet Uji", jabatan: "Staff" }],
  } }));
  await page.route("**/rest/v1/rpc/hrd_berkah_baca", (rute) => rute.fulfill({ json: {
    aktif: bulan, hari: bulan, bulan_tersedia: [bulan], outlet_diatur: true, audit: [],
    pengaturan: { bulan, nominal: 20000, jumlah_voucher: 1, revisi: 1 },
    outlet: [{ id: "01", nama: "Outlet Uji", dapat: true, bonus: false, aplikasi: "GoFood" }],
    voucher: [{ voucher: 1, tanggal: "2026-12-11", mulai: bulan, nominal: 20000 }],
    hasil: [],
  } }));
}

async function contohPeriode(page: Page) {
  await page.route("**/functions/v1/periode-gaji", (rute) => {
    if (rute.request().method() === "OPTIONS") return rute.fulfill({ status: 204, headers: {
      "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
    } });
    return rute.fulfill({ headers: { "access-control-allow-origin": "*" }, json: {
      bulan: "2026-11-01", tanda: "0".repeat(32), ditutup: null, orang: [], tidakTampil: [],
      temuan: { perluDicek: 2, fotoBelum: 3, absenKosong: 1, izinMenunggu: 0, bandingMenunggu: 1 },
      bayar: [], tf1Beku: {}, slip: {}, seblak: { voucher: 2, selesai: 1 },
    } });
  });
}

test.describe("P145 · Merah terang di mode gelap", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
  test.afterEach(async ({ page }) => {
    await page.unrouteAll({ behavior: "ignoreErrors" });
  });

  for (const tema of ["light", "dark"] as const) {
    const nyala = tema === "dark" ? merahTerang : merah.light;

    test("sakelar Broadcast menyala · " + tema, async ({ page }) => {
      await pakaiTema(page, tema);
      await page.goto("/head-office/broadcast/");
      await tunggu(page);
      await page.getByRole("button", { name: "Buat broadcast" }).first().click();
      const sakelar = page.getByRole("switch", { name: "Wajib konfirmasi baca" });
      await sakelar.click();
      await expect(sakelar).toBeChecked();
      await tunggu(page);
      await foto(page, "ho-broadcast", tema);
      await expect.soft(sakelar.locator("span").first()).toHaveCSS("background-color", nyala);
      await expect.soft(page.getByRole("button", { name: "Kirim", exact: true }))
        .toHaveCSS("background-color", merah[tema]);
      if (tema === "dark") expect.soft(await kontrasKurang(page)).toEqual([]);
    });

    test("sakelar Seblak Berkah per Outlet · " + tema, async ({ page }) => {
      await pakaiTema(page, tema);
      await contohBerkah(page);
      await page.goto("/head-office/komponen-gaji/?tab=seblak-berkah");
      await tunggu(page);
      await page.getByRole("button", { name: "Pengaturan", exact: true }).click();
      const sakelar = page.getByRole("switch", { name: "Dapat Seblak Berkah 01-Outlet Uji" });
      await expect(sakelar).toBeChecked();
      await tunggu(page);
      await foto(page, "ho-seblak-berkah", tema);
      await expect.soft(sakelar.locator("span").first()).toHaveCSS("background-color", nyala);
      if (tema === "dark") expect.soft(await kontrasKurang(page)).toEqual([]);
    });

    test("teks dan tautan aksi Periode Gaji · " + tema, async ({ page }) => {
      await pakaiTema(page, tema);
      await page.clock.setFixedTime(new Date("2026-12-13T00:00:00Z"));
      await contohPeriode(page);
      await page.goto("/head-office/periode-gaji/?bulan=2026-11&ditutup=2026-10");
      await tunggu(page);
      const langkah = page.getByRole("region", { name: "Langkah aktif" });
      await expect(langkah).toBeVisible();
      await foto(page, "ho-periode-gaji", tema);
      const teks = page.viewportSize()!.width < 640 ? langkah.getByRole("button", { name: "4 tahap" })
        : page.getByRole("link", { name: "Buka riwayat" });
      await expect.soft(teks).toHaveCSS("color", nyala);
      if (tema === "dark") expect.soft(await kontrasKurang(page)).toEqual([]);
    });

    test("Central Kitchen tetap oranye Snara · " + tema, async ({ page }) => {
      await pakaiTema(page, tema);
      await contohPagination(page, "supplier", 3);
      await page.goto("/central-kitchen/supplier/");
      await tunggu(page);
      await page.getByRole("button", { name: "Buat supplier", exact: true }).click();
      const sakelar = page.getByRole("switch", { name: "Status" });
      await expect(sakelar).toBeChecked();
      await tunggu(page);
      await foto(page, "ck-supplier-form", tema);
      await expect(sakelar.locator("span").first()).toHaveCSS("background-color", oranye);
    });

    test("semua pola teks merah; SPK dan payslip tidak ikut · " + tema, async ({ page }) => {
      await pakaiTema(page, tema);
      await page.goto("/head-office/");
      await tunggu(page);
      const warna = await page.evaluate(() => {
        const campur = "text-[color-mix(in_srgb,var(--primary)_65%,var(--foreground))]";
        const baca = (kelas: string, merek?: string) => {
          const bungkus = document.body.appendChild(document.createElement("div"));
          if (merek) bungkus.dataset.merek = merek;
          const contoh = bungkus.appendChild(document.createElement("span"));
          contoh.className = kelas;
          contoh.textContent = "Ubah";
          const hasil = getComputedStyle(contoh).color;
          bungkus.remove();
          return hasil;
        };
        return {
          teks: baca("text-primary"), aksi: baca("text-action-primary"), campur: baca(campur),
          dokumen: baca("text-primary", "seblak"),
        };
      });
      expect.soft(warna.teks).toBe(nyala);
      expect.soft(warna.aksi).toBe(nyala);
      if (tema === "dark") expect.soft(warna.campur).toBe(merahTerang);
      else expect.soft(warna.campur).not.toBe(merahTerang);
      expect.soft(warna.dokumen).toBe(merah[tema]);
    });
  }
});
