import { randomUUID } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import ts from "typescript";
import { expect, test, type Page } from "@playwright/test";
import type { PeriodeGajiTersaji } from "../packages/domain/src/hrd/rekap-gaji";
import type { DataJadwal } from "../apps/web/app/head-office/jadwal/data";
import type { DataBerkah } from "../apps/web/app/head-office/seblak-berkah/data";
import { sesiUji, storagePeran } from "./local-auth.mjs";
import { aksesProduksi } from "./fixture-produksi-db";
import { ukurBilah } from "./p14z-bilah";

const akar = "apps/web/app";
const halaman = readdirSync(akar, { recursive: true }).filter((nama) => nama.endsWith("/page.tsx"));
const jalur = (berkas: string) => "/" + berkas.replace(/page\.tsx$/, "");
function punyaBilah(berkas: string, tanda = new Set<string>()): boolean {
  if (tanda.has(berkas)) return false;
  tanda.add(berkas);
  const sumber = readFileSync(berkas, "utf8");
  if (/<BilahAksi\b/.test(sumber)) return true;
  return ts.preProcessFile(sumber, true, true).importedFiles.some(({ fileName }) => {
    if (!fileName.startsWith(".")) return false;
    const dasar = resolve(dirname(berkas), fileName);
    const anak = [dasar, dasar + ".tsx", dasar + ".ts", dasar + "/index.ts"]
      .find((calon) => calon.startsWith(resolve(akar) + "/") && existsSync(calon) && lstatSync(calon).isFile());
    return anak ? punyaBilah(anak, tanda) : false;
  });
}
const komponenGaji = "/head-office/komponen-gaji/";
const tarifGaji = komponenGaji + "?tab=tarif-gaji";
const seblakBerkah = komponenGaji + "?tab=seblak-berkah";
const pengaturanWallet = "/head-office/pengaturan-wallet/";
// Bilah di dua halaman ini hanya berada di dalam popup pengajuan, bukan di halaman daftar.
const hanyaBilahPopup = new Set(["/outlet/pengajuan-saya/", "/outlet/riwayat-absen/"]);
const daftar = halaman.filter((f) => punyaBilah(resolve(akar, f))).map(jalur)
  .filter((path) => !hanyaBilahPopup.has(path))
  .flatMap((path) => path === komponenGaji ? [tarifGaji, seblakBerkah] : [path]).sort();
const pintu: Record<string, string> = {
  "/central-kitchen/acuan-packing/": "Tambah Acuan Packing",
  "/central-kitchen/acuan-produksi/": "Acuan Baru",
  "/central-kitchen/bahan-baku/": "Buat bahan baku",
  "/central-kitchen/data-pembeli/": "Tambah pembeli",
  "/central-kitchen/log-produksi/": "Di luar rencana",
  "/central-kitchen/rencana-produksi/": "Buat Rencana",
  "/central-kitchen/supplier/": "Buat supplier",
};
const kode = "00000000-0000-4000-8000-000000000114";
const tanggal = "2026-12-05T00:00:00+07:00";
const checkpoint = "/head-office/checkpoint/";
const penyesuaian = "/head-office/tunjangan-penyesuaian/";
const absen = "/outlet/absen/";
const berandaCrew = "/outlet/";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const utama = (page: Page) => page.locator("[data-bilah-aksi]").filter({ visible: true }).last();
const perwakilan: Record<string, string> = {
  "/central-kitchen/bahan-baku/": "bahan-baku",
  "/central-kitchen/supplier/": "supplier",
  "/central-kitchen/data-pembeli/": "data-pembeli",
  "/central-kitchen/harga-produk/": "harga-produk",
  "/head-office/jadwal/": "jadwal",
  "/head-office/pengaturan-jadwal/": "pengaturan-jadwal",
  [tarifGaji]: "pengaturan-gaji",
  [seblakBerkah]: "seblak-berkah",
};
const rpc = (page: Page, nama: string, json: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (route) => route.fulfill({ json }));

async function buka(page: Page, path: string) {
  if (path === "/head-office/maintenance/" || path === "/head-office/tugas-maintenance/") {
    const tugas = path === "/head-office/tugas-maintenance/";
    const laporan = { id: kode, nomor: "KR-1205-01", outlet_id: "03", aset: "Aset uji bilah",
      lokasi: "Outlet", deskripsi: "Laporan uji", dibuat: tanggal, revisi: 0, nominal: null,
      validasi: tugas ? "Valid" : null, status: tugas ? "Belum dikerjakan" : "Perlu validasi" };
    if (tugas) await rpc(page, "peran_saya", "logistik");
    await rpc(page, "hrd_daftar_maintenance", { sekarang: tanggal,
      aturan: { tarif: {}, maks_pokok: 150000, pembulatan: 1000 }, laporan: [laporan], bulan: [] });
    await rpc(page, "hrd_detail_maintenance", laporan);
    await page.goto(path);
    const tabel = page.getByRole("table", { name: tugas ? "Tugas maintenance" : "Maintenance", exact: true });
    await tabel.getByRole("button", { name: (tugas ? "Kerjakan " : "Validasi ") + laporan.nomor, exact: true }).click();
    await expect(utama(page).getByRole("button", { name: tugas ? "Simpan draf" : "Validasi", exact: true })).toBeVisible();
    return;
  }
  if (path === "/outlet/daftar-outlet/") {
    await rpc(page, "outlet_daftar", []);
    await rpc(page, "outlet_pilihan", { mode: "semua", outlet_id: null, pilihan: [] });
    await page.goto(path);
    const tambah = tombol(page, "Buat outlet");
    await expect(tambah).toBeEnabled();
    await tambah.click();
    return;
  }
  if (path === "/outlet/bahan-baku/") {
    await rpc(page, "outlet_daftar_bahan", []);
    await rpc(page, "outlet_pilihan_ck", []);
    await rpc(page, "outlet_pilihan", { mode: "semua", outlet_id: null, pilihan: [] });
    await page.goto(path);
    const tambah = tombol(page, "Buat bahan baku");
    await expect(tambah).toBeEnabled();
    await tambah.click();
    return;
  }
  if (path === "/outlet/stok-opname/") {
    await rpc(page, "outlet_pilihan", { mode: "semua", outlet_id: null, pilihan: [] });
    await rpc(page, "outlet_daftar_opname", []);
    await rpc(page, "outlet_jadwal_opname", { tanggal: "2026-12-05", draf: [], baris: [] });
    await page.goto(path);
    await page.getByRole("heading", { name: "Stok Opname", exact: true }).locator("..")
      .getByRole("button", { name: "Buat dokumen", exact: true }).click();
    await expect(tombol(page, "Simpan Draf")).toBeVisible();
    return;
  }
  if (path === "/outlet/kirim-mutasi/") {
    await rpc(page, "outlet_pilihan", { mode: "semua", outlet_id: null, pilihan: [] });
    await rpc(page, "outlet_daftar_kirim_mutasi", { daftar: [], total: 0 });
    await rpc(page, "outlet_opsi_kirim_mutasi", { asal: [], tujuan: [], barang: [] });
    await page.goto(path);
    const tambah = page.locator("main header").getByRole("button", { name: "Buat dokumen", exact: true });
    await expect(tambah).toBeEnabled();
    await tambah.click();
    await expect(tombol(page, "Simpan Draf")).toBeVisible();
    return;
  }
  if (path === "/outlet/terima-mutasi/") {
    await rpc(page, "outlet_pilihan", { mode: "semua", outlet_id: null, pilihan: [] });
    await rpc(page, "outlet_daftar_terima_mutasi", { daftar: [], total: 0 });
    await rpc(page, "outlet_opsi_terima_mutasi", { tujuan: [], kiriman: [] });
    await page.goto(path);
    const tambah = page.locator("main header").getByRole("button", { name: "Buat dokumen", exact: true });
    await expect(tambah).toBeEnabled();
    await tambah.click();
    await expect(tombol(page, "Simpan Draf")).toBeVisible();
    return;
  }
  if (path === "/outlet/stok-terbuang/") {
    await rpc(page, "outlet_pilihan", { mode: "semua", outlet_id: null, pilihan: [] });
    await rpc(page, "outlet_daftar_terbuang", []);
    await page.goto(path);
    await page.getByRole("heading", { name: "Stok Terbuang", exact: true }).locator("..")
      .getByRole("button", { name: "Buat dokumen", exact: true }).click();
    await expect(tombol(page, "Simpan Draf")).toBeVisible();
    return;
  }
  if (path === "/outlet/purchase-order/") {
    await rpc(page, "outlet_daftar_po", { daftar: [], status: {}, total: 0 });
    await rpc(page, "outlet_opsi_po", { supplier: [], bahan: [] });
    await rpc(page, "outlet_pilihan", { mode: "semua", outlet_id: null, pilihan: [] });
    await page.goto(path);
    const tambah = page.locator("main header").getByRole("button", { name: "Buat dokumen", exact: true });
    await expect(tambah).toBeEnabled();
    await tambah.click();
    return;
  }
  if (path === "/outlet/faktur-pembelian/") {
    await rpc(page, "outlet_daftar_faktur", { daftar: [], status: {}, total: 0, perlu_cek: [] });
    await rpc(page, "outlet_po_belum_difaktur", { baris: [] });
    await rpc(page, "outlet_opsi_faktur", { outlet: [], supplier: [], bahan: [], daftar_po: [] });
    await rpc(page, "outlet_pilihan", { mode: "semua", outlet_id: null, pilihan: [] });
    await page.goto(path);
    const tambah = page.locator("main header").getByRole("button", { name: "Buat dokumen", exact: true });
    await expect(tambah).toBeEnabled();
    await tambah.click();
    return;
  }
  if (path === "/outlet/supplier/") {
    await rpc(page, "outlet_daftar_supplier", []);
    await page.goto(path);
    const tambah = page.locator("main header").getByRole("button", { name: "Buat supplier", exact: true });
    await expect(tambah).toBeEnabled();
    await tambah.click();
    return;
  }
  if (path === "/outlet/inventori-stok/") {
    await rpc(page, "outlet_pilihan", { mode: "semua", outlet_id: null, pilihan: [] });
    await rpc(page, "outlet_rekap_stok", []);
    await page.goto(path);
    return;
  }
  const tombolProduk: Record<string, string> = {
    "/outlet/produk-utama/": "Buat produk utama",
    "/outlet/produk-ekstra/": "Buat produk ekstra",
    "/outlet/produk-paket/": "Buat produk paket",
    "/outlet/master-resep/": "Buat master resep",
  };
  if (tombolProduk[path]) {
    await rpc(page, "outlet_pilihan", { mode: "semua", outlet_id: null, pilihan: [] });
    await rpc(page, "outlet_produk_muat", {
      terhubung_bahan: true,
      sekarang_wib: "2026-12-26T09:00",
      outlets: [{ id: "02", nama: "Outlet Dua", status: "Buka" }],
      kategori: [],
      satuan: [],
      bahan: [],
      master_resep: [],
      ekstra: [],
      utama: [],
      paket: [],
    });
    await page.goto(path);
    const tambah = tombol(page, tombolProduk[path]!);
    await expect(tambah).toBeEnabled();
    await tambah.click();
    return;
  }
  if (path.startsWith("/outlet/")) {
    await rpc(page, "peran_saya", "crew");
    await rpc(page, "hrd_team_outlet", true);
    if (path === absen || path === berandaCrew) {
      await rpc(page, "hrd_pengumuman", []);
      await rpc(page, "hrd_onboarding_saya", null);
      await rpc(page, "hrd_data_diri", { id: kode, nama_lengkap: "Karyawan Uji", outlet_id: "03", outlet: "Outlet Uji" });
      await rpc(page, "hrd_m2_daftar", []);
      await rpc(page, "hrd_tim_hari_ini", []);
      await rpc(page, "hrd_absen_hari", {
        sekarang: tanggal, tanggal: "2026-12-05", id: kode, nama: "Karyawan Uji", outlet: "Outlet Uji", outlet_id: "03",
        jam_kerja: { jam_masuk: "10:00", jam_pulang: "18:00", batas_pulang_cepat_menit: 15 },
        titik: null, masuk: null, pulang: null, teman: [],
      });
      await page.goto(path);
      return;
    }
    if (["/outlet/banding/", "/outlet/kompensasi/", "/outlet/perizinan/"].includes(path)) {
      await rpc(page, "hrd_boleh_ajukan_kompensasi", true);
      await rpc(page, "hrd_m2_konteks", {
        id: kode, nama: "Karyawan Uji", outlet_id: "03", jabatan: "SPV", hari_ini: "2026-12-05",
        batas_sesudah: 1, batas_mendadak: 3, kuota_sakit: 2, sakit: {}, nominal_kompensasi: 40000,
        tenggat_banding: null, rekan: [],
      });
    }
    const isi = [{ jenis: "paragraf", teks: "Isi uji" }];
    const bacaan = { id: kode, versi_id: kode, judul: "Bacaan Uji", kategori: "SOP", isi, wajib: true, perlu_konfirmasi: true,
      diperbarui: tanggal, dikirim_pada: tanggal, dibuat_pada: tanggal };
    await rpc(page, "hrd_panduan", [bacaan]);
    await rpc(page, "hrd_pengumuman", path.includes("pengumuman") ? [{
      ...bacaan, isi: "Isi uji", dikirim: tanggal, dibaca: tanggal,
      batas: tanggal, pengirim_peran: "hrd",
    }] : []);
    await rpc(page, "hrd_data_diri", { id: kode, nama_lengkap: "Karyawan Uji", jabatan: "Crew", outlet_id: "03", outlet: "Outlet Uji" });
    await rpc(page, "hrd_status_pengajuan", null);
    if (path === "/outlet/freelance/") {
      await rpc(page, "hrd_cari_freelance", []);
      await page.goto(path);
      const daftarBaru = page.getByRole("button", { name: "Belum pernah terdaftar", exact: true });
      await expect(daftarBaru).toBeEnabled();
      await expect(utama(page)).toHaveCount(0);
      await daftarBaru.click();
      const bilah = page.getByRole("region", { name: "Aksi pendaftaran", exact: true });
      await expect(bilah.getByRole("button", { name: "Lanjut ke selfie", exact: true })).toBeVisible();
      return;
    }
    await rpc(page, "hrd_spk_saya", null);
    await rpc(page, "hrd_pratinjau_spk", { versi_id: kode, isi, kolom: { nama: "Karyawan Uji", jabatan: "Crew", outlet: "Outlet Uji", tgl_mulai: "2026-12-05" } });
    const akhiran = path.includes("data-diri") || path === "/outlet/spk/" ? "" : "?id=" + kode;
    await page.goto(path + akhiran);
    return;
  }
  if (path === "/masuk/pendaftar/") {
    await rpc(page, "peran_saya", null);
    await rpc(page, "hrd_status_pendaftar", true);
    await rpc(page, "hrd_status_pengajuan", null);
    await rpc(page, "hrd_gmail_pendaftar", null);
    await rpc(page, "hrd_outlet", []);
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Hubungkan akunmu" })).toBeVisible();
    await expect(utama(page)).toHaveCount(0);
    await tombol(page, "Saya karyawan baru").click();
    await expect(page.getByRole("heading", { name: "Data kerja", exact: true })).toBeVisible();
    return;
  }
  if (path === "/head-office/data-karyawan/") {
    const karyawan = { id: kode, nama_lengkap: "Karyawan Uji", jabatan: "Crew", status: "Aktif", akun: "Aktif" };
    await rpc(page, "hrd_daftar_karyawan", { karyawan: [karyawan], pengajuan: [], sudah_impor: false });
    await rpc(page, "hrd_detail_karyawan", karyawan);
    await rpc(page, "hrd_detail_onboarding", null);
    await rpc(page, "hrd_ringkasan_onboarding", { berjalan: [], kelompok_tanpa_sop: [] });
    await rpc(page, "hrd_perlu_pengganti", []);
    await rpc(page, "hrd_outlet", []);
    await page.goto(path);
    await tombol(page, "Lihat detail Karyawan Uji").click();
    return;
  }
  if (path === "/head-office/pembayaran-supplier/") {
    const nomor = "FP-UJI-BILAH";
    await page.route("**/rest/v1/ck_faktur?**", (route) => route.fulfill({ json: [{
      id: kode, nomor, tanggal: "2026-12-05", dibuat_pada: tanggal, status: "Diterima",
      status_bayar: "siap_bayar", supplier_id: kode, total: 15000,
    }] }));
    await page.route("**/rest/v1/ck_supplier?**", (route) => route.fulfill({ json: [{
      id: kode, nama: "Supplier Uji Bilah", status: "aktif",
    }] }));
    await rpc(page, "fin_ringkasan_wallet", { tersambung: false, menunggu: 0 });
    await page.goto(path);
    await expect(utama(page)).toHaveCount(0);
    await page.getByRole("checkbox", { name: "Pilih " + nomor, exact: true }).check();
    await expect(utama(page).getByRole("button", { name: "Bayar", exact: true })).toBeEnabled();
    return;
  }
  if (path === "/central-kitchen/harga-produk/") {
    const { access_token } = await sesiUji("qa-p14z-bilah", "owner", true);
    const { rpc: buat } = aksesProduksi(access_token);
    const unik = randomUUID().slice(0, 6);
    const nama = "Bahan harga uji " + unik;
    await buat("ck_simpan_bahan", { nama, sku: "Z-" + unik, bisa_dijual: true,
      satuan: [{ satuan: "g", konversi_ke_dasar: 1 }] });
    await page.goto(path);
    await page.getByRole("searchbox", { name: "Cari barang", exact: true }).fill(nama);
    await page.getByRole("table", { name: "Harga Produk", exact: true })
      .getByLabel("Harga Jual " + nama, { exact: true }).fill("25000");
    return;
  }
  if (path === "/head-office/jadwal/") {
    const outlet = { id: "00", nama: "Central Kitchen" };
    await rpc(page, "hrd_jadwal_pengelola", {
      hari_ini: "2026-12-05", paling_cepat: "2026-12-05", boleh_ubah: true, outlet_id: outlet.id, outlet: [outlet],
      versi: null, versi_berikutnya: null, versi_berikutnya_id: null, revisi: null, jam: null, anggota: [], calon: [],
    } satisfies DataJadwal);
    await rpc(page, "hrd_baca_pengaturan_jadwal", { kebutuhan: { aturan: { libur_berurutan: false } } });
    await rpc(page, "hrd_jadwal_lintas", []);
    await page.goto(path);
    const bilah = utama(page);
    await expect(bilah.getByRole("button", { name: "Batal", exact: true })).toBeVisible();
    await expect(bilah.getByRole("button", { name: "Simpan versi", exact: true })).toBeDisabled();
    return;
  }
  if (path === "/head-office/pengaturan-jadwal/") {
    await page.goto(path);
    await page.getByRole("tab", { name: "Denda telat", exact: true }).click();
    await tombol(page, "Ubah Telat ringan").click();
    const bilah = utama(page);
    await expect(bilah.getByRole("button", { name: "Batal", exact: true })).toBeVisible();
    await expect(bilah.getByRole("button", { name: "Simpan", exact: true })).toBeVisible();
    return;
  }
  if (path === tarifGaji) {
    await page.goto(path);
    await expect(utama(page).getByRole("button", { name: "Simpan", exact: true })).toBeVisible();
    return;
  }
  if (path === penyesuaian) {
    const bulan = "2026-11-01";
    const periode: PeriodeGajiTersaji = {
      bulan, ditutup: null, tanda: null, orang: [], tidakTampil: [],
      temuan: { perluDicek: 0, fotoBelum: 0, bandingMenunggu: 0, izinMenunggu: 0, absenKosong: 0 },
      bayar: [], tf1Beku: {}, slip: {}, seblak: null,
    };
    await page.route("**/functions/v1/periode-gaji", (route) => route.request().method() === "OPTIONS"
      ? route.fulfill({ status: 204, headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "POST, OPTIONS",
        "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
      } })
      : route.fulfill({ json: periode }));
    await rpc(page, "hrd_p55_baca", { ditutup: false, checkpoint: {}, nilai: {} });
    await page.goto(path + "?bulan=" + bulan.slice(0, 7));
    await expect(utama(page).getByRole("button", { name: "Simpan", exact: true })).toBeDisabled();
    return;
  }
  if (path === seblakBerkah) {
    const bulan = "2026-12-01";
    const data: DataBerkah = {
      aktif: bulan, hari: "2026-12-05", bulan_tersedia: [bulan], outlet_diatur: true,
      pengaturan: { bulan, nominal: 20_000, jumlah_voucher: 1, salin_dari: null, revisi: 0 },
      outlet: [], hasil: [], audit: [],
      voucher: [{ voucher: 1, tanggal: "2026-12-11", mulai: "2026-11-27", nominal: 20_000 }],
    };
    await rpc(page, "hrd_berkah_baca", data);
    await page.goto(path);
    await expect(utama(page)).toHaveCount(0);
    await tombol(page, "Pengaturan").click();
    const bilah = utama(page);
    await expect(bilah.getByRole("button", { name: "Batal", exact: true })).toBeVisible();
    await expect(bilah.getByRole("button", { name: "Simpan", exact: true })).toBeDisabled();
    return;
  }
  await page.goto(path);
  if (path === "/gaya/" || path === "/gaya/b/faktur/" || path === "/central-kitchen/inventori-stok/") return;
  if (path === "/head-office/broadcast/") {
    await page.getByRole("main").locator("header").getByRole("button", { name: "Buat broadcast", exact: true }).click();
    return;
  }
  if (path === "/central-kitchen/penjualan-ke-outlet/" || path === "/central-kitchen/rencana-produksi/") {
    const judul = path.endsWith("/rencana-produksi/") ? "Rencana Produksi" : "Penjualan";
    const kepala = page.locator("main header").filter({ has: page.getByRole("heading", { name: judul, exact: true }) });
    await kepala.getByRole("button", { name: pintu[path] ?? "Buat dokumen", exact: true }).click();
    return;
  }
  if (path === "/central-kitchen/data-pembeli/") {
    const tabel = page.getByRole("table", { name: "Pembeli" });
    await expect(tabel).toBeVisible();
    const kepala = page.locator("main header").filter({
      has: page.getByRole("heading", { name: "Pembeli", exact: true }),
    });
    await kepala.getByRole("button", { name: pintu[path], exact: true }).click();
    return;
  }
  if (path === "/central-kitchen/acuan-packing/") {
    const tabel = page.getByRole("table", { name: "Acuan Packing" });
    await expect(tabel).toBeVisible();
    const kepala = page.getByRole("heading", { name: "Acuan Packing", exact: true })
      .locator("..").locator("..");
    await kepala.getByRole("button", { name: pintu[path], exact: true }).click();
    return;
  }
  await tombol(page, pintu[path] ?? "Buat dokumen").click();
}

test.use({ storageState: async ({}, pakai, info) => {
  const peran = info.title === "Bilah menempel · " + checkpoint ? "logistik"
    : info.title === "Bilah menempel · " + penyesuaian ? "hrd" : "owner";
  await pakai(await storagePeran(peran));
} });

// Lapor kerusakan memakai popup, sehingga tidak masuk daftar halaman dengan BilahAksi.
test("Bilah berada di dasar kartu Pengaturan Wallet", async ({ page }) => {
  await rpc(page, "fin_pengaturan_wallet", { status: "tersambung", ada_token: true, terputus_pada: null, akun: [] });
  await rpc(page, "hrd_m2_wallet_pengaturan", []);
  await rpc(page, "fin_kategori_wallet_pengaturan", { pilihan: [], supplier: [], transfer: [] });
  await rpc(page, "fin_ringkasan_wallet", { menunggu: 0 });
  await page.goto(pengaturanWallet);
  const form = page.getByRole("form", { name: "Sambungan" });
  const bilah = form.locator("[data-bilah-aksi]");
  const simpan = bilah.getByRole("button", { name: "Simpan", exact: true });
  await simpan.scrollIntoViewIfNeeded();
  await expect(simpan).toBeInViewport({ ratio: 1 });
  await expect(bilah).toHaveCSS("position", "fixed");
  const batas = await bilah.evaluate((el) => ({
    bawah: el.getBoundingClientRect().bottom,
    viewport: window.innerHeight,
  }));
  expect(Math.abs(batas.bawah - batas.viewport)).toBeLessThanOrEqual(1);
});

test("Bilah detail Opname Tersimpan menempel di HP", async ({ page }) => {
  test.skip(page.viewportSize()!.width !== 360, "Penjaga ini khusus detail HP 360 px.");
  await page.addInitScript(() => localStorage.setItem("ssn-outlet-aktif", "semua"));
  await rpc(page, "outlet_detail_opname", {
    id: kode, nomor: "SO-UJI-01", tanggal: "2026-12-05", status: "Tersimpan", outlet_id: "03",
    outlet_nama: "Outlet Contoh", revisi: 1, catatan: "", riwayat: [],
    baris: [{ id: "baris-uji", bahan_id: "bahan-uji", nama: "Bahan Uji", satuan_dasar: "gram",
      satuan: [{ id: "gram", nama: "gram", faktor: 1, jumlah: 1 }], fisik: 1,
      stok_sistem: 1, selisih_hitung: 0, telat_input: 0, catatan: null }],
  });
  await page.goto("/outlet/stok-opname/?id=" + kode);
  await expect(page.getByRole("heading", { name: "Stok Opname", exact: true })).toBeVisible();
  await ukurBilah(utama(page));
});

test("Lapor kerusakan tetap terender dengan tombol laporan", async ({ page }) => {
  await rpc(page, "peran_saya", "crew");
  await rpc(page, "hrd_team_outlet", true);
  await rpc(page, "hrd_daftar_maintenance", {
    sekarang: tanggal, outlet: "03", aturan: null, laporan: [], bulan: [],
  });
  await rpc(page, "hrd_outlet", [{ id: "03", nama: "Outlet Contoh" }]);
  await page.goto("/outlet/lapor-kerusakan/");
  const kepala = page.getByRole("main").locator("header")
    .filter({ has: page.getByRole("heading", { name: "Lapor kerusakan", exact: true }) });
  await expect(kepala.getByRole("button", { name: "Lapor kerusakan", exact: true })).toBeEnabled();
  await expect(utama(page)).toHaveCount(0);
});

for (const path of daftar.filter((path) => path !== pengaturanWallet)) {
  test("Bilah menempel · " + path, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium" && path !== "/head-office/pembayaran-supplier/" && path !== checkpoint && path !== absen
      && path !== "/outlet/stok-terbuang/",
      "Penjaga ukuran rute lain memakai Chromium 360 dan 1280.");
    if (process.env.P128_PERWAKILAN_GAMBAR && browserName === "chromium" && perwakilan[path]) {
      const width = page.viewportSize()!.width;
      await page.setViewportSize({ width, height: width === 360 ? 800 : 720 });
    }
    if (path === checkpoint) {
      // Form Logistik langsung terbuka. Rute uji kosong dari catatan pekerja lain.
      await rpc(page, "hrd_checkpoint_hari", {
        sekarang: tanggal, tanggal: "2026-12-05", boleh_catat: true,
        rute: { berangkat: "09:00", tiba: ["10:00"], outlet: ["01"] },
        lokasi: [{ id: "00", nama: "Central Kitchen", lintang: 0, bujur: 0, radius_meter: 150 }],
        catatan: [],
      });
      await page.goto(path);
      const bilah = utama(page);
      await expect(bilah.getByRole("button", { name: "Catat berangkat", exact: true })).toBeDisabled();
      await ukurBilah(bilah);
      return;
    }
    await buka(page, path);
    if (path === absen || path === berandaCrew) {
      const kartu = page.getByRole("region", { name: "Jam kerja hari ini" });
      await expect(kartu.getByRole("button", { name: "Absen masuk", exact: true })).toBeVisible();
      await expect(utama(page)).toHaveCount(0);
      return;
    }
    if (path === "/gaya/") {
      await expect(page.getByRole("region", { name: "Tombol bawah" }).getByRole("button", { name: "Batal" })).toBeVisible();
      return;
    }
    if (path === "/central-kitchen/inventori-stok/" || path === "/outlet/inventori-stok/") {
      await expect(page.getByRole("heading", { name: /Inventori Stok/ })).toBeVisible();
      await expect(utama(page)).toHaveCount(0);
      return;
    }
    await ukurBilah(utama(page));
    if (process.env.P128_PERWAKILAN_GAMBAR && browserName === "chromium" && perwakilan[path]) {
      const folder = "docs/modul/ui/qa-screenshot/p128/perwakilan";
      await mkdir(folder, { recursive: true });
      for (const [tema, gelap] of [["terang", false], ["gelap", true]] as const) {
        await page.locator("html").evaluate((el, nilai) => el.classList.toggle("dark", nilai), gelap);
        await page.screenshot({
          path: `${folder}/${perwakilan[path]}-${page.viewportSize()!.width}-${tema}.png`,
          animations: "disabled",
        });
      }
      await page.locator("html").evaluate((el) => el.classList.remove("dark"));
    }
    if (path === "/outlet/data-diri/") {
      await tombol(page, "Ajukan perubahan").click();
      const bilahForm = utama(page).filter({ has: tombol(page, "Kirim data") });
      await expect(bilahForm.getByRole("button", { name: "Kirim data", exact: true })).toBeVisible();
      await ukurBilah(bilahForm);
    }
    if (path === "/head-office/data-karyawan/") {
      const catatan = page.getByLabel("Catatan", { exact: true });
      const nilai = await catatan.inputValue();
      await catatan.fill("Catatan uji Batal");
      const batal = utama(page).getByRole("button", { name: "Batal", exact: true });
      await expect(batal.locator("svg.lucide-x")).toHaveCount(1);
      await batal.click();
      await page.getByRole("alertdialog", { name: "Buang perubahan?" }).getByRole("button", { name: "Buang", exact: true }).click();
      await expect(catatan).toHaveValue(nilai);
      await page.getByRole("link", { name: "Kembali ke Data Karyawan" }).click();
      await expect(page.getByRole("heading", { name: "Data Karyawan", exact: true })).toBeVisible();
      await expect(tombol(page, "Impor data karyawan")).toHaveCount(0);
    }
  });
}
