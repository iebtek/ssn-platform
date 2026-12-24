import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";
import { contohPagination } from "./p21f-fixture-pagination";
import { periksaStatusKanan } from "./status-kanan";

type Isi = string | RegExp;

const rpc = (page: Page, nama: string, hasil: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (route) => route.fulfill({ json: hasil }));
const view = (page: Page, nama: string, hasil: unknown) =>
  page.route("**/rest/v1/" + nama + "?**", (route) => route.fulfill({ json: hasil }));
const tabelBernama = (page: Page, nama: string) => page.getByRole("table", { name: nama, exact: true });

async function periksaDaftar(tabel: Locator, isi: Isi | Isi[], judul: string[] = ["Status"]) {
  const harapan = Array.isArray(isi) ? isi : [isi];
  await expect(tabel.locator("tbody tr").filter({ hasText: harapan[0] }).first()).toBeVisible();
  await periksaStatusKanan(tabel, judul);
  const kepala = (await tabel.getByRole("columnheader").allTextContents()).map((teks) => teks.trim());
  const awal = kepala.length - (kepala.at(-1) === "Aksi" ? 1 : 0) - judul.length;
  const sel = tabel.locator(`tbody tr:has(> :nth-child(${kepala.length}))`).first().locator(":scope > *:visible");
  await expect(sel).toHaveCount(kepala.length);
  for (const [i, teks] of harapan.entries()) await expect(sel.nth(awal + i)).toContainText(teks);
}

async function foto(page: Page, nama: string) {
  const folder = process.env.P140_BUKTI;
  if (!folder || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + ".png", animations: "disabled" });
  if (page.viewportSize()!.width >= 640) return;
  await page.locator("[data-slot=table-container], [role=region]").evaluateAll((wadah) => {
    for (const el of wadah) el.scrollLeft = el.scrollWidth;
  });
  await page.screenshot({ path: folder + "/" + nama + "-360-geser.png", animations: "disabled" });
}

async function bukaKartu(page: Page, judul: string) {
  await page.getByRole("button", { name: "Buka atau tutup " + judul, exact: true }).click();
}

function periodeGaji(bulan: string) {
  const komponen = {
    hadir: 8, jamReguler: 64, hariLembur: 1, menitLemburCK: 0, gajiBruto: 256000, kejadianTelat: 1,
    dendaTelat: 5000, kejadianAtribut: 0, dendaAtribut: 0, totalDenda: 5000, gajiPokokBersih: 251000, fraksiTf1: 1,
    tf1: 251000, berhakTunjangan: 1, transport: 32000, makan: 80000, tunjanganJabatan: 0,
    tunjanganLembur: 10000, setorTunai: 0, rewardCheckpoint: 0, loyalitas: 0, bonus: 0, sisaGajiPokok: 0,
    selisihStok: 0, potonganLain: 0, tf2: 122000, total: 373000,
  };
  const orang = [1, 2].map((nomor) => ({ id: "UJI-G" + nomor, nama: "Crew Gaji " + nomor, outlet_id: "01",
    outlet: "Outlet Uji", jabatan: "Staff", hasil: { skema: "normal", labelTunjangan: null, komponen },
    nominal: { tf1: komponen.tf1, tf2: komponen.tf2, total: komponen.total }, ringkasanHadir: komponen.hadir,
    bolehRinci: true, alasan: null, terlambat: [] }));
  return {
    bulan, tanda: "0".repeat(32), ditutup: null, orang, tidakTampil: [],
    temuan: { perluDicek: 0, fotoBelum: 0, absenKosong: 0, izinMenunggu: 0, bandingMenunggu: 0 },
    bayar: [
      { karyawan_id: "UJI-G1", tahap: 1, status: "dibayar", nominal: komponen.tf1 },
      { karyawan_id: "UJI-G1", tahap: 2, status: "menunggu", sebab: "Perlu verifikasi" },
      { karyawan_id: "UJI-G2", tahap: 1, status: "dibayar", nominal: komponen.tf1 },
    ],
    tf1Beku: {}, slip: {}, seblak: { voucher: 0, selesai: 0 },
  };
}

async function fungsiPeriode(page: Page, hasil: unknown) {
  await page.route("**/functions/v1/periode-gaji", (route) => route.request().method() === "OPTIONS"
    ? route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*",
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "authorization, x-client-info, apikey, content-type" } })
    : route.fulfill({ json: hasil }));
}

async function akunCrew() {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api) {
    throw new Error("Fixture P140 hanya memakai Supabase lokal.");
  }
  const kode = randomUUID();
  const sesi = await sesiUji("qa-p140-" + kode, "inventory", true);
  const id = String(sesi.user.id);
  if (!/^[a-f\d-]{36}$/.test(id)) throw new Error("Akun uji P140 tidak valid.");
  execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-Xq", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: `begin;
      update public.undangan u set peran='crew' from public.profil p where p.id='${id}' and p.undangan_id=u.id;
      insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,akun_id)
      values ('P14-${kode}','01','Crew Contoh','Staff',true,'${id}');
      commit;`,
    stdio: ["pipe", "pipe", "pipe"],
  });
  return storageUji(sesi);
}

const waktu = "2026-12-09T13:20:00+07:00";
const outlet = [{ id: "01", nama: "Outlet Uji" }];
const broadcast = { id: "bc", judul: "Pengumuman Uji", target: "outlet", sasaran: ["Outlet Uji"], wajib: true,
  batas: "2026-12-15", dikirim: waktu, total: 12, konfirmasi: 3 };
const kategori = { id: "kat", nama: "Panduan Uji", target: "team_outlet", drive_id: "folder-uji", aktif: true,
  wajib: true, langkah: 3, sync_pada: waktu, hasil_sinkron: { jumlah: 1 } };
const dokumen = { id: "dok", judul: "Panduan Tutup Shift", kategori: kategori.nama, kategori_id: kategori.id,
  target: "team_outlet", wajib: true, ikut_onboarding: true, langkah: 3, sinkron_pada: waktu, diperbarui: waktu,
  berubah: false, status: "Tampil" };
const karyawan = { id: "UJI-01", nama_lengkap: "Karyawan Uji Satu", outlet_id: "01", jabatan: "Staff",
  peran: "crew", akun: "Aktif", onboarding_jumlah: 4, onboarding_total: 7, aktif: true, status: "Aktif" };

test.describe("P140 · Manager", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

  test.beforeEach(async ({ page }) => {
    await rpc(page, "hrd_outlet", outlet);
    await rpc(page, "hrd_ringkasan_onboarding", { bacaan_kosong: [], berjalan: [] });
    await rpc(page, "hrd_perlu_pengganti", []);
  });

  const daftar: [string, string, string, unknown, Isi, string][] = [
    ["Broadcast", "/head-office/broadcast/", "hrd_daftar_broadcast", [broadcast], "Belum konfirmasi", "Status"],
    ["Dokumen", "/head-office/dokumen/", "hrd_daftar_dokumen", { dokumen: [dokumen] }, "Tampil", "Status"],
    ["Kategori dokumen", "/head-office/dokumen/?kelola=kategori", "hrd_sumber_dokumen", [kategori], "Tersinkron", "Status sinkron"],
    ["Data Karyawan", "/head-office/data-karyawan/", "hrd_daftar_karyawan", { karyawan: [karyawan], pengajuan: [] }, "Aktif", "Status"],
    ["Panduan", "/outlet/panduan/", "hrd_panduan", [{ ...dokumen, perlu_konfirmasi: true, isi: [] }], "Belum konfirmasi", "Status"],
    ["Pengumuman", "/outlet/pengumuman/", "hrd_pengumuman", [{ ...broadcast, pengirim_peran: "hrd", dibaca: null, dikonfirmasi: null }], "Terkirim", "Status"],
  ];
  for (const [nama, url, fungsi, data, isi, judul] of daftar) {
    test(nama, async ({ page }) => {
      await rpc(page, fungsi, data);
      await page.goto(url);
      await periksaDaftar(tabelBernama(page, nama), isi, [judul]);
      if (nama === "Data Karyawan") await foto(page, "data-karyawan");
    });
  }

  test("Rekap Perlu dicek, Rincian per hari, dan Periksa foto", async ({ page }) => {
    const hari = {
      tanggal: "2026-11-26", masuk: "09:45", pulang: null, jam: null, jadwal: "masuk", perlu_dicek: true,
      bagian_kosong: "pulang", penolakan: null, banding: [], izin_hari: null, izin_sebagian: null, lembur: false,
      outlet_id: "01", outlet: "Outlet Uji", revisi: null, sebab: [], jejak: [], belum_absen: false,
    };
    await rpc(page, "hrd_p48_rekap", { sampai: "2026-11-30", tertutup: false, outlet,
      orang: [{ id: "UJI-R", nama: "Crew Contoh", outlet_id: "01", outlet: "Outlet Uji", hari: [hari] }] });
    await rpc(page, "hrd_p48_foto", [{ sumber: "crew", subjek: "UJI-F", tanggal: "2026-11-26", nama: "Crew Contoh",
      outlet_id: "01", outlet: "Outlet Uji", bukti: [], masuk: null, pulang: null, status: "belum", atribut: [],
      alasan: null, revisi: null, terkunci: false }]);
    await page.goto("/head-office/rekap-absen/?bulan=2026-11&karyawan=UJI-R");
    await periksaDaftar(tabelBernama(page, "Rincian per hari"), "Perlu dicek");
    await page.goto("/head-office/rekap-absen/?bulan=2026-11");
    await page.getByRole("tab", { name: /Perlu dicek/ }).click();
    await periksaDaftar(tabelBernama(page, "Perlu dicek"), "Perlu dicek");
    await page.goto("/head-office/periksa-foto/?bulan=2026-11");
    await periksaDaftar(tabelBernama(page, "Periksa foto"), "Menunggu HRD");
  });
});

test.describe("P140 · HRD", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")) });

  test("Verifikasi pengajuan", async ({ page }) => {
    await rpc(page, "hrd_m2_daftar", [{ id: "a2", nomor: "IZ-UJI-2", jenis: "izin", rincian: "tidak_masuk",
      status: "Menunggu HRD", nama: "Crew Contoh", outlet: "Outlet Uji", outlet_id: "01", tanggal: "2026-12-10",
      alasan: "Keterangan uji", info: "Keterangan uji", sebab: "sakit", catatan: null, masuk: null, pulang: null,
      absen_kosong: null, diperiksa: null, ditransfer: null, bukti: [], bukti_tf: null, nominal: null,
      nama_absen: null, nama_penerima: null, cek_sistem: null }]);
    await page.goto("/head-office/verifikasi-pengajuan/");
    await periksaDaftar(tabelBernama(page, "Verifikasi pengajuan"), "Menunggu HRD");
  });

  test("Dashboard HRD", async ({ page }) => {
    await rpc(page, "hrd_p86_beranda", {
      hari: "2026-12-16", dimuat: "2026-12-16T04:00:00Z",
      outlet: [{ id: "01", nama: "Outlet Uji", versi: 1, anggota_jadwal: 1, berikutnya: null, terjadwal: 1, masuk: 1,
        telat: 0, belum: 0, lokasi: 0 }],
      foto: { jumlah: 0, sejak: null }, pengajuan: { izin: 0, banding: 0 }, freelance: 0, pengganti: 0, aktif: 1,
      onboarding: { berjalan: 0, menunggu_hrd: 0 }, gaji: { bulan: "2026-12-01", temuan: 0 }, celah: [],
      rincian: { foto: [], pengganti: [], batas_banding: "2027-01-02T16:59:00Z", gaji: [], onboarding: [] },
    });
    await rpc(page, "hrd_baca_bulan_jadwal", { omzet: [], abaikan: [], tanggal_merah: [] });
    await rpc(page, "hrd_baca_pengaturan_jadwal", { kebutuhan: { aturan: null } });
    await page.goto("/head-office/dashboard-hrd/");
    await periksaDaftar(tabelBernama(page, "Absensi hari ini per Outlet"), "Lengkap");
  });
});

test.describe("P140 · Owner", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("Ambil barang", async ({ page }) => {
    const hari = "2026-12-22";
    await rpc(page, "hrd_checkpoint_hari", { sekarang: hari + "T02:00:00Z", tanggal: hari, boleh_catat: true,
      rute: { outlet: [], tiba: [], pengecualian: "Tidak jalan" }, catatan: [], lokasi: [] });
    await rpc(page, "hrd_daftar_ambil", { hari_ini: hari, koreksi: true, lapor: true, daftar: [{
      id: "1", po_id: "1", nomor: "PO-UJI-1", tanggal: hari, supplier: "Pemasok Uji",
      barang: [{ nama: "Bahan Uji", jumlah: 2, satuan: "kg" }], tujuan: "00", antar_ke: "CK", status: "Terlewat",
      status_sistem: "Terlewat", tertunda_dari: null, boleh_lapor: false,
    }] });
    await page.goto("/head-office/checkpoint/");
    await periksaDaftar(tabelBernama(page, "Ambil barang"), "Terlewat");
  });

  test("Freelance HO", async ({ page }) => {
    await rpc(page, "hrd_baca_shift_freelance", [{ id: "s1", nama: "Freelance Uji", outlet_id: "01", outlet: "Outlet Uji",
      status: "menunggu_hrd", masuk: "2026-12-20T02:00:00Z", pulang: "2026-12-20T10:00:00Z", detik_dibayar: 28800,
      nominal: 35000, peringatan: null, foto_masuk: "ok", foto_pulang: "ok", rekening_lengkap: true, catatan_hrd: null,
      pulang_manual_pada: null, alasan_pulang_manual: null }]);
    await page.goto("/head-office/freelance/");
    await periksaDaftar(page.getByRole("table").first(), "Menunggu HRD");
  });

  test("Jadwal: Kebutuhan tim dan Riwayat versi", async ({ page }) => {
    const calon = [{ id: "UJI-1", nama: "Crew Contoh 1", jabatan: "Staff", outlet_asal: "01", jenis_kelamin: null, tampil: true }];
    await page.route("**/rest/v1/rpc/hrd_jadwal_pengelola", (route) => route.fulfill({ json: {
      hari_ini: "2026-12-21", paling_cepat: "2026-12-21", boleh_ubah: true,
      outlet_id: route.request().postDataJSON()?.p_outlet ?? "01",
      outlet: [{ id: "00", nama: "Central Kitchen" }, ...outlet], versi: null, versi_berikutnya: null,
      versi_berikutnya_id: null, revisi: null, anggota: [], calon, jam: null,
    } }));
    await rpc(page, "hrd_baca_pengaturan_jadwal", { hari_ini: "2026-12-21", boleh_ubah: true, outlet, bulan_omzet: [],
      kebutuhan: { revisi: 1, aturan: { tangga: [{ omzet: 0, orang: 3 }], pengali_merah: 1, libur_berurutan: false, cek_kasir: false } } });
    await rpc(page, "hrd_baca_jam_kerja_jadwal", { hari_ini: "2026-12-21", outlet: [], boleh_ubah: true });
    await rpc(page, "hrd_baca_bulan_jadwal", { bulan: "2026-12-01", omzet: [], abaikan: [], tanggal_merah: [] });
    await rpc(page, "hrd_jadwal_lintas", []);
    await rpc(page, "hrd_jadwal_riwayat", [{ id: 1, berlaku_mulai: "2026-12-14", peran_penyimpan: "hrd",
      alasan: "Contoh", disimpan_pada: waktu, perubahan: [], status: "Aktif" }]);
    await page.goto("/head-office/jadwal/");
    await bukaKartu(page, "Analisa kebutuhan tim");
    await periksaDaftar(tabelBernama(page, "Kebutuhan tim"), "Omzet belum tersedia");
    await page.getByRole("button", { name: "Riwayat versi" }).click();
    await periksaDaftar(tabelBernama(page, "Riwayat versi"), "Aktif");
  });

  test("Jam kerja per Outlet dan Butuh per hari", async ({ page }) => {
    await rpc(page, "hrd_baca_pengaturan_jadwal", { hari_ini: "2026-12-21", boleh_ubah: true, outlet, bulan_omzet: [],
      kebutuhan: { revisi: 1, aturan: { tangga: [{ omzet: 0, orang: 3 }], pengali_merah: 1, libur_berurutan: false, cek_kasir: false } } });
    await rpc(page, "hrd_baca_jam_kerja_jadwal", { hari_ini: "2026-12-21", boleh_ubah: true,
      outlet: [{ id: "01", nama: "Outlet Uji", aktif: null, mendatang: [] }] });
    await rpc(page, "hrd_baca_bulan_jadwal", { bulan: "2026-12-01", omzet: [], abaikan: [], tanggal_merah: [] });
    await page.goto("/head-office/pengaturan-jadwal/");
    await page.getByRole("tab", { name: "Jam kerja", exact: false }).click();
    await periksaDaftar(tabelBernama(page, "Jam kerja per Outlet"), "Belum diatur");
    await page.getByRole("tab", { name: "Butuh per hari", exact: true }).click();
    await periksaDaftar(tabelBernama(page, "Butuh per hari"), "Belum ada data omzet");
  });

  test("Kejadian perlu dicek dan telat bulan ini", async ({ page }) => {
    const dasar = {
      tanggal: "2026-12-20", jenis: "Tiba", outlet_id: "01", outlet: "Outlet Uji", waktu: "2026-12-20T09:00:00+07:00",
      batas: "08:00:00", jam_server: waktu, jam_hp: null, offline: false, selisih_jam_detik: 0, foto: null,
      lintang: null, bujur: null, akurasi: null, jarak_meter: 500, radius_meter: 100, alasan_lokasi: "Uji",
      penyebab_telat: "Uji", keterangan: "", status_waktu: "Telat", alasan_keputusan: null, koreksi: null,
      alasan_koreksi: null, barang_lengkap: true,
    };
    await rpc(page, "hrd_laporan_checkpoint", { bulan: "2026-12", bulan_ini: "2026-12-01", bulan_tersedia: ["2026-12"],
      boleh_sampling: false, baris: [{ ...dasar, id: "a", status: "Perlu dicek" }, { ...dasar, id: "b", status: "Telat" }] });
    await page.goto("/head-office/laporan-checkpoint/");
    await bukaKartu(page, "Perlu dicek");
    await periksaDaftar(tabelBernama(page, "Kejadian perlu dicek"), "Perlu dicek");
    const tabTelat = page.getByRole("tab", { name: /^Telat/ });
    if (await tabTelat.isVisible()) await tabTelat.click();
    await bukaKartu(page, "Telat bulan ini");
    await periksaDaftar(tabelBernama(page, "Kejadian telat bulan ini"), "Telat");
  });

  test("Laporan outlet ini dan Tugas perlu dikerjakan", async ({ page }) => {
    await rpc(page, "hrd_daftar_maintenance", { sekarang: waktu, outlet: null, outlet_pelapor: outlet, aturan: null, bulan: [],
      laporan: [{ id: "m1", nomor: "KR-UJI-1", status: "Belum dikerjakan", aset: "Peralatan dapur", lokasi: "Outlet",
        dibuat: waktu, outlet_id: "01" }] });
    await page.goto("/outlet/lapor-kerusakan/");
    await periksaDaftar(tabelBernama(page, "Laporan outlet ini"), "Belum dikerjakan");
    await page.goto("/head-office/tugas-maintenance/");
    await bukaKartu(page, "Perlu dikerjakan");
    await periksaDaftar(tabelBernama(page, "Tugas perlu dikerjakan"), "Belum dikerjakan");
  });

  for (const [slug, nama, judul, isi] of [
    ["purchase-order", "Purchase Order", "Status", "Draf"],
    ["faktur-pembelian", "Faktur Pembelian", "Pembayaran,Status", "—,Draf"],
    ["bahan-baku", "Bahan Baku", "Status", "Aktif"],
    ["stok-opname", "Stok Opname", "Status", "Draf"],
    ["stok-terbuang", "Stok Terbuang", "Status", "Draf"],
  ] as const) {
    test(nama, async ({ page }) => {
      await contohPagination(page, slug, 3);
      await page.goto("/central-kitchen/" + slug + "/");
      const namaTabel = slug.startsWith("stok-") ? "Nomor, Tanggal, Barang, Total barang, Status, Aksi" : nama;
      await periksaDaftar(tabelBernama(page, namaTabel), isi.split(","), judul.split(","));
      if (slug === "purchase-order") await foto(page, "purchase-order");
    });
  }

  test("Rekap gaji dan Tutup periode", async ({ page }) => {
    await fungsiPeriode(page, periodeGaji("2026-11-01"));
    await page.goto("/head-office/periode-gaji/?bulan=2026-11&layar=rekap");
    await periksaDaftar(tabelBernama(page, "Rekap gaji"), /\S/);
    await page.goto("/head-office/periode-gaji/?bulan=2026-11");
    await page.getByRole("button", { name: "Tutup periode", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await periksaDaftar(dialog.getByRole("table", { name: "Karyawan belum dibayar", exact: true }),
      ["Sudah dibayar", "Menunggu"], ["Status TF 1", "Status TF 2"]);
    await periksaDaftar(dialog.getByRole("table", { name: "Karyawan dengan status TF belum lengkap", exact: true }),
      ["Sudah dibayar", "Belum tersedia"], ["Status TF 1", "Status TF 2"]);
  });

  test("Seblak Berkah", async ({ page }) => {
    await rpc(page, "hrd_berkah_baca", { aktif: "2026-12-01", hari: "2026-12-11", bulan_tersedia: ["2026-12-01"],
      pengaturan: { bulan: "2026-12-01", nominal: 20000, jumlah_voucher: 1, salin_dari: null, revisi: 1 },
      outlet: [{ id: "01", nama: "Outlet Uji", dapat: true, bonus: true, aplikasi: "GoFood" }], outlet_diatur: true,
      voucher: [{ voucher: 1, tanggal: "2026-12-11", mulai: "2026-11-27", nominal: 20000 }],
      hasil: [{ id: 1, voucher: 1, karyawan_id: "UJI-B", outlet_id: "01", nama: "Karyawan Uji", dompet: "GoPay",
        status: "layak", kejadian: [], dibayar_pada: null, tujuan_lengkap: true, review: null }], audit: [] });
    await page.goto("/head-office/komponen-gaji/?tab=seblak-berkah");
    await periksaDaftar(tabelBernama(page, "Seblak Berkah"), "Layak");
  });

  test("Maintenance dan kartu Perlu verifikasi", async ({ page }) => {
    await rpc(page, "hrd_daftar_maintenance", { sekarang: waktu, outlet: null, aturan: null, bulan: [],
      laporan: [{ id: "m2", nomor: "KR-UJI-2", status: "Perlu verifikasi", aset: "Peralatan dapur", lokasi: "Outlet",
        dibuat: waktu, selesai: waktu, jatuh_tempo: waktu, outlet_id: "01", outlet: "Outlet Uji", tingkat: "Ringan",
        pelaksana: "Teknisi Uji", nominal: 25000, revisi: 1 }] });
    await page.goto("/head-office/maintenance/");
    await periksaDaftar(tabelBernama(page, "Maintenance"), "Perlu verifikasi");
    await bukaKartu(page, "Perlu verifikasi");
    await periksaDaftar(tabelBernama(page, "Perlu verifikasi Maintenance"), "Perlu verifikasi");
  });

  test("Inventori Stok", async ({ page }) => {
    await contohPagination(page, "inventori-stok", 1);
    await page.goto("/central-kitchen/inventori-stok/");
    const tabel = page.getByRole("table").filter({ has: page.getByRole("columnheader", { name: "Akhir" }) });
    await periksaStatusKanan(tabel.locator("thead tr").first());
    const sel = tabel.locator("tbody tr").first().locator(":scope > *:visible");
    await expect(sel).toHaveCount(12);
    await expect(sel.nth(10)).toContainText("Normal");
  });

  test("Riwayat versi acuan produksi", async ({ page }) => {
    await rpc(page, "ck_acuan_produksi", [{ id: "A1", kode: "A1", nama: "Saus Contoh", kategori_id: null,
      jenis_produk: "Setengah jadi", satuan_hasil: "g", status: "aktif", hasil_real_awal: null,
      versi: [{ id: "v1", nomor: 1, status: "Aktif", hasil_standar: 1000, baris: [], kemasan: [], berlaku_dari: "2026-12-01" }] }]);
    await page.goto("/central-kitchen/acuan-produksi/");
    await page.getByRole("button", { name: /^Lihat/ }).first().click();
    await periksaDaftar(tabelBernama(page, "Riwayat versi"), "Aktif");
  });

  test("Riwayat Harga Beli", async ({ page }) => {
    await contohPagination(page, "inventori-stok", 1);
    for (const nama of ["ck_kartu_stok", "ck_faktur", "ck_stok_opname", "ck_stok_terbuang", "ck_daftar_stok"]) {
      await view(page, nama, []);
    }
    await view(page, "ck_riwayat_harga_bahan", [{ id: 1, bahan_id: "PAGE-01", faktur_id: "F1", tanggal: "2026-12-01",
      harga_faktur_per_dasar: 1000, harga_modal_sesudah: 1000, void: false }]);
    await page.goto("/central-kitchen/inventori-stok/?stok=PAGE-01");
    const tabel = page.getByRole("table").filter({ has: page.getByRole("columnheader", { name: "Harga faktur", exact: true }) });
    await periksaDaftar(tabel, "Final");
  });

  test("Kartu Opname hari ini", async ({ page }) => {
    await rpc(page, "ck_opname_hari_ini", { tanggal: "2026-12-24", draf: null,
      hitung: { sudah: 0, draf: 0, belum: 1, terlewat: 0, target: 1 },
      baris: [{ item_id: "b1", jenis_item: "bahan", nama: "Bahan Uji", kategori: "Uji",
        jadwal: { setiap: 1, periode: "hari", hari: [] }, status: "belum" }] });
    await page.goto("/central-kitchen/stok-opname/");
    await bukaKartu(page, "Opname hari ini");
    await periksaDaftar(page.getByRole("table").filter({ hasText: "Bahan Uji" }), "Belum");
    await foto(page, "kartu-opname");
  });

  test("Kartu PO belum difakturkan", async ({ page }) => {
    await rpc(page, "ck_po_belum_difaktur", { tanggal: "2026-12-24", lebih_lama: 0, baris: [{ id: "po-1",
      nomor: "PO-UJI-1", tanggal: "2026-12-24", supplier: "Pemasok Uji", status: "Menunggu", umur: 0,
      barang_total: 2, barang_diterima: 0, draf_faktur_id: null }] });
    await page.goto("/central-kitchen/faktur-pembelian/");
    await bukaKartu(page, "PO belum difakturkan");
    await periksaDaftar(page.getByRole("table").filter({ hasText: "PO-UJI-1" }), "Menunggu");
  });
});

test.describe("P140 · Finance", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("finance")) });

  test("Pembayaran karyawan dan tab Kompensasi", async ({ page }) => {
    const tujuan = { bank: "Bank Contoh", akhir: "9000", lengkap: true, akun: "Akun Uji" };
    await fungsiPeriode(page, { bulan: "2025-02-01", bayar: [], orang: [{ id: "UJI-T", nama: "Karyawan Uji",
      jabatan: "Staff", outlet_id: "01", outlet: "Outlet Uji", nominal: { tf1: 100000, tf2: 0 }, hasil: null,
      riwayatTransfer: false }] });
    await rpc(page, "hrd_p57_baca", { rekening: [{ id: "UJI-T", ...tujuan }], voucher: [], freelance: [], transfer: [] });
    await rpc(page, "hrd_p57_kompensasi", [{ ...tujuan, id: "k1", nomor: "KP-UJI-1", nama: "Penyelia Uji", jabatan: "SPV",
      outlet_id: "01", outlet: "Outlet Uji", mulai: "2025-02-04", nominal: 40000, dibayar_pada: null, pemulihan: [] }]);
    await page.goto("/head-office/transfer-karyawan/?bulan=2025-02");
    await periksaDaftar(tabelBernama(page, "Pembayaran karyawan"), ["Belum dibayar", "—"], ["Status bayar", "Status Wallet"]);
    await page.goto("/head-office/transfer-karyawan/?bulan=2025-02&tab=kompensasi");
    await periksaDaftar(tabelBernama(page, "Kompensasi"), ["Belum dibayar", "—"], ["Status bayar", "Status Wallet"]);
  });
});

test.describe("P140 · Inventory", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

  test("Kartu Produksi hari ini", async ({ page }) => {
    const hari = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
    await rpc(page, "ck_beranda", { hari, waktu, produksi: { belumDikemas: [] } });
    await rpc(page, "ck_rencana", [{ id: "r1", tanggal: hari, nomor: "RP-UJI", status: "Aktif",
      baris: [{ id: "rb1", batch: 2, produk_id: "saus", versi_id: "v1", pic: "Tim Uji", alasan_void: null, packing: [] }] }]);
    await rpc(page, "ck_data_produksi", { barang: [{ id: "saus", nama: "Saus Contoh", satuan: "g", saldo: 9999, harga: 1 }],
      versi: [{ id: "v1", produk_id: "saus", nama: "Saus Contoh", satuan: "g", jenis: "Produk", aktif: true,
        hasil_standar: 10000, toleransi: 5, biaya: 0, bahan: [], kemasan: [] }] });
    await rpc(page, "ck_log_produksi", []);
    await page.goto("/central-kitchen/log-produksi/");
    await bukaKartu(page, "Produksi hari ini");
    await periksaDaftar(tabelBernama(page, "Produksi hari ini"), "Belum dicatat");
  });
});

test.describe("P140 · Laporan Finance", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("finance")) });

  test("Laporan Pembayaran", async ({ page }) => {
    await rpc(page, "fin_laporan_pembayaran", [{ id: "p1", nomor: "BYR-UJI-1", tanggal: "2026-12-20", supplier: "Supplier Uji",
      faktur: ["FP-UJI-1"], faktur_rincian: [{ id: "f1", nomor: "FP-UJI-1" }], metode: "tunai", akun: "Kasir Uji",
      total: 42000, status_wallet: "tercatat", bukti: "bukti-uji.pdf" }]);
    await page.goto("/head-office/laporan-pembayaran/");
    await periksaDaftar(tabelBernama(page, "Laporan Pembayaran"), "Tercatat", ["Status Wallet"]);
  });
});

test("P140 · Crew: Riwayat absen, Pengajuan, dan Pilih teman", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await akunCrew() });
  try {
    const page = await konteks.newPage();
    await rpc(page, "hrd_pengumuman", []);
    await rpc(page, "hrd_pemberitahuan", { pesan: [], belum: 0 });
    await rpc(page, "hrd_riwayat_absen", { bulan: "2026-12", hari_ini: "2026-12-21", pilihan_bulan: ["2026-12"], baris: [{
      tanggal: "2026-12-18", outlet_id: "01", outlet: "Outlet Uji", jam_masuk: "09:45", jam_pulang: "21:45",
      toleransi_telat_menit: 5, batas_pulang_cepat_menit: 30, mode_lembur: "per_hari", masuk: "09:45", pulang: null,
      atribut: [], izin_hari: null, izin_sebagian: null, sebab_cepat: null, lembur: false, fase_banding: "normal",
      batas_banding: "2027-01-02T16:59:00Z", bagian_kosong: "pulang", penolakan: null, bisa_banding_telat: false,
      banding: [] }] });
    await page.goto("/outlet/riwayat-absen/");
    await periksaDaftar(page.getByRole("table", { name: "Riwayat absen" }), "Pulang kosong");

    await rpc(page, "hrd_m2_konteks", { id: "uji-crew", nama: "Crew Contoh", outlet_id: "01", jabatan: "Staff",
      hari_ini: "2026-12-10", batas_sesudah: 1, batas_mendadak: 3, kuota_sakit: 2, nominal_kompensasi: 40000,
      tenggat_banding: null, sakit: {}, rekan: [] });
    await rpc(page, "hrd_m2_daftar", [{ id: "a1", nomor: "IZ-UJI-1", jenis: "izin", rincian: "tidak_masuk",
      status: "Menunggu HRD", nama: "Crew Contoh", outlet: "Outlet Uji", outlet_id: "01", tanggal: "2026-12-10",
      alasan: "Keterangan uji", info: null, sebab: "sakit", catatan: null, masuk: null, pulang: null,
      absen_kosong: null, diperiksa: null, ditransfer: null, bukti: [], bukti_tf: null, nominal: null,
      nama_absen: null, nama_penerima: null, cek_sistem: null }]);
    await page.goto("/outlet/pengajuan-saya/");
    await periksaDaftar(page.getByRole("table").first(), "Menunggu HRD");
    await foto(page, "pengajuan-crew");

    await rpc(page, "hrd_absen_hari", { sekarang: "2026-12-21T02:00:00Z", tanggal: "2026-12-21", id: "uji-crew",
      nama: "Crew Contoh", outlet: "Outlet Uji", outlet_id: "01", pengumuman: 0,
      teman: [{ id: "t1", nama: "Teman Contoh", jabatan: "Staff", jenis: "masuk" }],
      jam_kerja: { jam_masuk: "09:45", jam_pulang: "21:45", batas_pulang_cepat_menit: 30 }, titik: null,
      masuk: null, pulang: null });
    await page.goto("/outlet/absen/");
    await page.getByRole("button", { name: "Absenkan teman / freelance" }).click();
    await periksaDaftar(page.getByRole("table").first(), "Belum dicatat");
  } finally {
    await konteks.close();
  }
});
