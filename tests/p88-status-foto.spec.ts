import { expect, test } from "@playwright/test";
import type { FotoAbsen } from "../apps/web/app/head-office/periksa-foto/data";
import { storagePeran } from "./local-auth.mjs";

test("P88 label status foto berbagi ikon dan warna antara filter dan tabel", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran("manager") });
  try {
    const page = await konteks.newPage();
    await page.emulateMedia({ colorScheme: "light" });
    const tanggal = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
    const status = [
      ["belum", "Menunggu HRD", "bg-warning"], ["ok", "Selesai · OK", "bg-success"],
      ["ditolak", "Ditolak", "bg-destructive/10"],
    ] as const;
    const data: FotoAbsen[] = status.map(([nilai], i) => ({
      sumber: "crew", subjek: "P88-" + i, tanggal, nama: "Crew Contoh " + i, terkunci: false,
      status: nilai, outlet_id: "01", outlet: "Outlet Contoh", bukti: [], masuk: null, pulang: null,
      atribut: [], alasan: null, revisi: null,
    }));
    await page.route("**/rest/v1/rpc/hrd_p48_foto", (route) => route.fulfill({ json: data }));
    await page.goto("/head-office/periksa-foto/");
    const tabel = page.getByRole("table", { name: "Periksa foto" });
    const filter = page.getByRole("button", { name: /^Filter Status/ });
    await expect(filter).toHaveAccessibleName("Filter Status Menunggu HRD");
    await filter.click();
    await page.getByText("Hapus filter", { exact: true }).click();
    await expect(filter).toHaveAccessibleName("Filter Status");
    await expect(page.getByRole("option", { name: "Selesai · OK" })).toBeVisible();
    await page.getByRole("option", { name: "Selesai · OK" }).click();
    await expect(filter).toHaveAccessibleName("Filter Status Selesai · OK");
    await page.getByRole("option", { name: "Ditolak" }).click();
    await expect(filter).toHaveAccessibleName("Filter Status 2 dipilih");
    await page.keyboard.press("Escape");
    await filter.click();
    await expect(page.getByRole("option", { name: "Selesai · OK" })).toBeVisible();
    await page.keyboard.press("Escape");
    await filter.click();
    await page.getByText("Hapus filter", { exact: true }).click();
    await expect(filter).toHaveAccessibleName("Filter Status");
    for (const gelap of [false, true]) {
      await page.locator("html").evaluate((el, aktif) => el.classList.toggle("dark", aktif), gelap);
      for (const [, label, warna] of status) {
        const opsi = page.getByRole("option", { name: label }).getByText(label, { exact: true });
        const baris = tabel.getByText(label, { exact: true });
        const kelas = await baris.getAttribute("class");
        expect(kelas?.split(" ")).toContain(warna);
        await expect(opsi).toHaveClass(kelas!);
        await expect(opsi).toHaveCSS("background-color", await baris.evaluate((el) => getComputedStyle(el).backgroundColor));
        expect(await opsi.locator("svg").getAttribute("class")).toBe(await baris.locator("svg").getAttribute("class"));
      }
    }
    const hari = {
      tanggal: "2026-11-01", masuk: null, pulang: null, jam: null, jadwal: "libur", perlu_dicek: true,
      bagian_kosong: null, penolakan: null, banding: [], izin_hari: null, izin_sebagian: null, lembur: false,
      outlet_id: "01", outlet: "Outlet Uji", revisi: null, sebab: ["gps_gagal"], jejak: [], belum_absen: false,
    };
    await page.route("**/rest/v1/rpc/hrd_p48_rekap", (route) => route.fulfill({ json: {
      sampai: "2026-11-30", tertutup: false, outlet: [{ id: "01", nama: "Outlet Uji" }],
      orang: [{ id: "P88-0", nama: "Crew Uji", outlet_id: "01", outlet: "Outlet Uji", hari: [hari] }],
    } }));
    await page.goto("/head-office/rekap-absen/?bulan=2026-11&karyawan=P88-0");
    const perluDicek = page.getByRole("table", { name: "Rincian per hari" }).getByText("Perlu dicek", { exact: true });
    for (const gelap of [false, true]) {
      await page.locator("html").evaluate((el, aktif) => el.classList.toggle("dark", aktif), gelap);
      await expect(perluDicek).toHaveClass(/bg-violet-/);
      await expect(perluDicek.locator("svg")).toHaveClass(/lucide-triangle-alert/);
    }
  } finally {
    await konteks.close();
  }
});
