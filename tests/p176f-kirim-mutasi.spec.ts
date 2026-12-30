import { expect, test, type Page, type Route } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { storageUji } from "./local-auth.mjs";

const id = "176f0000-0000-4000-8000-000000000001";
const bahanId = "176f0000-0000-4000-8000-000000000002";
const unitId = "176f0000-0000-4000-8000-000000000003";
const bahan2Id = "176f0000-0000-4000-8000-000000000004";
const unit2Id = "176f0000-0000-4000-8000-000000000005";

const asal = { id: "01", nama: "Outlet Uji Satu", status: "Buka" };
const tujuan = { id: "02", nama: "Outlet Uji Dua", status: "Belum lengkap" };
const bahan1 = { id: bahanId, nama: "Tepung Sintetis", sku: "P176F-BHN", saldo: 10, harga_modal: null,
  satuan: [{ id: unitId, nama: "kg", faktor: 1 }] };
const bahan2 = { id: bahan2Id, nama: "Minyak Sintetis", sku: "P176F-BHN2", saldo: 8, harga_modal: 15000,
  satuan: [{ id: unit2Id, nama: "botol", faktor: 1 }] };

function buatDok(status: "Draf" | "Final" | "Void", revisi = 1, tambahKedua = false) {
  const baris = [
    { id: "baris-1", bahan_id: bahanId, nama: bahan1.nama, sku: bahan1.sku, satuan_id: unitId, satuan: "kg", konversi: 1, qty: 2, qty_dasar: 2, harga_modal: null },
    ...(tambahKedua ? [{ id: "baris-2", bahan_id: bahan2Id, nama: bahan2.nama, sku: bahan2.sku, satuan_id: unit2Id, satuan: "botol", konversi: 1, qty: 1, qty_dasar: 1, harga_modal: 15000 }] : []),
  ];
  return {
    id, nomor: "KM-01-2612-001", asal_id: asal.id, tujuan_id: tujuan.id, tanggal: "2026-12-30",
    status, catatan: "Catatan uji P176-F", revisi, asal_nama: asal.nama, tujuan_nama: tujuan.nama,
    total_barang: baris.length, barang: baris.map((b) => b.nama), status_tugas: status === "Final" ? "Menunggu" : null,
    baris, tugas: status === "Final" ? { id, status: "Menunggu" } : null, riwayat: [],
  };
}

async function siapkan(page: Page, peran: "owner" | "finance" | "crew", opts?: { statusAwal?: "Draf" | "Final" | "Void"; banyakBaris?: boolean }) {
  await page.addInitScript(() => {
    localStorage.setItem("ssn-theme", "light");
    localStorage.setItem("ssn-outlet-aktif", "semua");
  });
  const pilihan = [asal, tujuan];
  const state = {
    status: (opts?.statusAwal ?? (peran === "finance" ? "Final" : "Draf")) as "Draf" | "Final" | "Void",
    revisi: 1,
    tambahKedua: false,
    halamanDipinta: [] as Array<{ halaman: number; ukuran: number }>,
    simpanTerakhir: null as Record<string, unknown> | null,
    aksiTerakhir: null as Record<string, unknown> | null,
    daftarDipanggil: 0,
    cetakDipanggil: 0,
  };
  await page.route("**/auth/v1/user", (route) => route.fulfill({ json: { id: "p176f-" + peran, user_metadata: { full_name: "Akun Uji" } } }));
  const json = (nama: string, data: unknown) => page.route("**/rest/v1/rpc/" + nama, (r) => r.fulfill({ json: data }));
  await json("peran_saya", peran);
  await json("hrd_team_outlet", false);
  await json("hrd_boleh_ajukan_kompensasi", false);
  await json("hrd_pengumuman_jumlah", 0);
  await json("hrd_pengumuman", []);
  await json("hrd_data_diri", { id: "p176f-" + peran, nama_lengkap: "Akun Uji", outlet_id: asal.id, outlet: asal.nama });
  await json("hrd_onboarding_saya", null);
  await json("hrd_tim_hari_ini", []);
  await json("hrd_m2_daftar", []);
  await json("hrd_absen_hari", { sekarang: "2026-12-30T03:00:00Z", tanggal: "2026-12-30", id: "p176f-" + peran,
    nama: "Akun Uji", outlet: asal.nama, outlet_id: asal.id, jam_kerja: null, titik: null, libur: false, masuk: null, pulang: null, pengumuman: 0, teman: [] });
  await json("outlet_pilihan", { mode: "semua", outlet_id: null, pilihan });
  await page.route("**/rest/v1/rpc/outlet_daftar_kirim_mutasi", (route) => {
    state.daftarDipanggil += 1;
    const req = route.request().postDataJSON()?.data ?? {};
    const halaman = Number(req.halaman ?? 1);
    const ukuran = Number(req.ukuran ?? 25);
    state.halamanDipinta.push({ halaman, ukuran });
    if (opts?.banyakBaris) {
      const total = 30;
      const mulai = (halaman - 1) * ukuran;
      const jumlah = Math.max(0, Math.min(ukuran, total - mulai));
      const daftar = Array.from({ length: jumlah }, (_, i) => ({
        ...buatDok(state.status, state.revisi, state.tambahKedua),
        id: mulai + i === 0 ? id : `176f0000-0000-4000-8000-0000000001${String(mulai + i).padStart(2, "0")}`,
        nomor: `KM-01-2612-${String(mulai + i + 1).padStart(3, "0")}`,
      }));
      return route.fulfill({ json: { total, daftar } });
    }
    return route.fulfill({ json: { total: 1, daftar: [buatDok(state.status, state.revisi, state.tambahKedua)] } });
  });
  await page.route("**/rest/v1/rpc/outlet_opsi_kirim_mutasi", (route) => {
    const req = route.request().postDataJSON()?.data ?? {};
    const asalDipilih = req.asal_id || "";
    const tujuanDipilih = req.tujuan_id || "";
    const tujuanOpsi = asalDipilih ? pilihan.filter((o) => o.id !== asalDipilih) : pilihan;
    const barang = asalDipilih && tujuanDipilih ? [bahan1, bahan2] : [];
    return route.fulfill({ json: { asal: pilihan, tujuan: tujuanOpsi, barang } });
  });
  await page.route("**/rest/v1/rpc/outlet_detail_kirim_mutasi", (route) =>
    route.fulfill({ json: buatDok(state.status, state.revisi, state.tambahKedua) }));
  await page.route("**/rest/v1/rpc/outlet_cetak_kirim_mutasi", (route) => {
    state.cetakDipanggil += 1;
    return route.fulfill({ json: buatDok(state.status, state.revisi, state.tambahKedua) });
  });
  await page.route("**/rest/v1/rpc/outlet_simpan_kirim_mutasi", async (route) => {
    const data = route.request().postDataJSON().data;
    state.simpanTerakhir = data;
    state.status = data.final ? "Final" : "Draf";
    state.revisi += 1;
    state.tambahKedua = Array.isArray(data.baris) && data.baris.some((b: { bahan_id: string }) => b.bahan_id === bahan2Id);
    await route.fulfill({ json: { id, nomor: "KM-01-2612-001", status: state.status, revisi: state.revisi } });
  });
  await page.route("**/rest/v1/rpc/outlet_aksi_kirim_mutasi", async (route) => {
    const data = route.request().postDataJSON().data;
    state.aksiTerakhir = data;
    state.status = data.aksi === "hapus" ? "Draf" : "Void";
    state.revisi += 1;
    await route.fulfill({ json: { id, status: state.status, revisi: state.revisi } });
  });
  return state;
}

async function klikAksiBawah(page: Page, nama: string) {
  const bilah = page.getByRole("group", { name: "Tombol bawah" }).or(page.locator("[aria-label='Tombol bawah']"));
  await expect(bilah.first()).toBeVisible();
  const langsung = page.getByRole("button", { name: nama, exact: true });
  if (await langsung.count()) {
    await langsung.first().click();
    return;
  }
  await page.getByRole("button", { name: "Lainnya", exact: true }).click();
  await page.getByRole("menuitem", { name: nama, exact: true }).click();
}

async function bukti(page: Page, nama: string) {
  if (!process.env.P176F_GAMBAR || !test.info().project.name.startsWith("chromium")) return;
  const dir = "docs/modul/outlet/qa-screenshot/p176-f";
  await mkdir(dir, { recursive: true });
  await page.screenshot({ path: dir + "/" + nama + "-" + page.viewportSize()!.width + ".png", animations: "disabled" });
}

test.describe("P176-F Kirim Mutasi", () => {
  test.use({ storageState: async ({}, pakai) => pakai(storageUji({
    user: { id: "p176f-owner", user_metadata: { full_name: "Akun Uji" } },
    access_token: "eyJhbGciOiJub25lIn0.eyJleHAiOjQxMDAwMDAwMDAsInN1YiI6InAxNzZmLW93bmVyIn0.uji",
    refresh_token: "p176f-sesi",
    expires_at: 4100000000,
  })) });

  test("Owner: pagination server, buat dari Semua Outlet, Draf, ubah+tambah/hapus barang, Final, cetak, Void, dan screenshot", async ({ page }) => {
    const state = await siapkan(page, "owner", { banyakBaris: true });
    await page.goto("/outlet/kirim-mutasi/");
    await expect(page.getByRole("heading", { name: "Kirim Mutasi", exact: true })).toBeVisible();
    await expect(page.getByText("KM-01-2612-001")).toBeVisible();
    await bukti(page, "owner-daftar-terang");
    await page.locator("html").evaluate((el) => el.classList.add("dark"));
    await bukti(page, "owner-daftar-gelap");
    await page.locator("html").evaluate((el) => el.classList.remove("dark"));

    // Pagination server sungguhan (halaman 2)
    await page.getByRole("button", { name: "Halaman berikutnya", exact: true }).click();
    await expect.poll(() => state.halamanDipinta.some((h) => h.halaman === 2 && h.ukuran === 25)).toBe(true);
    await expect(page.getByText("KM-01-2612-026")).toBeVisible();

    // Buat dokumen dari Semua Outlet -> ganti Asal ikut mengubah navbar -> pilih Tujuan -> tambah barang -> Simpan Draf
    await page.getByRole("button", { name: "Buat dokumen", exact: true }).click();
    await page.getByRole("combobox", { name: "Outlet asal", exact: true }).click();
    await page.getByRole("option", { name: "01 Outlet Uji Satu", exact: true }).click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem("ssn-outlet-aktif"))).toBe("01");
    await expect(page.getByRole("combobox", { name: "Pilih outlet", exact: true })).toContainText("01 Outlet Uji Satu");

    await page.getByRole("combobox", { name: "Outlet tujuan", exact: true }).click();
    await page.getByRole("option", { name: "02 Outlet Uji Dua", exact: true }).click();
    await expect(page.getByRole("combobox", { name: "Outlet tujuan", exact: true })).toContainText("02 Outlet Uji Dua");

    await page.getByRole("combobox", { name: "Tambah barang", exact: true }).click();
    await page.getByRole("option", { name: /Tepung Sintetis/ }).click();
    await page.getByRole("textbox", { name: "Jumlah Tepung Sintetis", exact: true }).fill("2");
    await klikAksiBawah(page, "Simpan Draf");
    await expect.poll(() => state.simpanTerakhir?.final).toBe(false);
    await expect(page.getByText("KM-01-2612-001")).toBeVisible();

    // Ubah Draf: Asal terkunci, pemilih outlet atas ditahan, tambah & hapus barang berjalan
    await klikAksiBawah(page, "Ubah");
    await expect(page.getByRole("combobox", { name: "Outlet asal", exact: true })).toBeDisabled();
    await expect(page.getByRole("combobox", { name: "Pilih outlet", exact: true })).toBeDisabled();

    await page.getByRole("combobox", { name: "Tambah barang", exact: true }).click();
    await page.getByRole("option", { name: /Minyak Sintetis/ }).click();
    await expect(page.getByRole("textbox", { name: "Jumlah Minyak Sintetis", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Hapus Minyak Sintetis", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Jumlah Minyak Sintetis", exact: true })).toHaveCount(0);

    await page.getByRole("combobox", { name: "Tambah barang", exact: true }).click();
    await page.getByRole("option", { name: /Minyak Sintetis/ }).click();
    await page.getByRole("textbox", { name: "Jumlah Minyak Sintetis", exact: true }).fill("1");
    await klikAksiBawah(page, "Simpan Draf");
    await expect.poll(() => Array.isArray(state.simpanTerakhir?.baris) ? state.simpanTerakhir.baris.length : 0).toBe(2);
    await expect(page.getByRole("combobox", { name: "Pilih outlet", exact: true })).toBeEnabled();

    // Final lewat AlertDialog bersama
    await klikAksiBawah(page, "Simpan Final");
    await klikAksiBawah(page, "Simpan Final");
    const alertFinal = page.getByRole("alertdialog");
    await expect(alertFinal).toContainText("Simpan final?");
    await alertFinal.getByRole("button", { name: "Ya, simpan", exact: true }).click();
    await expect.poll(() => state.simpanTerakhir?.final).toBe(true);
    await expect(page.getByText("Pengantaran: Menunggu")).toBeVisible();
    await bukti(page, "owner-final-terang");
    await page.locator("html").evaluate((el) => el.classList.add("dark"));
    await bukti(page, "owner-final-gelap");
    await page.locator("html").evaluate((el) => el.classList.remove("dark"));

    // Cetak: kop Seblak Ngambek & tunggu data siap sebelum window.print
    await page.evaluate(() => {
      (window as unknown as { __cetakDipanggil?: number }).__cetakDipanggil = 0;
      window.print = () => { (window as unknown as { __cetakDipanggil?: number }).__cetakDipanggil = ((window as unknown as { __cetakDipanggil?: number }).__cetakDipanggil ?? 0) + 1; };
    });
    await page.getByRole("button", { name: "Cetak", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Cetak Kirim Mutasi" })).toContainText("KM-01-2612-001");
    await expect(page.locator(".kirim-mutasi-cetak")).toContainText("Seblak Ngambek");
    await page.getByRole("button", { name: "Ya, Lanjutkan", exact: true }).click();
    await expect.poll(() => state.cetakDipanggil).toBeGreaterThanOrEqual(1);
    await expect.poll(() => page.evaluate(() => (window as unknown as { __cetakDipanggil?: number }).__cetakDipanggil ?? 0)).toBe(1);

    // Void
    await klikAksiBawah(page, "Void");
    const dialogVoid = page.getByRole("alertdialog", { name: /Void Kirim Mutasi/ });
    await dialogVoid.getByRole("textbox", { name: "Alasan Void" }).fill("Koreksi uji");
    await dialogVoid.getByRole("button", { name: /Void dokumen/ }).click();
    await expect.poll(() => state.aksiTerakhir?.aksi).toBe("void");
    await bukti(page, "owner-void-terang");
    await page.locator("html").evaluate((el) => el.classList.add("dark"));
    await bukti(page, "owner-void-gelap");
  });

  test("Owner dapat menghapus Draf dan kembali ke daftar", async ({ page }) => {
    const state = await siapkan(page, "owner", { statusAwal: "Draf" });
    await page.goto("/outlet/kirim-mutasi/?id=" + id);
    await expect(page.getByText("KM-01-2612-001")).toBeVisible();
    await klikAksiBawah(page, "Hapus Draf");
    const dialogHapus = page.getByRole("alertdialog", { name: /Hapus draf Kirim Mutasi/i });
    await dialogHapus.getByRole("button", { name: /Hapus/i }).click();
    await expect.poll(() => state.aksiTerakhir?.aksi).toBe("hapus");
    await expect(page.getByText("Draf dihapus.")).toBeVisible();
  });

  test("Finance baca dan cetak saja, Crew ditolak dari menu dan rute langsung", async ({ page }) => {
    await siapkan(page, "finance");
    await page.goto("/outlet/kirim-mutasi/");
    await expect(page.getByRole("heading", { name: "Kirim Mutasi", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Buat dokumen", exact: true })).toHaveCount(0);
    await page.goto("/outlet/kirim-mutasi/?id=" + id);
    await expect(page.getByRole("button", { name: "Cetak", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Void", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Ubah", exact: true })).toHaveCount(0);

    const crewState = await siapkan(page, "crew");
    await page.goto("/outlet/kirim-mutasi/");
    await expect(page.getByRole("heading", { name: "Kirim Mutasi", exact: true })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Kirim Mutasi", exact: true })).toHaveCount(0);
    expect(crewState.daftarDipanggil).toBe(0);
  });

  test("Galat server per baris mempertahankan isian dan menunjuk barangnya", async ({ page }) => {
    await siapkan(page, "owner", { statusAwal: "Draf" });
    await page.unroute("**/rest/v1/rpc/outlet_simpan_kirim_mutasi");
    await page.route("**/rest/v1/rpc/outlet_simpan_kirim_mutasi", (route: Route) => route.fulfill({
      status: 400,
      json: { code: "P0001", message: "Periksa barang yang ditandai.", details: JSON.stringify([{ bahan_id: bahanId, pesan: "Saldo tidak cukup." }]) },
    }));
    await page.goto("/outlet/kirim-mutasi/?id=" + id);
    await expect(page.getByText("KM-01-2612-001")).toBeVisible();
    await klikAksiBawah(page, "Ubah");
    await page.getByRole("textbox", { name: "Jumlah Tepung Sintetis", exact: true }).fill("2");
    await klikAksiBawah(page, "Simpan Draf");
    await expect(page.getByRole("alert").filter({ hasText: "Saldo tidak cukup." })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Jumlah Tepung Sintetis", exact: true })).toHaveValue("2");
  });
});
