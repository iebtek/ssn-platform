import { mkdir } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const komponen = "/head-office/komponen-gaji/";
const bulan = "2026-12-01";
const peranGaji = ["owner", "manager", "hrd"] as const;

async function bukti(page: Page, info: TestInfo, nama: string) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  const folder = process.env.P101_GAMBAR;
  if (!folder || !info.project.name.startsWith("chromium")) return;
  await mkdir(folder, { recursive: true });
  for (const tema of ["terang", "gelap"]) {
    await page.evaluate((gelap) => document.documentElement.classList.toggle("dark", gelap), tema === "gelap");
    await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + "-" + tema + ".png",
      animations: "disabled", scale: "css", style: "[data-sonner-toaster] { visibility:hidden }" });
  }
  await page.evaluate(() => document.documentElement.classList.remove("dark"));
}

async function contohKomponen(page: Page, jumlah = 1) {
  const orang = Array.from({ length: jumlah }, (_, i) => ({
    id: "P101-" + i, nama: i === 0 ? "Karyawan Uji P101" : "Karyawan Uji " + (i + 1),
  }));
  await page.route("**/rest/v1/rpc/hrd_baca_tarif_gaji", (r) => r.fulfill({ json: {
    periode: bulan, umum: null, boleh_ubah: true, per_karyawan: {},
    karyawan: orang.map((o) => ({ ...o, outlet_id: "01", outlet: "Outlet Uji", jabatan: "Staff" })),
  } }));
  await page.route("**/rest/v1/rpc/hrd_berkah_baca", (r) => r.fulfill({ json: {
    aktif: bulan, hari: bulan, bulan_tersedia: [bulan], outlet_diatur: true, audit: [],
    pengaturan: { bulan, nominal: 20000, jumlah_voucher: 1, revisi: 1 },
    outlet: [{ id: "01", nama: "Outlet Uji", dapat: true, bonus: true, aplikasi: "GoFood" }],
    voucher: [{ voucher: 1, tanggal: "2026-12-11", mulai: bulan, nominal: 20000 }],
    hasil: orang.map((o, i) => ({ id: i + 1, voucher: 1, karyawan_id: o.id, nama: o.nama, outlet_id: "01", status: "layak",
      dibayar_pada: null, dompet: "GoPay", tujuan_lengkap: false, review: null, kejadian: [] })),
  } }));
}

test.beforeEach(async ({ page }) => {
  const width = page.viewportSize()!.width;
  await page.setViewportSize({ width, height: width === 1280 ? 720 : 800 });
});

for (const peran of [...peranGaji, "finance"] as const) {
  test.describe(peran, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran)) });

    test("menu dan izin Komponen Gaji", async ({ page }, info) => {
      await page.goto("/head-office/");
      await expect(page.getByRole("heading", { name: "Dashboard Head Office" })).toBeVisible();
      const toggle = page.getByRole("button", { name: "Buka atau tutup menu" });
      if (await toggle.getAttribute("aria-expanded") === "false") await toggle.click();
      const menu = page.getByRole("navigation", { name: "Menu Head Office" });
      for (const judul of ["HRD", "Gaji", "Finance"]) {
        const grup = menu.getByRole("button", { name: judul, exact: true });
        if (judul === "Finance" && peran === "hrd") {
          await expect(grup).toHaveCount(0);
        } else {
          await expect(grup).toBeVisible();
          if (await grup.getAttribute("aria-expanded") === "false") await grup.click();
        }
      }
      await expect(menu.getByRole("link", { name: "Periode gaji", exact: true })).toBeVisible();
      await expect(menu.getByRole("link", { name: "Tunjangan/Penyesuaian", exact: true }))
        .toHaveCount(peran === "owner" || peran === "hrd" ? 1 : 0);
      await expect(menu.getByRole("link", { name: "Seblak Berkah", exact: true })).toHaveCount(0);
      const baru = menu.getByRole("link", { name: "Komponen Gaji", exact: true });
      if (peran === "finance") {
        await expect(baru).toHaveCount(0);
        await expect(menu.getByRole("link", { name: "Transfer karyawan", exact: true })).toBeVisible();
      } else {
        await expect(baru).toHaveAttribute("href", komponen);
      }
      const fokus = peran === "finance" ? menu.getByRole("link", { name: "Transfer karyawan", exact: true }) : baru;
      await fokus.scrollIntoViewIfNeeded();
      await bukti(page, info, "menu-" + peran);

      if (peran === "finance") {
        for (const alamat of [komponen, "/head-office/pengaturan-gaji/", "/head-office/seblak-berkah/"]) {
          await page.goto(alamat);
          await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
        }
      } else {
        await contohKomponen(page);
        await baru.click();
        await expect(page.getByRole("heading", { name: "Komponen Gaji", level: 1 })).toBeVisible();
      }
    });
  });
}

test.describe("alamat dan tab", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("alamat lama membuka tab yang sesuai, Back dan Forward mengikuti alamat", async ({ page }, info) => {
    await contohKomponen(page);
    await page.goto("/head-office/pengaturan-gaji/");
    await expect(page).toHaveURL(komponen + "?tab=tarif-gaji");
    const tabs = page.getByRole("tablist", { name: "Komponen Gaji" });
    const tarif = tabs.getByRole("tab", { name: "Tarif gaji", exact: true });
    const berkah = tabs.getByRole("tab", { name: "Seblak Berkah", exact: true });
    await expect(tarif).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: "Tarif umum" })).toHaveAttribute("aria-selected", "true");
    await bukti(page, info, "tarif-umum");
    await page.getByRole("tab", { name: "Per karyawan" }).click();
    await expect(page.getByRole("table", { name: "Per karyawan" }).getByText("Karyawan Uji P101")).toBeVisible();
    await bukti(page, info, "per-karyawan");

    await berkah.click();
    await expect(page).toHaveURL(komponen + "?tab=seblak-berkah");
    await expect(page.getByRole("table", { name: "Seblak Berkah" }).getByText("Karyawan Uji P101")).toBeVisible();
    await bukti(page, info, "seblak-berkah");
    await page.goBack();
    await expect(tarif).toHaveAttribute("aria-selected", "true");
    await page.goForward();
    await expect(berkah).toHaveAttribute("aria-selected", "true");

    await page.goto("/head-office/seblak-berkah/");
    await expect(page).toHaveURL(komponen + "?tab=seblak-berkah");
    await page.getByRole("button", { name: "Pengaturan", exact: true }).click();
    await expect(page.getByRole("table", { name: "Pengaturan per Outlet" })).toBeVisible();
    await page.getByRole("link", { name: "Kembali ke Seblak Berkah" }).click();
    await expect(page.getByRole("table", { name: "Seblak Berkah" })).toBeVisible();
    await expect(berkah).toHaveAttribute("aria-selected", "true");
  });
  for (const tab of ["tarif-gaji", "seblak-berkah"]) {
    test("pagination 25, 26 dan 117 baris · " + tab, async ({ page }, info) => {
      for (const jumlah of [25, 26, 117]) {
        await page.unrouteAll();
        await contohKomponen(page, jumlah);
        await page.goto(komponen + "?tab=" + tab);
        if (tab === "tarif-gaji") await page.getByRole("tab", { name: "Per karyawan" }).click();
        const tabel = page.getByRole("table", { name: tab === "tarif-gaji" ? "Per karyawan" : "Seblak Berkah" });
        await expect(tabel.locator("tbody tr")).toHaveCount(25);
        const pagination = page.getByRole("navigation", { name: "Pagination tabel" });
        if (jumlah === 25) {
          await expect(pagination).toHaveCount(0);
        } else {
          await expect(pagination).toBeInViewport({ ratio: 1 });
          await pagination.getByRole("button", { name: "Halaman terakhir" }).click();
          await expect(tabel.getByText("Karyawan Uji " + jumlah, { exact: true })).toBeVisible();
        }
        await bukti(page, info, tab + "-pagination-" + jumlah);
      }
    });
  }

});

test.describe("hak baca Finance", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("finance")) });

  test("Transfer karyawan tetap menampilkan daftar voucher per karyawan", async ({ page }) => {
    let hakServer = false;
    await page.route("**/rest/v1/rpc/hrd_p57_baca", async (route) => {
      const response = await route.fetch();
      if (!response.ok()) return route.fulfill({ response });
      const data = await response.json();
      hakServer = Array.isArray(data.voucher);
      return route.fulfill({ response, json: { ...data, voucher: [{
        id: 101, voucher: 1, karyawan_id: "P101-A", nama: "Karyawan Uji P101", jabatan: "Staff",
        outlet: "Outlet Uji", outlet_id: "01", nominal: 20000, dibayar_pada: null,
        bank: null, akhir: null, lengkap: false, akun: null,
      }] } });
    });
    await page.goto("/head-office/transfer-karyawan/?bulan=2026-12&tab=seblak_berkah");
    await expect(page.getByRole("tab", { name: /^Seblak Berkah/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("table", { name: "Transfer karyawan" }).getByText("Karyawan Uji P101")).toBeVisible();
    expect(hakServer).toBe(true);
  });
});
