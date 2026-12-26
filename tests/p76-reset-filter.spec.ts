import { mkdir } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import type { FotoAbsen } from "../apps/web/app/head-office/periksa-foto/data";
import type { RekapAbsen } from "../apps/web/app/head-office/rekap-absen/data";
import { storagePeran } from "./local-auth.mjs";

const rpc = (page: Page, nama: string, json: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (route) => route.fulfill({ json }));
const cariNama = (page: Page) => page.getByRole("textbox", { name: "Cari nama", exact: true });
const reset = (page: Page, nama: string) => page.getByRole("table", { name: nama, exact: true })
  .getByRole("button", { name: "Hapus pencarian dan filter", exact: true });

async function gambar(page: Page, info: TestInfo, nama: string) {
  const folder = process.env.P76_GAMBAR;
  if (!folder || !info.project.name.startsWith("chromium")) return;
  await page.emulateMedia({ colorScheme: "light" });
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()?.width + "-terang.png",
    animations: "disabled", fullPage: true });
}

test.describe("P76 · tabel pemeriksaan HRD", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")) });

  test("Periksa foto menghapus cari dan filter status sekaligus", async ({ page }, info) => {
    const foto: FotoAbsen = { sumber: "crew", subjek: "p76-foto", tanggal: "2026-12-10", nama: "Crew Foto Uji",
      outlet_id: "01", outlet: "Outlet Uji", bukti: [], masuk: null, pulang: null, status: "ok", atribut: [],
      alasan: null, revisi: null, terkunci: false };
    await rpc(page, "hrd_p48_foto", [foto]);
    await page.goto("/head-office/periksa-foto/");
    const tabel = page.getByRole("table", { name: "Periksa foto" });
    await cariNama(page).fill("pencarian tanpa hasil");
    await expect(tabel.getByText("Tidak ada hasil yang cocok", { exact: true })).toBeVisible();
    await gambar(page, info, "periksa-foto-filter-kosong");
    await reset(page, "Periksa foto").click();
    await expect(cariNama(page)).toHaveValue("");
    await expect(tabel.getByText(foto.nama, { exact: true })).toBeVisible();
  });

  test("Rekap absen menghapus cari dan Outlet serta kembali ke bulan ini", async ({ page }, info) => {
    await page.clock.setFixedTime(new Date("2026-12-13T07:00:00Z"));
    await page.route("**/rest/v1/rpc/hrd_p48_rekap", (route) => {
      const kirim = route.request().postDataJSON();
      return route.fulfill({ json: {
        sampai: "2026-12-13", tertutup: false,
        outlet: [{ id: "02", nama: "Outlet Uji B" }],
        orang: !kirim.p_outlet && kirim.p_bulan === "2026-12-01"
          ? [{ id: "p76-rekap", nama: "Crew Rekap Uji", outlet_id: "02", outlet: "Outlet Uji B", hari: [] }] : [],
      } satisfies RekapAbsen });
    });
    await page.goto("/head-office/rekap-absen/?bulan=2026-11&outlet=02");
    await cariNama(page).fill("pencarian tanpa hasil");
    await expect(reset(page, "Rekap per orang")).toBeVisible();
    await gambar(page, info, "rekap-absen-filter-kosong");
    await reset(page, "Rekap per orang").click();
    await expect(cariNama(page)).toHaveValue("");
    await expect(page.getByRole("combobox", { name: "Outlet", exact: true })).toContainText("Semua Outlet");
    await expect(page.getByRole("table", { name: "Rekap per orang" }).getByText("Crew Rekap Uji")).toBeVisible();
  });
});

for (const { judul, peran, alamat, filter, opsi, jenis, rincian } of [
  { judul: "Verifikasi pengajuan", peran: "hrd", alamat: "/head-office/verifikasi-pengajuan/",
    filter: "Status", opsi: "Ditolak", jenis: "banding", rincian: "lupa_absen" },
  { judul: "Kompensasi", peran: "manager", alamat: "/head-office/kompensasi/",
    filter: "Status Wallet", opsi: "Gagal", jenis: "kompensasi", rincian: "tidak_hadir" },
] as const) {
  test.describe("P76 · " + judul, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran)) });
    test("reset menghapus kata kunci dan filter khusus peran", async ({ page }, info) => {
      const nomor = jenis === "banding" ? "BD-20261210-001" : "KP-20261210-001";
      const id = "p76-" + jenis;
      if (jenis === "kompensasi") {
        await page.route("**/functions/v1/periode-gaji", (r) => r.fulfill({ json: { orang: [], bayar: [] } }));
        await rpc(page, "hrd_p57_baca", { rekening: [], voucher: [], freelance: [], transfer: [] });
        await rpc(page, "hrd_p57_kompensasi", [{ id, nomor, nama: "Crew Penerima Uji", jabatan: "SPV",
          outlet: "Outlet Uji", outlet_id: "01", nominal: 1000, mulai: "2026-12-10",
          dibayar_pada: "2026-12-10T06:00:00Z", biaya_admin: 0, nomor_bayar: nomor,
          status_wallet: "tercatat", lengkap: true, pemulihan: [] }]);
      } else {
        await rpc(page, "hrd_m2_daftar", [{ id, nomor, jenis, rincian, status: "Menunggu HRD", tanggal: "2026-12-10",
          nama: "Crew Pengajuan Uji", nama_penerima: "Crew Penerima Uji", outlet: "Outlet Uji", nominal: 1000, bukti: [] }]);
      }
      await page.goto(alamat);
      const tabel = page.getByRole("table", { name: judul, exact: true });
      await expect(tabel.getByText(nomor, { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Filter " + filter, exact: true }).click();
      await page.getByRole("option", { name: opsi, exact: true }).click();
      await page.keyboard.press("Escape");
      await expect(tabel.getByText(nomor, { exact: true })).toHaveCount(0);
      const cari = page.getByRole("searchbox", { name: "Cari nama atau nomor" });
      await cari.fill("pencarian tanpa hasil");
      await expect(tabel.getByText("Tidak ada hasil yang cocok", { exact: true })).toBeVisible();
      await gambar(page, info, jenis + "-filter-kosong");
      await reset(page, judul).click();
      await expect(cari).toHaveValue("");
      await expect(tabel.getByText(nomor, { exact: true })).toBeVisible();
    });
  });
}
