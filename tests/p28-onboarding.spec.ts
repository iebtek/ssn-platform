import { bukaPengajuanKaryawan } from "./p59-aksi-karyawan";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { sesiUji, storageUji } from "./local-auth.mjs";

test.use({ storageState: { cookies: [], origins: [] }, actionTimeout: 10_000 });

const outlet = { id: "01", nama: "Outlet Contoh" };
const waktu = "2026-12-09T04:44:00Z";
const pengajuan = { id: "p28-pengajuan", jenis: "daftar_baru", nama_lengkap: "Karyawan Contoh",
  outlet_id: outlet.id, jabatan: "Staff", dibuat_pada: waktu };
const alasan = "Foto belum jelas, tolong unggah ulang.";

async function masuk(page: Page) {
  const sesi = await sesiUji("qa-p28-hrd", "hrd", true);
  await page.addInitScript((isi) => {
    for (const { name, value } of isi) if (!localStorage.getItem(name)) localStorage.setItem(name, value);
  }, storageUji(sesi).origins[0].localStorage);
}

async function rpc(page: Page, nama: string, jawab: unknown) {
  await page.route("**/rest/v1/rpc/" + nama, (r) => r.fulfill({ json: jawab }));
}

async function bukti(page: Page, info: TestInfo, nama: string) {
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  const folder = process.env.P28_BUKTI;
  if (!folder || !info.project.name.startsWith("chromium")) return;
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: `${folder}/${nama}-${lebar}.png`, animations: "disabled",
    style: "[data-sonner-toaster] { visibility: hidden }" });
}

test("P28 · HRD menolak pendaftaran dengan alasan, pendaftar membuka Kirim ulang", async ({ page }, info) => {
  await masuk(page);
  let keputusan: { catatan?: string; setuju?: boolean; id?: string } = {};
  await page.route("**/rest/v1/rpc/hrd_daftar_karyawan", (r) => r.fulfill({
    json: { outlet: [outlet], karyawan: [], pengajuan: keputusan.id ? [] : [pengajuan] },
  }));
  await rpc(page, "hrd_ringkasan_onboarding", { berjalan: [], kelompok_tanpa_sop: [] });
  await rpc(page, "hrd_perlu_pengganti", [{ id: "keluar-uji", nama: "Karyawan Keluar Uji", outlet_id: outlet.id, outlet_nama: outlet.nama, tanggal_keluar: "2026-12-08", status: "Sudah keluar" }]);
  await rpc(page, "hrd_detail_pengajuan", { ...pengajuan, baru: { nama_lengkap: pengajuan.nama_lengkap, jabatan: "Staff" }, kandidat: [] });
  await rpc(page, "hrd_foto_pengajuan", null);
  await page.route("**/rest/v1/rpc/hrd_periksa_pengajuan", async (r) => {
    keputusan = r.request().postDataJSON().data;
    await r.fulfill({ json: null });
  });
  await page.goto("/head-office/data-karyawan/");
  await bukaPengajuanKaryawan(page, pengajuan.nama_lengkap);
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/Karyawan Keluar Uji/)).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Setujui", exact: true })).toBeDisabled();
  const tolak = dialog.getByRole("button", { name: "Tolak", exact: true });
  await expect(tolak).toBeEnabled();
  await bukti(page, info, "tolak-awal");
  await tolak.click();
  await expect(dialog.getByRole("button", { name: "Setujui", exact: true })).toHaveCount(0);
  const kirim = dialog.getByRole("button", { name: "Kirim tolak" });
  await expect(kirim).toBeDisabled();
  await bukti(page, info, "tolak-kosong");
  await dialog.getByRole("textbox", { name: /Alasan penolakan/ }).fill(alasan);
  await expect(kirim).toBeEnabled();
  await bukti(page, info, "tolak-terisi");
  await kirim.click();
  await expect(dialog).toHaveCount(0);
  expect(keputusan).toMatchObject({ id: pengajuan.id, setuju: false, catatan: alasan });

  await rpc(page, "peran_saya", null);
  await rpc(page, "hrd_status_pendaftar", true);
  await rpc(page, "hrd_outlet", [outlet]);
  await rpc(page, "hrd_gmail_pendaftar", "");
  await rpc(page, "hrd_status_pengajuan", { ...pengajuan, status: "Ditolak", catatan: keputusan.catatan });
  await page.goto("/masuk/pendaftar/");
  await expect(page.getByRole("alert").filter({ hasText: alasan })).toBeVisible();
  await bukti(page, info, "pendaftaran-ditolak");
  await page.getByRole("button", { name: "Kirim ulang" }).click();
  await expect(page.getByRole("heading", { name: "Daftar karyawan baru" })).toBeVisible();
  await expect(page.getByText("Pendaftaran ditolak HRD")).toHaveCount(0);
});

test("P28 · banner perubahan dan progres onboarding baru/lama", async ({ page }, info) => {
  await masuk(page);
  const karyawan = { id: "p28-karyawan", nama_lengkap: "Karyawan Contoh", outlet_id: outlet.id, outlet: outlet.nama, jabatan: "Staff" };
  await rpc(page, "peran_saya", "crew");
  await rpc(page, "hrd_team_outlet", true);
  await rpc(page, "hrd_data_diri", karyawan);
  await rpc(page, "hrd_spk_saya", null);
  await rpc(page, "hrd_pengumuman", []);
  let status = "Menunggu";
  await page.route("**/rest/v1/rpc/hrd_status_pengajuan", (r) => r.fulfill({
    json: { id: "perubahan-uji", jenis: "perubahan", status, catatan: status === "Ditolak" ? alasan : null },
  }));
  await page.goto("/outlet/data-diri/");
  const banner = page.getByText("Pengajuan perubahan", { exact: false });
  await expect(banner).toContainText("Menunggu");
  await expect(page.getByRole("button", { name: "Ajukan perubahan" })).toBeDisabled();
  await bukti(page, info, "banner-menunggu");
  status = "Ditolak";
  await page.reload();
  await expect(page.getByRole("alert").filter({ hasText: alasan })).toBeVisible();
  await bukti(page, info, "banner-ditolak");
  status = "Disetujui";
  await page.reload();
  await expect(page.getByRole("button", { name: "Ajukan perubahan" })).toBeEnabled();
  await expect(banner).toHaveCount(0);
  await bukti(page, info, "banner-disetujui");

  let lama = false;
  let tuntas = false;
  await page.route("**/rest/v1/rpc/hrd_onboarding_saya", (r) => r.fulfill({
    json: { nama: karyawan.nama_lengkap, outlet: karyawan.outlet, jabatan: karyawan.jabatan, judul_spk: "Perjanjian Kerja Contoh",
      langkah: (lama ? [2, 3, 4] : [1, 2, 3, 4, 5, 6, 7]).map((langkah) => {
        const selesai = langkah <= 2 || (langkah <= 4 && tuntas);
        return { langkah, mulai: waktu, tuntas: selesai, selesai: selesai ? waktu : null,
          total: langkah === 3 ? 4 : null, dibaca: langkah === 3 ? 2 : null,
          nama_kategori: langkah === 3 ? (lama ? "SOP Shift Pagi" : "SOP Outlet") : null,
          bacaan_berikutnya: langkah === 3 && !selesai ? { id: "sop-uji", judul: "Tutup toko" } : null };
      }) },
  }));
  await page.goto("/outlet/");
  const kartu = page.getByRole("region", { name: "Progres onboarding" });
  await expect(page.getByRole("heading", { name: "Selamat bergabung, Karyawan Contoh" })).toBeVisible();
  await expect(kartu.getByText("/ 4 langkah", { exact: true })).toBeVisible();
  await expect(kartu.getByRole("img", { name: "2 selesai, 2 belum selesai" })).toBeVisible();
  await expect(kartu).toHaveClass(/from-primary/);
  await expect(kartu.getByRole("button", { name: /Buka atau tutup/ })).toHaveCount(0);
  await expect(kartu.getByRole("list").first().getByRole("listitem")).toHaveCount(4);
  await expect(kartu.getByRole("list").first()).toBeVisible();
  await expect(kartu.getByText("Hubungi HRD untuk follow up item di bawah ini")).toBeVisible();
  await expect(kartu.getByRole("link", { name: /Baca SOP Outlet/ })).toHaveAttribute("href", "/outlet/panduan/?id=sop-uji");
  await expect(kartu.getByRole("link", { name: /^Tanda tangan SPK/ })).toHaveAttribute("href", "/outlet/spk/");
  await bukti(page, info, "onboarding-baru");
  tuntas = true;
  const dimuat = page.waitForResponse((r) => r.url().endsWith("/rpc/hrd_onboarding_saya") && r.ok());
  await page.reload();
  await dimuat;
  await expect(kartu).toHaveCount(0);
  lama = true;
  tuntas = false;
  await page.reload();
  await expect(kartu.getByText("/ 3 tugas", { exact: true })).toBeVisible();
  await expect(kartu.getByRole("img", { name: "1 selesai, 2 belum selesai" })).toBeVisible();
  await expect(kartu.getByRole("link", { name: /Baca SOP Shift Pagi/ })).toBeVisible();
  await expect(kartu.getByText("Hubungi HRD untuk follow up item di bawah ini")).toHaveCount(0);
  await expect(kartu.getByRole("link", { name: /Tanda tangan SPK · Perjanjian Kerja Contoh/ })).toBeVisible();
  await bukti(page, info, "onboarding-lama");
  tuntas = true;
  const selesai = page.waitForResponse((r) => r.url().endsWith("/rpc/hrd_onboarding_saya") && r.ok());
  await page.reload();
  await selesai;
  await expect(page.getByRole("heading", { name: /Halo, Karyawan Contoh/ })).toBeVisible();
  await expect(kartu).toHaveCount(0);
});

test("P28 · aksi tabel berikon dan pola kembali CK", async ({ page }, info) => {
  await masuk(page);
  await rpc(page, "peran_saya", "owner");
  await rpc(page, "hrd_daftar_broadcast", [
    { id: "pesan-uji", judul: "Broadcast Contoh", target: "semua", sasaran: [], wajib: true, dikirim: waktu, total: 2, konfirmasi: 1 },
  ]);
  await rpc(page, "hrd_pengingat_broadcast", 1);
  await page.goto("/head-office/broadcast/");
  await expect(page.getByRole("table", { name: "Broadcast" }).getByText(/Semua Crew/)).toBeVisible();
  await bukti(page, info, "broadcast-semua-crew");
  const ingatkan = page.getByRole("button", { name: "Ingatkan Broadcast Contoh" });
  await expect(ingatkan).toBeVisible();
  expect((await ingatkan.boundingBox())?.height).toBe(32);
  await bukti(page, info, "aksi-broadcast");
  await ingatkan.click();
  await expect(page.getByText("Pengingat terkirim untuk 1 penerima.")).toBeVisible();

  await rpc(page, "fin_laporan_pembayaran", [{
    id: "bayar-uji", nomor: "BYR-UJI-01", tanggal: "2026-12-09", supplier: "Supplier Contoh", faktur: ["FP-UJI-01"],
    metode: "tunai", akun: "Kasir", total: 25000, status_wallet: "tercatat", bukti: "bukti-uji.jpg",
  }]);
  await page.route("**/storage/v1/object/sign/fin-bukti-bayar/**", (r) => r.fulfill({
    json: { signedURL: "/object/sign/fin-bukti-bayar/bukti-uji.jpg?uji=1" },
  }));
  await page.route("**/storage/v1/object/sign/fin-bukti-bayar/bukti-uji.jpg?uji=1", (r) => r.fulfill({
    path: "tests/fixtures/p14z-foto-barang.jpg", contentType: "image/jpeg",
  }));
  await page.goto("/head-office/laporan-pembayaran/?nomor=BYR-UJI-01");
  const lihat = page.getByRole("button", { name: "Lihat bukti BYR-UJI-01" });
  await lihat.scrollIntoViewIfNeeded();
  expect((await lihat.boundingBox())?.height).toBe(32);
  await bukti(page, info, "aksi-laporan-pembayaran");
  await lihat.click();
  const dialogBukti = page.getByRole("dialog", { name: "Bukti pembayaran" });
  await expect(dialogBukti.getByRole("img", { name: "Foto bukti pembayaran" })).toBeVisible();
  await dialogBukti.getByRole("button", { name: "Tutup bukti" }).click();

  await rpc(page, "hrd_daftar_karyawan", { outlet: [outlet], karyawan: [], pengajuan: [], pengelola: [
    { id: "pengelola-uji", alamat: "Akun Contoh", peran: "manager", aktif: false },
  ] });
  await rpc(page, "hrd_ringkasan_onboarding", { berjalan: [], kelompok_tanpa_sop: [] });
  await rpc(page, "hrd_perlu_pengganti", []);
  await page.goto("/head-office/data-karyawan/");
  const aksiAkun = page.getByRole("button", { name: "Aksi Akun Contoh" });
  await expect(aksiAkun).toBeVisible();
  expect((await aksiAkun.boundingBox())?.height).toBe(32);
  await aksiAkun.click();
  await expect(page.getByRole("menuitem", { name: "Akses akun" })).toBeVisible();
  await bukti(page, info, "aksi-data-karyawan");

  await rpc(page, "peran_saya", "crew");
  await rpc(page, "hrd_team_outlet", true);
  await rpc(page, "hrd_panduan", [{ id: "panduan-uji", versi_id: "versi-uji", judul: "Peraturan Contoh",
    kategori: "Peraturan SN", diperbarui: waktu, isi: [{ jenis: "paragraf", teks: "Bacaan uji." }] }]);
  await page.goto("/outlet/panduan/?id=panduan-uji");
  const kembali = page.getByRole("link", { name: "Kembali ke Panduan" });
  await expect(kembali).toHaveCSS("text-decoration-line", "none");
  await expect(kembali).toHaveAttribute("href", "/outlet/panduan/");
  await bukti(page, info, "kembali-panduan");
  await kembali.click();
  await expect(page).toHaveURL(/\/outlet\/panduan\/$/);
});
