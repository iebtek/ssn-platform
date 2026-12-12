import { expect, test, type Page, type TestInfo } from "@playwright/test";
import type { DataJamKerja, SimpanJamKerja, VersiJamKerja } from "../apps/web/app/head-office/pengaturan-jadwal/jam-kerja-data";
import { storagePeran } from "./local-auth.mjs";

const alamat = "/head-office/pengaturan-jadwal/";
const hari = "2026-12-11";
const tabel = (page: Page) => page.getByRole("table", { name: "Jam kerja per Outlet" });
const versiAwal: VersiJamKerja = {
  outlet_id: "00", berlaku_mulai: "1900-01-01", jam_masuk: "07:00:00", jam_pulang: "15:00:00",
  toleransi_telat_menit: 5, batas_pulang_cepat_menit: 0, mode_lembur: "per_jam",
  nominal_lembur: 6500, diubah_pada: "2026-12-01T01:00:00+00:00",
};

async function gambar(page: Page, info: TestInfo, nama: string) {
  if (!process.env.P50_GAMBAR || !info.project.name.startsWith("chromium")) return;
  await page.emulateMedia({ colorScheme: "light" });
  const lebar = page.viewportSize()?.width;
  await page.screenshot({ path: process.env.P50_GAMBAR + "/" + nama + "-" + lebar + ".png" });
}

test.describe("HRD · Jam kerja", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")) });

  test("CK memakai satuan per jam, tanggal yang dipilih, dan versi mendatang", async ({ page }, info) => {
    const data: DataJamKerja = {
      hari_ini: hari, boleh_ubah: true,
      outlet: [
        { id: "00", nama: "Central Kitchen", aktif: versiAwal, mendatang: [] },
        { id: "01", nama: "Outlet Uji", aktif: {
          ...versiAwal, outlet_id: "01", jam_masuk: "09:45:00", jam_pulang: "21:45:00",
          mode_lembur: "per_hari", nominal_lembur: 10000, batas_pulang_cepat_menit: 30,
        }, mendatang: [] },
      ],
    };
    const kiriman: SimpanJamKerja[] = [];
    await page.route("**/rest/v1/rpc/hrd_baca_jam_kerja_jadwal", (route) => route.fulfill({ json: data }));
    await page.route("**/rest/v1/rpc/hrd_simpan_jam_kerja_jadwal", (route) => {
      const simpan = route.request().postDataJSON().data as SimpanJamKerja;
      kiriman.push(simpan);
      data.outlet[0].mendatang.push({ ...simpan, diubah_pada: "2026-12-11T05:00:00+00:00" });
      return route.fulfill({ status: 204 });
    });

    await page.goto(alamat);
    await expect(page.getByRole("tablist", { name: "Pengaturan jadwal" }).getByRole("tab")).toHaveCount(6);
    await expect(tabel(page).getByRole("row")).toHaveCount(3);
    await expect(page.getByRole("navigation", { name: "Pagination tabel" })).toHaveCount(0);
    await expect(tabel(page).getByText("Rp6.500/jam", { exact: true })).toBeVisible();
    await gambar(page, info, "jam-kerja");

    await page.getByRole("button", { name: "Ubah 01 · Outlet Uji", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: /Ubah jam kerja/ });
    await expect(dialog.getByLabel("Nominal lembur per hari", { exact: true })).toHaveValue("Rp10.000");
    await gambar(page, info, "jam-kerja-outlet");
    await dialog.getByRole("button", { name: "Batal", exact: true }).click();

    await page.getByRole("button", { name: "Ubah 00 · Central Kitchen", exact: true }).click();
    const tanggal = dialog.getByLabel("Berlaku mulai (hari ini/nanti)", { exact: true });
    await expect(tanggal).toContainText("11 Des");
    await expect(dialog.getByLabel("Batas pulang cepat (menit)", { exact: true })).toHaveValue("0");
    await expect(dialog.getByLabel("Nominal lembur per jam", { exact: true })).toHaveValue("Rp6.500");
    await gambar(page, info, "jam-kerja-ck");

    await dialog.getByText("Per hari (nominal tetap)", { exact: true }).click();
    await expect(dialog.getByLabel("Nominal lembur per hari", { exact: true })).toHaveValue("Rp6.500");
    await dialog.getByText("Per jam (dihitung per menit)", { exact: true }).click();
    await dialog.getByLabel("Nominal lembur per jam", { exact: true }).fill("7000");
    await dialog.getByLabel("Jam masuk", { exact: true }).fill("07:30");
    await dialog.getByLabel("Alasan perubahan", { exact: true }).fill("Penyesuaian jam CK fiktif");
    const simpan = dialog.getByRole("button", { name: "Simpan", exact: true });
    await tanggal.click();
    await page.getByRole("button", { name: "10 Desember 2026", exact: true }).click();
    await expect(dialog.getByRole("alert")).toContainText("Tanggal berlaku paling awal adalah hari ini.");
    await expect(simpan).toBeDisabled();
    await tanggal.click();
    await page.getByRole("button", { name: "12 Desember 2026", exact: true }).click();
    await expect(simpan).toBeEnabled();
    await simpan.click();

    await expect(page.getByText("Jam kerja tersimpan mulai 12/12/2026.", { exact: true })).toHaveCount(1);
    await expect(tabel(page).getByText("Terjadwal", { exact: true })).toHaveCount(1);
    await expect(tabel(page).getByText("Rp6.500/jam", { exact: true })).toHaveCount(1);
    await expect(tabel(page).getByText("Rp7.000/jam", { exact: true })).toHaveCount(1);
    expect(kiriman).toEqual([{
      outlet_id: "00", berlaku_mulai: "2026-12-12", jam_masuk: "07:30", jam_pulang: "15:00",
      toleransi_telat_menit: 5, batas_pulang_cepat_menit: 0, mode_lembur: "per_jam",
      nominal_lembur: 7000, alasan: "Penyesuaian jam CK fiktif", revisi: null,
    }]);
    await page.getByRole("button", { name: "Ubah 00 · Central Kitchen 12/12/2026", exact: true }).click();
    await expect(tanggal).toContainText("12 Des");
    await dialog.getByLabel("Nominal lembur per jam", { exact: true }).fill("8000");
    await dialog.getByRole("button", { name: "Batal", exact: true }).click();
    await page.getByRole("alertdialog", { name: "Buang perubahan?" }).getByRole("button", { name: "Buang", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    expect(kiriman).toHaveLength(1);
  });
});

test.describe("Manager · Jam kerja", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

  test("dapat membuka editor Jam Kerja dan mengubah isian CK", async ({ page }) => {
    await page.goto(alamat);
    const ck = tabel(page).getByRole("row").filter({ hasText: "00 · Central Kitchen" });
    await expect(ck.getByText("Rp6.500/jam", { exact: true })).toBeVisible();
    await expect(ck.getByText("0 mnt", { exact: true })).toBeVisible();
    await ck.getByRole("button", { name: "Ubah 00 · Central Kitchen", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: /Ubah jam kerja/ });
    const nominal = dialog.getByLabel("Nominal lembur per jam", { exact: true });
    await expect(nominal).toBeEditable();
    await nominal.fill("7000");
    await expect(nominal).toHaveValue("Rp7.000");
    await dialog.getByLabel("Alasan perubahan", { exact: true }).fill("Uji izin Manager");
    await expect(dialog.getByRole("button", { name: "Simpan", exact: true })).toBeEnabled();
    await dialog.getByRole("button", { name: "Batal", exact: true }).click();
    await page.getByRole("alertdialog", { name: "Buang perubahan?" }).getByRole("button", { name: "Buang", exact: true }).click();
  });
});
