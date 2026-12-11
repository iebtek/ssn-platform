import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { alamatUji, storagePeran } from "./local-auth.mjs";

const outlet = { id: "01", nama: "Outlet Uji" };
const masuk = "2026-12-11T02:00:00Z";
const crew = { id: "P59-CREW", nama_lengkap: "Crew Uji", outlet_id: outlet.id, jabatan: "Staff", akun: "Aktif", peran: null };
const idCrew = "00000000-0000-4000-8000-000000000591";
const idPengelola = "00000000-0000-4000-8000-000000000592";
const idPengelolaLain = "00000000-0000-4000-8000-000000000593";
const samar = "p59•••";
const alamatPengelola = alamatUji("qa-p59-pengelola");
const alamatPengelolaLain = alamatUji("qa-p59-pengelola-lain");

async function siapkan(page: Page, owner: boolean, tungguAkun?: Promise<void>) {
  const daftar = {
    karyawan: [crew, { ...crew, id: "P59-INV", nama_lengkap: "Inventory Uji", peran: "inventory" }],
    pengajuan: [],
    pengelola: owner ? [
      { id: idPengelola, alamat: alamatPengelola, peran: "manager", aktif: true },
      { id: idPengelolaLain, alamat: alamatPengelolaLain, peran: "manager", aktif: true },
    ] : [],
  };
  const akunCrew = { undangan_id: idCrew, karyawan_id: crew.id, alamat_samar: samar, terakhir_masuk: masuk, peran: "crew" };
  const akunPengelola = { undangan_id: idPengelola, karyawan_id: null, alamat_samar: "qa-•••", terakhir_masuk: null, peran: "manager" };
  const rpc = {
    hrd_daftar_karyawan: daftar, hrd_outlet: [outlet], hrd_ringkasan_onboarding: { berjalan: [], kelompok_tanpa_sop: [] },
    hrd_perlu_pengganti: [], hrd_terakhir_masuk: owner ? [akunCrew, akunPengelola, { ...akunPengelola, undangan_id: idPengelolaLain }] : [akunCrew],
  };
  for (const [nama, json] of Object.entries(rpc))
    await page.route("**/rest/v1/rpc/" + nama, async (route) => {
      if (nama === "hrd_terakhir_masuk") await tungguAkun;
      await route.fulfill({ json });
    });
  await page.route("**/rest/v1/hrd_riwayat_akses?*", (route) => {
    const id = new URL(route.request().url()).searchParams.get("undangan_id");
    const crew = id === "eq." + idCrew;
    return route.fulfill({ json: [
      { id: 2, waktu: "2026-12-11T02:30:00Z", aksi: crew ? "aktif_kembali" : "ganti_peran", peran_pelaku: "owner", peran_lama: "inventory", peran_baru: "manager" },
      { id: 1, waktu: "2026-12-10T02:00:00Z", aksi: "diundang", peran_pelaku: "hrd", peran_baru: crew ? "crew" : "inventory" },
    ] });
  });
  await page.goto("/head-office/data-karyawan/");
  await expect(page.getByRole("table", { name: "Data Karyawan", exact: true })).toBeVisible();
}

async function bukti(page: Page, info: TestInfo, nama: string) {
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  for (const dialog of await page.getByRole("dialog").all()) {
    expect(await dialog.evaluate((el) => el.scrollWidth)).toBe(await dialog.evaluate((el) => el.clientWidth));
  }
  const folder = process.env.P59_BUKTI;
  if (!folder || !info.project.name.startsWith("chromium")) return;
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + nama + "-" + lebar + ".png", animations: "disabled" });
}

for (const peran of ["owner", "hrd"] as const) {
  test.describe("P59 · " + peran, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran)) });

    test("peran, waktu masuk dan riwayat akun sesuai hak akses", async ({ page }, info) => {
      const owner = peran === "owner";
      await siapkan(page, owner);
      const tabel = page.getByRole("table", { name: "Data Karyawan", exact: true });
      const row = tabel.getByRole("row").filter({ hasText: crew.nama_lengkap });
      const pengelola = tabel.getByRole("row").filter({ hasText: "Akun pengelola" });
      await expect(pengelola).toHaveCount(owner ? 2 : 0);
      await expect(row).toContainText("Team Outlet");
      await expect(row).toContainText(/11 Des 2026.*09\.00 WIB/);
      await expect(page.getByRole("textbox", { name: "Cari nama atau ID" })).toBeVisible();
      const tanpaAkun = tabel.getByRole("row").filter({ hasText: "Inventory Uji" });
      await tanpaAkun.getByRole("button", { name: "Aksi Inventory Uji" }).click();
      await expect(page.getByRole("menuitem", { name: "Lihat detail" })).toBeVisible();
      await expect(page.getByRole("menuitem", { name: "Akses akun" })).toHaveCount(0);
      await page.keyboard.press("Escape");
      await bukti(page, info, "daftar-" + peran);

      await page.getByRole("button", { name: "Filter Peran", exact: true }).click();
      await page.getByRole("option", { name: "Team Outlet", exact: true }).click();
      await page.keyboard.press("Escape");
      await expect(row).toBeVisible();
      await expect(tabel.getByText("Inventory Uji")).toHaveCount(0);
      await page.getByRole("button", { name: "Kolom", exact: true }).click();
      await page.getByRole("option", { name: "Terakhir masuk", exact: true }).click();
      await page.keyboard.press("Escape");
      await expect(tabel.getByRole("columnheader", { name: "Terakhir masuk" })).toHaveCount(0);

      await row.getByRole("button", { name: "Aksi " + crew.nama_lengkap }).click();
      await page.getByRole("menuitem", { name: "Akses akun" }).click();
      const dialog = page.getByRole("dialog", { name: "Akses akun" });
      const riwayat = dialog.getByRole("table", { name: "Riwayat akses" });
      await expect(dialog.getByText(samar, { exact: true })).toBeVisible();
      await expect(riwayat.locator("tbody tr td:first-child")).toHaveText(["Aktif kembali", "Masuk terakhir", "Diundang sebagai Team Outlet"]);
      await expect(dialog.getByRole("button", { name: "Cabut akses" })).toHaveCount(0);
      await expect(dialog.getByRole("combobox", { name: "Peran" })).toHaveCount(owner ? 1 : 0);
      await bukti(page, info, "akses-crew-" + peran);
    });

    if (peran === "hrd") test("aksi muncul setelah bentuk menu diketahui", async ({ page }) => {
      const akun = Promise.withResolvers<void>();
      try {
        await siapkan(page, false, akun.promise);
        const tabel = page.getByRole("table", { name: "Data Karyawan", exact: true });
        await expect(tabel.getByText("Inventory Uji", { exact: true })).toBeVisible();
        await expect(tabel).toHaveAttribute("aria-busy", "true");
        await expect(tabel.getByRole("button", { name: /^(Aksi|Lihat detail) / })).toHaveCount(0);
      } finally {
        akun.resolve();
      }
      await page.getByRole("button", { name: "Aksi Inventory Uji", exact: true }).click();
      await expect(page.getByRole("menuitem", { name: "Lihat detail", exact: true })).toBeVisible();
    });

    if (peran === "owner") test("galat ganti peran karyawan ditampilkan", async ({ page }) => {
      const pesan = "Aktifkan kembali karyawan sebelum mengganti peran.";
      await page.route("**/rest/v1/rpc/hrd_ganti_peran_karyawan", (route) => route.fulfill({
        status: 400, json: { code: "P0001", message: pesan },
      }));
      await siapkan(page, true);
      await page.getByRole("button", { name: "Aksi " + crew.nama_lengkap }).click();
      await page.getByRole("menuitem", { name: "Akses akun" }).click();
      const dialog = page.getByRole("dialog", { name: "Akses akun" });
      await dialog.getByRole("combobox", { name: "Peran" }).click();
      await page.getByRole("option", { name: "Inventory", exact: true }).click();
      await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
      await expect(dialog.getByRole("alert")).toHaveText(pesan);
    });

    if (peran === "owner") test("workspace mengikuti peran dan konfirmasi cabut diperlukan", async ({ page }, info) => {
      await siapkan(page, true);
      const pertama = page.getByRole("button", { name: "Aksi " + alamatPengelola, exact: true });
      await expect(page.getByText(alamatPengelola, { exact: true })).toBeVisible();
      await expect(page.getByText(alamatPengelolaLain, { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Aksi " + alamatPengelolaLain, exact: true })).toBeVisible();
      await pertama.click();
      await page.getByRole("menuitem", { name: "Akses akun" }).click();
      const dialog = page.getByRole("dialog", { name: "Akses akun" });
      await expect(dialog.getByText(alamatPengelola, { exact: true })).toBeVisible();
      await expect(dialog.getByText(alamatPengelolaLain, { exact: true })).toHaveCount(0);
      await expect(dialog.getByText("Team Outlet, Central Kitchen, Head Office", { exact: true })).toBeVisible();
      await expect(dialog.getByText("Inventory → Manager")).toBeVisible();
      await bukti(page, info, "akses-pengelola-owner");
      await dialog.getByRole("button", { name: "Cabut akses", exact: true }).click();
      const konfirmasi = page.getByRole("alertdialog");
      await expect(konfirmasi.getByRole("button", { name: "Cabut akses" })).toBeVisible();
      await bukti(page, info, "konfirmasi-cabut-owner");
      await konfirmasi.getByRole("button", { name: "Batal" }).click();
      await expect(dialog).toBeVisible();
    });
  });
}
