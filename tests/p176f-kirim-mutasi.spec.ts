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
const fotoUji = {
  name: "bukti.png",
  mimeType: "image/png",
  buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNoWHAAAAOEAeE2qCkcAAAAAElFTkSuQmCC", "base64"),
};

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

  test("Detail mengikat token permintaan ke snapshot muatan saat Void gagal lalu alasan berubah", async ({ page }) => {
    await siapkan(page, "owner", { statusAwal: "Final" });
    const tokenTercatat: Array<{ alasan?: string; permintaan?: string }> = [];
    await page.unroute("**/rest/v1/rpc/outlet_aksi_kirim_mutasi");
    await page.route("**/rest/v1/rpc/outlet_aksi_kirim_mutasi", async (route: Route) => {
      const data = route.request().postDataJSON().data;
      tokenTercatat.push({ alasan: data.alasan, permintaan: data.permintaan });
      if (tokenTercatat.length < 3) {
        return route.fulfill({ status: 400, json: { code: "P0001", message: "Coba lagi." } });
      }
      return route.fulfill({ json: { id, status: "Void", revisi: 2 } });
    });
    await page.goto("/outlet/kirim-mutasi/?id=" + id);
    await expect(page.getByText("KM-01-2612-001")).toBeVisible();

    await klikAksiBawah(page, "Void");
    let dialogVoid = page.getByRole("alertdialog", { name: /Void Kirim Mutasi/ });
    await dialogVoid.getByRole("textbox", { name: "Alasan Void" }).fill("Alasan satu");
    await dialogVoid.getByRole("button", { name: /Void dokumen/ }).click();
    await expect.poll(() => tokenTercatat.length).toBe(1);
    await expect(dialogVoid).toBeHidden();
    await expect(page.getByText("Coba lagi.")).toBeVisible();

    // Ulang muatan sama -> token permintaan sama
    await klikAksiBawah(page, "Void");
    dialogVoid = page.getByRole("alertdialog", { name: /Void Kirim Mutasi/ });
    await dialogVoid.getByRole("textbox", { name: "Alasan Void" }).fill("Alasan satu");
    await dialogVoid.getByRole("button", { name: /Void dokumen/ }).click();
    await expect.poll(() => tokenTercatat.length).toBe(2);
    await expect(dialogVoid).toBeHidden();
    expect(tokenTercatat[1].permintaan).toBe(tokenTercatat[0].permintaan);

    // Ganti alasan -> token permintaan baru
    await klikAksiBawah(page, "Void");
    dialogVoid = page.getByRole("alertdialog", { name: /Void Kirim Mutasi/ });
    await dialogVoid.getByRole("textbox", { name: "Alasan Void" }).fill("Alasan dua");
    await dialogVoid.getByRole("button", { name: /Void dokumen/ }).click();
    await expect.poll(() => tokenTercatat.length).toBe(3);
    await expect(dialogVoid).toBeHidden();
    expect(tokenTercatat[2].permintaan).not.toBe(tokenTercatat[1].permintaan);
  });

  test("Pengantaran barang dan Checkpoint menangani tugas Kirim Mutasi dengan dari_po true serta tautan sesuai peran", async ({ page }) => {
    const akunOwner = "11111111-1111-4111-8111-111111111111";
    const idGagal = "176f0000-0000-4000-8000-000000000009";
    const idCp = "176f0000-0000-4000-8000-000000000010";
    const hariIni = "2026-12-30";
    const panggilan: Record<string, Record<string, unknown>> = {};
    let statusUtama: "Menunggu" | "Dalam perjalanan" | "Diserahkan" = "Menunggu";

    await page.addInitScript(() => {
      localStorage.setItem("ssn-theme", "light");
      navigator.geolocation.getCurrentPosition = (sukses) => {
        sukses({
          coords: { latitude: -6.2, longitude: 106.8, accuracy: 10, altitude: null, altitudeAccuracy: null, heading: null, speed: null, toJSON: () => ({}) },
          timestamp: Date.now(),
          toJSON: () => ({}),
        });
      };
    });

    let peranAktif: "owner" | "logistik" = "owner";
    await page.route("**/auth/v1/user", (route) => route.fulfill({ json: { id: akunOwner, user_metadata: { full_name: "Akun Uji" } } }));
    await page.route("**/storage/v1/object/**", (route) => route.fulfill({ json: { Key: "hrd-logistik/uji.jpg" } }));
    await page.route("**/rest/v1/rpc/**", (route) => {
      const nama = new URL(route.request().url()).pathname.split("/").at(-1) ?? "";
      const body = (route.request().postDataJSON() ?? {}) as { data?: Record<string, unknown> };
      const payload = body.data ?? {};
      if (nama === "peran_saya") return route.fulfill({ json: peranAktif });
      if (nama === "hrd_team_outlet" || nama === "hrd_boleh_ajukan_kompensasi") return route.fulfill({ json: false });
      if (nama === "hrd_pengumuman_jumlah") return route.fulfill({ json: 0 });
      if (nama === "hrd_pengumuman" || nama === "hrd_tim_hari_ini" || nama === "hrd_m2_daftar") return route.fulfill({ json: [] });
      if (nama === "hrd_pemberitahuan") return route.fulfill({ json: { pesan: [], belum: 0 } });
      if (nama === "hrd_onboarding_saya") return route.fulfill({ json: null });
      if (nama === "hrd_daftar_ambil") {
        return route.fulfill({
          json: {
            hari_ini: hariIni,
            peran: peranAktif,
            akun_id: akunOwner,
            koreksi: peranAktif === "owner",
            lapor: true,
            konfirmasi: peranAktif === "owner",
            daftar: [
              {
                id,
                faktur_id: null,
                po_id: null,
                po_outlet_id: null,
                kirim_mutasi_id: id,
                nomor: "KM-01-2612-001",
                jenis: "Mutasi",
                tanggal: "2026-12-31",
                mode: "otomatis",
                tertunda_dari: null,
                versi_alur: 2,
                boleh_jadwal_ulang: statusUtama === "Menunggu" && peranAktif === "owner",
                tujuan: "02",
                antar_ke: "Outlet Uji Dua",
                alamat: null,
                catatan: "Kirim Mutasi KM-01-2612-001",
                supplier: "Outlet Uji Satu",
                status: statusUtama,
                status_sistem: statusUtama,
                barang: [{ nama: bahan1.nama, jumlah: 2, satuan: "kg", sku: bahan1.sku }],
                boleh_koreksi: true,
                boleh_lapor: statusUtama === "Menunggu",
                boleh_lapor_gagal: statusUtama === "Menunggu",
                boleh_serah: statusUtama === "Dalam perjalanan",
                boleh_konfirmasi: false,
                hasil: statusUtama === "Menunggu" ? null : "Sudah diambil",
                alasan: null,
                keterangan: null,
                dilaporkan_oleh: statusUtama === "Menunggu" ? null : akunOwner,
                nama_lapor: statusUtama === "Menunggu" ? null : "Akun Uji",
                peran_lapor: statusUtama === "Menunggu" ? null : peranAktif,
                dilaporkan_pada: statusUtama === "Menunggu" ? null : "2026-12-30T02:00:00Z",
                di_luar_jadwal: false,
                foto: statusUtama === "Menunggu" ? null : "hrd-logistik/uji.jpg",
                lintang: -6.2,
                bujur: 106.8,
                alasan_koreksi: null,
                alasan_lokasi: null,
                checkpoint_id: null,
                foto_serah: null,
                lintang_serah: null,
                bujur_serah: null,
                alasan_lokasi_serah: null,
                keterangan_serah: null,
                diserahkan_oleh: null,
                nama_serah: null,
                peran_serah: null,
                diserahkan_pada: null,
                alasan_belum_serah: null,
                tanpa_bukti_serah: false,
                perlu_dicek: false,
                riwayat: [],
              },
              {
                id: idGagal,
                faktur_id: null,
                po_id: null,
                po_outlet_id: null,
                kirim_mutasi_id: idGagal,
                nomor: "KM-01-2612-002",
                jenis: "Mutasi",
                tanggal: "2026-12-31",
                mode: "otomatis",
                tertunda_dari: null,
                versi_alur: 2,
                boleh_jadwal_ulang: false,
                tujuan: "02",
                antar_ke: "Outlet Uji Dua",
                alamat: null,
                catatan: "Kirim Mutasi KM-01-2612-002",
                supplier: "Outlet Uji Satu",
                status: "Menunggu konfirmasi",
                status_sistem: "Menunggu konfirmasi",
                barang: [{ nama: bahan2.nama, jumlah: 1, satuan: "botol", sku: bahan2.sku }],
                boleh_koreksi: true,
                boleh_lapor: false,
                boleh_lapor_gagal: false,
                boleh_serah: false,
                boleh_konfirmasi: true,
                hasil: "Tidak bisa diambil",
                alasan: "Barang belum siap",
                keterangan: "Belum siap",
                dilaporkan_oleh: "22222222-2222-4222-8222-222222222222",
                nama_lapor: "Tim Logistik",
                peran_lapor: "logistik",
                dilaporkan_pada: "2026-12-30T01:00:00Z",
                di_luar_jadwal: false,
                foto: null,
                lintang: -6.2,
                bujur: 106.8,
                alasan_koreksi: null,
                alasan_lokasi: null,
                checkpoint_id: null,
                foto_serah: null,
                lintang_serah: null,
                bujur_serah: null,
                alasan_lokasi_serah: null,
                keterangan_serah: null,
                diserahkan_oleh: null,
                nama_serah: null,
                peran_serah: null,
                diserahkan_pada: null,
                alasan_belum_serah: null,
                tanpa_bukti_serah: false,
                perlu_dicek: false,
                riwayat: [],
              },
            ],
          },
        });
      }
      if (nama === "hrd_lapor_ambil") {
        panggilan.lapor = payload;
        statusUtama = "Dalam perjalanan";
        return route.fulfill({ json: "Dalam perjalanan" });
      }
      if (nama === "hrd_serah_ambil") {
        panggilan.serah = payload;
        statusUtama = "Diserahkan";
        return route.fulfill({ json: "Diserahkan" });
      }
      if (nama === "hrd_konfirmasi_ambil") {
        panggilan.konfirmasi = payload;
        return route.fulfill({ json: "Dikecualikan" });
      }
      if (nama === "hrd_koreksi_ambil") {
        panggilan.koreksi = payload;
        return route.fulfill({ json: "Dibatalkan" });
      }
      if (nama === "hrd_checkpoint_hari") {
        return route.fulfill({
          json: {
            sekarang: "2026-12-30T03:00:00Z",
            tanggal: hariIni,
            boleh_catat: true,
            rute: { outlet: ["02"], tiba: ["17:00"] },
            lokasi: [{ id: "02", nama: "Outlet Uji Dua", lintang: -6.2, bujur: 106.8, radius_meter: 100 }],
            catatan: [{ id: idCp, jenis: "Tiba", outlet_id: "02", waktu: "2026-12-30T02:30:00Z", urutan: 1, batas: "17:00", status: "Tepat", status_waktu: "Tepat" }],
            dokumen_jalan: [],
          },
        });
      }
      if (nama === "hrd_detail_checkpoint") {
        return route.fulfill({
          json: {
            waktu: "2026-12-30T02:30:00Z",
            batas: "17:00",
            status: "Tepat",
            offline: false,
            pencatat: "Tim Logistik",
            peran: "logistik",
            dokumen: [
              { id, nomor: "KM-01-2612-001", po_id: null, po_outlet_id: null, kirim_mutasi_id: id, faktur_id: null, supplier: "Outlet Uji Satu", status: "Diserahkan", tanpa_bukti_serah: false },
            ],
          },
        });
      }
      return route.fulfill({ json: {} });
    });

    // 1. Pengantaran Barang sebagai Owner: tampilDiCatat, tautan Buka Kirim Mutasi & Jadwalkan ulang, dan 4 aksi RPC dengan dari_po: true
    await page.goto("/head-office/pengantaran-barang/");
    const tabelCatat = page.getByRole("table", { name: "Tugas pengantaran terbuka", exact: true });
    await expect(tabelCatat.getByText("KM-01-2612-001")).toBeVisible();
    await expect(tabelCatat.getByText("KM-01-2612-002")).toBeVisible();

    await page.getByRole("button", { name: "Aksi KM-01-2612-001", exact: true }).click();
    await expect(page.getByRole("menuitem", { name: "Jadwalkan ulang", exact: true })).toHaveAttribute("href", "/outlet/kirim-mutasi/?id=" + id);
    await page.getByRole("menuitem", { name: "Lihat rincian", exact: true }).click();

    const rincian = page.getByRole("dialog", { name: "Rincian · KM-01-2612-001", exact: true });
    await expect(rincian.getByText(/Mutasi · Outlet Uji Satu ke Outlet Uji Dua/)).toBeVisible();
    await expect(rincian.getByRole("link", { name: "Buka Kirim Mutasi", exact: true })).toHaveAttribute("href", "/outlet/kirim-mutasi/?id=" + id);
    await expect(rincian.getByRole("link", { name: "Jadwalkan ulang", exact: true })).toHaveAttribute("href", "/outlet/kirim-mutasi/?id=" + id);

    // Aksi 1: Sudah diambil -> hrd_lapor_ambil (dari_po: true)
    await rincian.getByRole("button", { name: "Sudah diambil", exact: true }).click();
    const popupAmbil = page.getByRole("dialog", { name: "Sudah diambil · KM-01-2612-001", exact: true });
    await popupAmbil.getByRole("checkbox").check();
    await popupAmbil.getByLabel("Foto barang", { exact: true }).setInputFiles(fotoUji);
    await popupAmbil.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect.poll(() => panggilan.lapor).toMatchObject({ id, dari_po: true, hasil: "Sudah diambil" });

    // Aksi 2: Sudah diserahkan -> hrd_serah_ambil (dari_po: true)
    await page.getByRole("button", { name: "Aksi KM-01-2612-001", exact: true }).click();
    await page.getByRole("menuitem", { name: "Lihat rincian", exact: true }).click();
    await page.getByRole("dialog", { name: "Rincian · KM-01-2612-001", exact: true }).getByRole("button", { name: "Sudah diserahkan", exact: true }).click();
    const popupSerah = page.getByRole("dialog", { name: "Sudah diserahkan · KM-01-2612-001", exact: true });
    await popupSerah.getByLabel("Foto serah", { exact: true }).setInputFiles(fotoUji);
    await popupSerah.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect.poll(() => panggilan.serah).toMatchObject({ id, dari_po: true });

    // Aksi 3: Konfirmasi Tidak bisa diambil -> hrd_konfirmasi_ambil (dari_po: true)
    await page.getByRole("button", { name: "Aksi KM-01-2612-002", exact: true }).click();
    await page.getByRole("menuitem", { name: "Konfirmasi Tidak bisa diambil", exact: true }).click();
    const popupKonf = page.getByRole("dialog", { name: "Konfirmasi Tidak bisa diambil · KM-01-2612-002", exact: true });
    await popupKonf.getByRole("button", { name: "Terima", exact: true }).click();
    await expect.poll(() => panggilan.konfirmasi).toMatchObject({ id: idGagal, dari_po: true, keputusan: "Terima" });

    // Aksi 4: Koreksi di tab Pantau -> hrd_koreksi_ambil (dari_po: true)
    await page.getByRole("tab", { name: "Pantau", exact: true }).click();
    await page.getByRole("button", { name: "Aksi KM-01-2612-002", exact: true }).click();
    await page.getByRole("menuitem", { name: "Koreksi", exact: true }).click();
    const popupKoreksi = page.getByRole("dialog", { name: "Koreksi · KM-01-2612-002", exact: true });
    await popupKoreksi.getByRole("combobox", { name: "Status akhir", exact: true }).click();
    await page.getByRole("option", { name: "Dibatalkan", exact: true }).click();
    await popupKoreksi.getByLabel("Alasan koreksi (wajib)", { exact: true }).fill("Koreksi uji mutasi");
    await popupKoreksi.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect.poll(() => panggilan.koreksi).toMatchObject({ id: idGagal, dari_po: true, koreksi: "Dibatalkan" });

    // 2. Checkpoint sebagai Owner: DialogTujuan menampilkan tautan Buka Kirim Mutasi
    await page.goto("/head-office/checkpoint/");
    await page.getByRole("button", { name: "02-Outlet Uji Dua", exact: true }).click();
    const dialogCp = page.getByRole("dialog");
    await expect(dialogCp.getByRole("link", { name: "Buka Kirim Mutasi", exact: true })).toHaveAttribute("href", "/outlet/kirim-mutasi/?id=" + id);

    // 3. Logistik tidak melihat tautan Buka Kirim Mutasi di Pengantaran maupun Checkpoint
    peranAktif = "logistik";
    await page.goto("/head-office/pengantaran-barang/");
    await page.getByRole("button", { name: "Aksi KM-01-2612-002", exact: true }).click();
    await page.getByRole("menuitem", { name: "Lihat rincian", exact: true }).click();
    await expect(page.getByRole("dialog").getByRole("link", { name: "Buka Kirim Mutasi", exact: true })).toHaveCount(0);

    await page.goto("/head-office/checkpoint/");
    await page.getByRole("button", { name: "02-Outlet Uji Dua", exact: true }).click();
    await expect(page.getByRole("dialog").getByText("KM-01-2612-001")).toBeVisible();
    await expect(page.getByRole("dialog").getByRole("link", { name: "Buka Kirim Mutasi", exact: true })).toHaveCount(0);
  });
});
