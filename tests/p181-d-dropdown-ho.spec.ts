import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import type { PeriodeGajiTersaji } from "../packages/domain/src/hrd/rekap-gaji";

for (const peran of ["owner", "manager", "hrd", "finance"] as const) {
  test.describe(peran, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran)) });

    test("menyaring rekap gaji lewat pencarian outlet", async ({ page }) => {
      await page.route("**/functions/v1/periode-gaji", (r) => r.fulfill({ json: {
        bulan: "2026-11-01", ditutup: null, tanda: null, tidakTampil: [], bayar: [], tf1Beku: {}, slip: {}, seblak: null,
        temuan: { perluDicek: 0, fotoBelum: 0, absenKosong: 0, izinMenunggu: 0, bandingMenunggu: 0 },
        orang: ["Utara", "Selatan"].map((arah, i) => ({ id: "UJI-" + i, nama: "Karyawan " + arah,
          outlet_id: "0" + (i + 1), outlet: "Outlet " + arah, jabatan: "Staff", nominal: null, hasil: null,
          alasan: null, terlambat: [], ringkasanHadir: null, bolehRinci: false })),
      } satisfies PeriodeGajiTersaji }));
      await page.goto("/head-office/periode-gaji/?bulan=2026-11&layar=rekap");
      const tabel = page.getByRole("table", { name: "Rekap gaji" });
      await expect(tabel.getByRole("row")).toHaveCount(3);
      await page.getByRole("button", { name: /^Outlet(?::|$)/ }).click();
      await page.getByRole("combobox", { name: "Cari Outlet", exact: true }).fill("selatan");
      const hasil = page.getByRole("listbox", { name: "Outlet" }).getByRole("option");
      await expect(hasil).toHaveText(["Outlet Selatan"]);
      await hasil.click();
      await expect(tabel).toContainText("Karyawan Selatan");
      await expect(tabel).not.toContainText("Karyawan Utara");
    });

    if (peran !== "hrd") {
      test("memilih akun sumber pembayaran di dalam dialog", async ({ page, browserName }) => {
        await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
        await page.route("**/rest/v1/ck_supplier?**", (r) => r.fulfill({
          json: [{ id: "supplier-uji", nama: "Pemasok Uji", status: "aktif" }],
        }));
        await page.route("**/rest/v1/ck_faktur?**", (r) => r.fulfill({ json: [{
          id: "faktur-uji", supplier_id: "supplier-uji", nomor: "FP-UJI", tanggal: "2026-11-28", dibuat_pada: "2026-11-28",
          status: "Diterima", status_bayar: "siap_bayar", total: 50000,
        }] }));
        await page.route("**/rpc/fin_pilihan_bayar", (r) => r.fulfill({ json: {
          metode: [{ jenis: "tunai" }], akun: [{ id: "a", nama: "Akun Contoh A" }, { id: "b", nama: "Akun Contoh B" }],
        } }));
        await page.goto("/head-office/pembayaran-supplier/");
        const faktur = page.getByRole("checkbox", { name: "Pilih FP-UJI", exact: true });
        await expect(faktur).toBeEnabled();
        await faktur.check();
        await page.getByRole("button", { name: "Bayar", exact: true }).click();
        const dialog = page.getByRole("dialog", { name: "Bayar Pemasok Uji", exact: true });
        const pemicu = dialog.getByRole("button", { name: /^Akun sumber(?::|$)/ });
        await expect(pemicu).toBeVisible();
        await pemicu.click();
        const cari = page.getByRole("combobox", { name: "Cari Akun sumber", exact: true });
        await expect(cari).toBeFocused();
        await cari.fill("contoh b");
        const hasil = page.getByRole("listbox", { name: "Akun sumber" }).getByRole("option");
        await expect(hasil).toHaveText(["Akun Contoh B"]);
        const folder = process.env.P181D_QA_DIR;
        if (folder && browserName === "chromium" && peran === "finance") {
          await mkdir(folder, { recursive: true });
          for (const tema of ["light", "dark"]) {
            await page.evaluate((gelap) => document.documentElement.classList.toggle("dark", gelap), tema === "dark");
            await page.screenshot({ path: `${folder}/bayar-supplier-${page.viewportSize()!.width}-${tema}.png`, animations: "disabled" });
          }
        }
        await hasil.click();
        await expect(pemicu).toHaveText("Akun Contoh B");
        await expect(dialog).toBeVisible();
        await pemicu.click();
        await cari.press("Escape");
        await expect(cari).toBeHidden();
        await expect(dialog).toBeVisible();
      });
    }
  });
}
