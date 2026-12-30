import { expect, test, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { storageUji } from "./local-auth.mjs";

const id = "176g0000-0000-4000-0000-000000000001";
const kirimId = "176g0000-0000-4000-0000-000000000002";
const barisId = "176g0000-0000-4000-0000-000000000003";
const asal = { id: "01", nama: "Outlet Uji Satu", status: "Buka" };
const tujuan = { id: "02", nama: "Outlet Uji Dua", status: "Buka" };
const baris = [{ id: barisId, kirim_baris_id: barisId, bahan_id: "176g0000-0000-0000-0000-000000000004", nama: "Tepung Sintetis", sku: "P176G-BHN", satuan_id: "176g0000-0000-0000-0000-000000000005", satuan: "kg", konversi: 1, qty: 2, qty_dasar: 2, harga_modal: null }];

async function siapkan(page: Page, peran: "owner" | "finance" | "crew") {
  await page.addInitScript(() => { localStorage.setItem("ssn-theme", "light"); localStorage.setItem("ssn-outlet-aktif", "semua"); });
  await page.route("**/auth/v1/user", (route) => route.fulfill({ json: { id: "p176g-" + peran, user_metadata: { full_name: "Akun Uji" } } }));
  const json = (nama: string, data: unknown) => page.route("**/rest/v1/rpc/" + nama, (route) => route.fulfill({ json: data }));
  await json("peran_saya", peran); await json("hrd_team_outlet", peran === "crew"); await json("hrd_boleh_ajukan_kompensasi", false);
  await json("hrd_pengumuman_jumlah", 0); await json("hrd_pengumuman", []); await json("hrd_onboarding_saya", null); await json("hrd_tim_hari_ini", []); await json("hrd_m2_daftar", []);
  await json("hrd_data_diri", { id: "p176g-" + peran, nama_lengkap: "Akun Uji", outlet_id: tujuan.id, outlet: tujuan.nama });
  await json("outlet_pilihan", { mode: peran === "crew" ? "terkunci" : "semua", outlet_id: peran === "crew" ? tujuan.id : null, pilihan: [asal, tujuan] });
  await json("outlet_daftar_terima_mutasi", { total: 1, daftar: [{ id, nomor: "TM-02-2612-001", kirim_id: kirimId, kirim_nomor: "KM-01-2612-001", asal_id: asal.id, tujuan_id: tujuan.id, tanggal: "2026-12-30", status: "Draf", catatan: "", revisi: 1, asal_nama: asal.nama, tujuan_nama: tujuan.nama, barang: [baris[0].nama], total_barang: 0 }] });
  await json("outlet_opsi_terima_mutasi", { tujuan: [tujuan], kiriman: [{ id: kirimId, nomor: "KM-01-2612-001", asal_id: asal.id, asal_nama: asal.nama, tujuan_id: tujuan.id, tujuan_nama: tujuan.nama, tanggal: "2026-12-30", baris }] });
  await json("outlet_detail_terima_mutasi", { id, nomor: "TM-02-2612-001", kirim_id: kirimId, kirim_nomor: "KM-01-2612-001", asal_id: asal.id, tujuan_id: tujuan.id, tanggal: "2026-12-30", tanggal_kirim: "2026-12-29", status: "Draf", catatan: "", revisi: 1, asal_nama: asal.nama, tujuan_nama: tujuan.nama, tugas: { id: kirimId, status: "Menunggu" }, sisa: null, baris, riwayat: [] });
  await page.route("**/rest/v1/rpc/outlet_simpan_terima_mutasi", (route) => route.fulfill({ json: { id, nomor: "TM-02-2612-001", status: route.request().postDataJSON().data.final ? "Final" : "Draf", revisi: 2 } }));
}

test.describe("P176-G Terima Mutasi Outlet", () => {
  test.use({ storageState: async ({}, pakai) => pakai(storageUji({ user: { id: "p176g-owner", user_metadata: { full_name: "Akun Uji" } }, access_token: "p176g-token", refresh_token: "p176g-refresh", expires_at: 4100000000 })) });

  test("Crew dapat membuat dan menyimpan Final di outlet tujuan", async ({ page }) => {
    await siapkan(page, "crew");
    await page.goto("/outlet/terima-mutasi/");
    await expect(page.getByRole("heading", { name: "Terima Mutasi", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Buat dokumen", exact: true }).click();
    await page.getByRole("combobox", { name: "Nomor Mutasi", exact: true }).click();
    await page.getByRole("option", { name: /KM-01-2612-001/ }).click();
    await page.getByRole("textbox", { name: "Jumlah diterima Tepung Sintetis", exact: true }).fill("1");
    await page.getByRole("button", { name: "Simpan Final", exact: true }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Ya, simpan", exact: true }).click();
    await expect(page.getByText("Terima Mutasi Final tersimpan.")).toBeVisible();
  });

  test("Finance hanya melihat", async ({ page }) => {
    await siapkan(page, "finance"); await page.goto("/outlet/terima-mutasi/");
    await expect(page.getByRole("heading", { name: "Terima Mutasi", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Buat dokumen", exact: true })).toHaveCount(0);
  });

  test("Crew tidak mendapat tombol tutup sisa", async ({ page }) => {
    await siapkan(page, "crew"); await page.goto("/outlet/terima-mutasi/?id=" + id);
    await expect(page.getByRole("button", { name: /Tutup sisa/ })).toHaveCount(0);
  });

  test("Bukti tampilan terang dan gelap", async ({ page }) => {
    test.skip(!process.env.P176G_GAMBAR, "Bukti screenshot dinyalakan saat QA lokal.");
    await siapkan(page, "owner"); await page.goto("/outlet/terima-mutasi/");
    await mkdir("docs/modul/outlet/qa-screenshot/p176-g", { recursive: true });
    for (const tema of ["terang", "gelap"] as const) {
      await page.locator("html").evaluate((el, gelap) => el.classList.toggle("dark", gelap), tema === "gelap");
      await page.screenshot({ path: `docs/modul/outlet/qa-screenshot/p176-g/daftar-${page.viewportSize()!.width}-${tema}.png`, animations: "disabled" });
    }
  });
});
