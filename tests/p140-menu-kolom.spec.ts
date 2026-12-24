import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { contohPagination } from "./p21f-fixture-pagination";
import { periksaStatusKanan } from "./status-kanan";

const karyawan = { id: "UJI-01", nama_lengkap: "Karyawan Uji Satu", outlet_id: "01", jabatan: "Staff",
  peran: "crew", akun: "Aktif", onboarding_jumlah: 4, onboarding_total: 7, aktif: true, status: "Aktif" };

const tombolKolom = (page: Page) => page.getByRole("button", { name: "Kolom", exact: true });

async function ubahPilihan(page: Page, nama: string) {
  await tombolKolom(page).click();
  await page.getByRole("option", { name: nama, exact: true }).click();
  await page.keyboard.press("Escape");
}

test.describe("P140 · menu Kolom", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  for (const [nama, url, lain] of [
    ["Data Karyawan", "/head-office/data-karyawan/", "Jabatan"],
    ["Purchase Order", "/central-kitchen/purchase-order/", "Supplier"],
    ["Stok Opname", "/central-kitchen/stok-opname/", "Barang"],
  ] as const) {
    test(nama, async ({ page }) => {
      if (nama === "Data Karyawan") {
        await page.route("**/rest/v1/rpc/hrd_outlet", (route) => route.fulfill({ json: [{ id: "01", nama: "Outlet Uji" }] }));
        await page.route("**/rest/v1/rpc/hrd_daftar_karyawan", (route) =>
          route.fulfill({ json: { karyawan: [karyawan], pengajuan: [] } }));
      } else {
        await contohPagination(page, url.split("/")[2], 3);
      }
      await page.goto(url);
      const tabel = page.getByRole("table").filter({ has: page.getByRole("columnheader", { name: "Aksi", exact: true }) });
      const judul = (teks: string) => tabel.getByRole("columnheader", { name: teks, exact: true });
      await periksaStatusKanan(tabel);

      await ubahPilihan(page, lain);
      await expect(judul(lain)).toHaveCount(0);
      await periksaStatusKanan(tabel);

      await ubahPilihan(page, "Status");
      await expect(judul("Status")).toHaveCount(0);
      await ubahPilihan(page, "Status");
      await periksaStatusKanan(tabel);
      await expect(judul(lain)).toHaveCount(0);
    });
  }

  test("Inventori Stok", async ({ page }) => {
    await contohPagination(page, "inventori-stok", 1);
    await page.goto("/central-kitchen/inventori-stok/");
    const tabel = page.getByRole("table").filter({ has: page.getByRole("columnheader", { name: "Akhir" }) });
    const kepala = tabel.locator("thead tr").first();
    const judul = (teks: string) => kepala.getByRole("columnheader", { name: teks, exact: true });
    const popup = page.getByLabel("Pilihan kolom", { exact: true });
    const centang = (teks: string) => popup.getByRole("checkbox", { name: teks, exact: true });
    await periksaStatusKanan(kepala);

    await tombolKolom(page).click();
    await centang("Kategori").uncheck();
    await expect(judul("Kategori")).toHaveCount(0);
    await periksaStatusKanan(kepala);
    await centang("Status").uncheck();
    await expect(judul("Status")).toHaveCount(0);
    await centang("Status").check();
    await periksaStatusKanan(kepala);
    await expect(judul("Kategori")).toHaveCount(0);
  });
});
