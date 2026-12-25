import { expect, test, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { storagePeran } from "./local-auth.mjs";
import { periksaStatusKanan } from "./status-kanan";

const hariIni = "2026-12-26";
const tanggalBanding = "2026-12-25";

const konteksDasar = {
  id: "uji-crew",
  nama: "Crew Uji",
  outlet_id: "01",
  jabatan: "SPV",
  hari_ini: hariIni,
  batas_sesudah: 3,
  batas_mendadak: 3,
  kuota_sakit: 2,
  nominal_kompensasi: 75000,
  sakit: { "2026-12": 0 },
  rekan: [{ id: "rekan-1", nama: "Rekan Uji" }],
};

const hariBanding = {
  tanggal: tanggalBanding,
  fase_banding: "normal",
  batas_banding: "2026-12-29T16:59:00Z",
  bagian_kosong: "pulang",
  penolakan: null,
  bisa_banding_telat: false,
  banding: [],
};

const ajuanAwal = {
  id: "aj-awal",
  nomor: "IZ-20261224-001",
  jenis: "izin",
  rincian: "tidak_masuk",
  sebab: "sakit",
  status: "Menunggu HRD",
  nama: "Crew Uji",
  outlet: "Outlet Contoh",
  outlet_id: "01",
  tanggal: "2026-12-24",
  alasan: "Demam satu hari",
  info: "Kuota tanpa bukti 1/2",
  catatan: null,
  masuk: null,
  pulang: null,
  absen_kosong: null,
  diperiksa: null,
  ditransfer: null,
  bukti: [],
  bukti_tf: null,
  nominal: null,
  nama_absen: null,
  nama_penerima: null,
  cek_sistem: "Menunggu data absen",
};

async function foto(page: Page, nama: string) {
  const folder = process.env.P163_BUKTI;
  if (!folder || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()?.width + ".png", animations: "disabled" });
}

async function mockDasar(page: Page, opsi: { bolehKompensasi?: boolean } = {}) {
  const bolehKompensasi = opsi.bolehKompensasi ?? true;
  await page.route("**/rpc/peran_saya", (r) => r.fulfill({ json: "crew" }));
  await page.route("**/rpc/hrd_team_outlet", (r) => r.fulfill({ json: true }));
  await page.route("**/rpc/hrd_boleh_ajukan_kompensasi", (r) => r.fulfill({ json: bolehKompensasi }));
  await page.route("**/rpc/hrd_pengumuman", (r) => r.fulfill({ json: [] }));
  await page.route("**/rpc/hrd_pemberitahuan", (r) => r.fulfill({ json: { belum: 0, pesan: [] } }));
  await page.route("**/rpc/hrd_m2_konteks", (r) => {
    const body = r.request().postDataJSON()?.data ?? {};
    return r.fulfill({
      json: {
        ...konteksDasar,
        ...(body.tanggal_banding ? { banding: { ...hariBanding, tanggal: body.tanggal_banding } } : {}),
      },
    });
  });
}

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("P163 · kirim ketiga jenis lewat popup, anti kedipan, dan validasi", async ({ page }) => {
  const daftar: (typeof ajuanAwal)[] = [ajuanAwal];
  await mockDasar(page);
  await page.route("**/rpc/hrd_m2_daftar", (r) => r.fulfill({ json: daftar }));
  await page.route("**/rpc/hrd_m2_ajukan", (r) => {
    const data = r.request().postDataJSON().data;
    const nomor = data.jenis === "izin" ? "IZ-20261226-010" : data.jenis === "banding" ? "BD-20261225-011" : "KP-20261226-012";
    daftar.unshift({
      ...ajuanAwal,
      id: "id-" + nomor,
      nomor,
      jenis: data.jenis,
      rincian: data.rincian,
      sebab: data.sebab ?? null,
      tanggal: data.tanggal,
      alasan: data.alasan,
    });
    return r.fulfill({ json: [{ nomor }] });
  });

  await page.goto("/outlet/pengajuan-saya/");
  const tabel = page.getByRole("table", { name: "Pengajuan saya" });
  await expect(tabel).toBeVisible();
  await periksaStatusKanan(tabel);
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(lebar);

  // Buka menu Buat pengajuan dan pastikan ikon + keterangan muncul
  await page.getByRole("button", { name: "Buat pengajuan" }).click();
  await expect(page.getByRole("menuitem", { name: "Perizinan", exact: true })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Banding", exact: true })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Kompensasi", exact: true })).toBeVisible();
  await expect(page.getByText("Tidak masuk, masuk sebagian, atau lembur")).toBeVisible();
  await foto(page, "dropdown-buat");

  // 1. Perizinan: tolak saat alasan kosong, lalu kirim & cek anti-kedipan overlay
  await page.getByRole("menuitem", { name: "Perizinan", exact: true }).click();
  const popupIzin = page.getByRole("dialog", { name: "Perizinan baru" });
  await expect(popupIzin).toBeVisible();
  await expect(page).toHaveURL(/\/outlet\/pengajuan-saya\/$/);
  await page.evaluate(() => {
    (window as unknown as { __overlay?: Element | null }).__overlay = document.querySelector('[data-slot="dialog-overlay"]');
  });
  await popupIzin.getByRole("button", { name: "Kirim pengajuan" }).click();
  await expect(popupIzin.getByText("Isi alasan pengajuan.")).toBeVisible();
  await popupIzin.getByRole("radio", { name: /Masuk sebagian/ }).click();
  await popupIzin.getByLabel("Jam masuk").fill("10:00");
  await popupIzin.getByLabel("Jam pulang").fill("09:00");
  await popupIzin.getByLabel("Keterangan").fill("Izin datang telat uji");
  await popupIzin.getByRole("button", { name: "Kirim pengajuan" }).click();
  await expect(popupIzin.getByText("Jam pulang harus setelah jam masuk.")).toBeVisible();

  // Overlay DOM node harus sama (tidak di-mount ulang saat mengisi)
  const overlaySama = await page.evaluate(() => {
    const w = window as unknown as { __overlay?: Element | null };
    return !!w.__overlay && w.__overlay === document.querySelector('[data-slot="dialog-overlay"]');
  });
  expect(overlaySama).toBe(true);

  // PilihJam popover tidak memicu Buang isian? atau menutup popup
  await popupIzin.getByRole("button", { name: "Pilih jam" }).nth(1).click();
  const popJam = page.getByRole("dialog", { name: "Pemilih jam" });
  await expect(popJam).toBeVisible();
  await popJam.getByRole("button", { name: "Jam 14", exact: true }).click();
  await popJam.getByRole("button", { name: "Terapkan jam" }).click();
  await expect(popupIzin).toBeVisible();
  await expect(page.getByRole("alertdialog", { name: "Buang isian?" })).toHaveCount(0);
  await foto(page, "popup-izin");
  await popupIzin.getByRole("button", { name: "Kirim pengajuan" }).click();
  await expect(popupIzin).toBeHidden();
  await expect(page.getByText("Pengajuan terkirim · IZ-20261226-010")).toBeVisible();
  await expect(tabel.getByText("IZ-20261226-010")).toBeVisible();

  // 2. Banding
  await page.getByRole("button", { name: "Buat pengajuan" }).click();
  await page.getByRole("menuitem", { name: "Banding", exact: true }).click();
  const popupBanding = page.getByRole("dialog", { name: "Banding absensi" });
  await expect(popupBanding).toBeVisible();
  await popupBanding.getByLabel("Tanggal").click();
  await page.getByRole("button", { name: "25 Desember 2026", exact: true }).click();
  await popupBanding.getByLabel("Alasan").fill("Lupa absen pulang uji");
  await popupBanding.getByRole("button", { name: "Kirim banding" }).click();
  await expect(popupBanding).toBeHidden();
  await expect(page.getByText("Pengajuan terkirim · BD-20261225-011")).toBeVisible();
  await expect(tabel.getByText("BD-20261225-011")).toBeVisible();

  // 3. Kompensasi: tolak saat rekan belum dipilih, lalu kirim
  await page.getByRole("button", { name: "Buat pengajuan" }).click();
  await page.getByRole("menuitem", { name: "Kompensasi", exact: true }).click();
  const popupKomp = page.getByRole("dialog", { name: "Kompensasi" });
  await expect(popupKomp).toBeVisible();
  await popupKomp.getByLabel("Alasan").fill("Menggantikan rekan uji");
  await popupKomp.getByRole("button", { name: "Kirim kompensasi" }).click();
  await expect(popupKomp.getByText("Pilih karyawan yang tidak masuk.")).toBeVisible();

  // Pilihan dropdown tidak memicu Buang isian? atau menutup popup
  await popupKomp.getByRole("combobox", { name: "Yang tidak masuk" }).click();
  await page.getByRole("option", { name: "Rekan Uji" }).click();
  await expect(popupKomp).toBeVisible();
  await expect(page.getByRole("alertdialog", { name: "Buang isian?" })).toHaveCount(0);
  await popupKomp.getByRole("button", { name: "Kirim kompensasi" }).click();
  await expect(popupKomp).toBeHidden();
  await expect(page.getByText("Pengajuan terkirim · KP-20261226-012")).toBeVisible();
  await expect(tabel.getByText("KP-20261226-012")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(lebar);
});

test("P163 · Buang isian? lewat 4 cara tutup dan aman terhadap PilihTanggal", async ({ page }) => {
  await mockDasar(page);
  await page.route("**/rpc/hrd_m2_daftar", (r) => r.fulfill({ json: [ajuanAwal] }));
  await page.goto("/outlet/pengajuan-saya/");

  // Popup kosong langsung menutup tanpa Buang isian?
  await page.getByRole("button", { name: "Buat pengajuan" }).click();
  await page.getByRole("menuitem", { name: "Perizinan", exact: true }).click();
  const popup = page.getByRole("dialog", { name: "Perizinan baru" });
  await expect(popup).toBeVisible();
  await popup.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(page.getByRole("alertdialog", { name: "Buang isian?" })).toHaveCount(0);
  await expect(popup).toBeHidden();

  // Pemilih tanggal tidak memicu Buang isian?
  await page.getByRole("button", { name: "Buat pengajuan" }).click();
  await page.getByRole("menuitem", { name: "Perizinan", exact: true }).click();
  await expect(popup).toBeVisible();
  await popup.getByLabel("Tanggal").click();
  const pilih24 = page.getByRole("button", { name: "24 Desember 2026", exact: true });
  await expect(pilih24).toBeVisible();
  await pilih24.click();
  await expect(page.getByRole("dialog", { name: "Pilih tanggal" })).toBeHidden();
  await expect(popup).toBeVisible();
  await expect(page.getByRole("alertdialog", { name: "Buang isian?" })).toHaveCount(0);

  // Uji 4 cara tutup saat terisi: X, Esc, klik luar, Batal
  const buang = page.getByRole("alertdialog", { name: "Buang isian?" });
  await page.mouse.click(5, 5);
  await expect(buang).toBeVisible();
  await buang.getByRole("button", { name: "Lanjut mengisi" }).click();
  await expect(buang).toBeHidden();

  await popup.getByRole("button", { name: "Tutup", exact: true }).click();
  await expect(buang).toBeVisible();
  await foto(page, "buang-isian");
  await buang.getByRole("button", { name: "Lanjut mengisi" }).click();
  await expect(buang).toBeHidden();
  await expect(popup).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(buang).toBeVisible();
  await buang.getByRole("button", { name: "Lanjut mengisi" }).click();
  await expect(buang).toBeHidden();

  await popup.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(buang).toBeVisible();
  await buang.getByRole("button", { name: "Buang", exact: true }).click();
  await expect(popup).toBeHidden();
});

test("P163 · Banding dari Riwayat absen membuka popup dan menyegarkan baris", async ({ page }) => {
  let terkirim = false;
  await mockDasar(page);
  await page.route("**/rpc/hrd_riwayat_absen", (r) => r.fulfill({
    json: {
      bulan: "2026-12",
      hari_ini: hariIni,
      pilihan_bulan: ["2026-12"],
      baris: [{
        tanggal: tanggalBanding,
        masuk: "09:00",
        pulang: null,
        jadwal: "masuk",
        perlu_dicek: false,
        jam: {
          berlaku_mulai: "1900-01-01",
          jam_masuk: "09:00",
          jam_pulang: "17:00",
          toleransi_telat_menit: 5,
          batas_pulang_cepat_menit: 30,
          mode_lembur: "per_hari",
        },
        atribut: [],
        izin_hari: null,
        izin_sebagian: null,
        sebab_cepat: null,
        lembur: false,
        fase_banding: "normal",
        batas_banding: "2026-12-29T16:59:00Z",
        bagian_kosong: "pulang",
        penolakan: null,
        bisa_banding_telat: false,
        banding: terkirim ? [{ id: "bd-1", nomor: "BD-20261225-099", status: "Menunggu HRD", rincian: "lupa_absen", tf2: false }] : [],
      }],
    },
  }));
  await page.route("**/rpc/hrd_m2_ajukan", (r) => {
    terkirim = true;
    return r.fulfill({ json: [{ nomor: "BD-20261225-099" }] });
  });

  await page.goto("/outlet/riwayat-absen/");
  const tabel = page.getByRole("table", { name: "Riwayat absen" });
  await expect(tabel).toBeVisible();
  await tabel.getByRole("button", { name: /Banding.*25 Des/ }).click();
  const popup = page.getByRole("dialog", { name: "Banding absensi" });
  await expect(popup).toBeVisible();
  await expect(page).toHaveURL(/\/outlet\/riwayat-absen\/$/);
  await expect(popup.getByText("Terkunci")).toBeVisible();
  await expect(popup.getByText("Yang kosong · Jam pulang")).toBeVisible();
  await foto(page, "popup-banding-riwayat");
  await popup.getByLabel("Alasan").fill("Lupa absen pulang saat tutup outlet");
  await popup.getByRole("button", { name: "Kirim banding" }).click();
  await expect(popup).toBeHidden();
  await expect(page.getByText("Pengajuan terkirim · BD-20261225-099")).toBeVisible();
  await expect(tabel.getByText("Menunggu banding", { exact: true })).toBeVisible();
});

test("P163 · tanpa hak Kompensasi tidak melihatnya dan alamat lama tetap bekerja", async ({ page }) => {
  await mockDasar(page, { bolehKompensasi: false });
  await page.route("**/rpc/hrd_m2_daftar", (r) => r.fulfill({ json: [ajuanAwal] }));
  await page.goto("/outlet/pengajuan-saya/");
  await page.getByRole("button", { name: "Buat pengajuan" }).click();
  await expect(page.getByRole("menuitem", { name: "Perizinan", exact: true })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Banding", exact: true })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Kompensasi", exact: true })).toHaveCount(0);

  await page.goto("/outlet/perizinan/");
  await expect(page.getByRole("heading", { name: "Perizinan baru", exact: true })).toBeVisible();
  await page.goto("/outlet/banding/");
  await expect(page.getByRole("heading", { name: "Banding absensi", exact: true })).toBeVisible();
});

test("P163 · X nonaktif saat kirim dan popup berikutnya tetap bisa ditutup saat konteks gagal", async ({ page }) => {
  let lepasKirim: (() => void) | undefined;
  let gagalKonteks = false;
  await mockDasar(page);
  await page.route("**/rpc/hrd_m2_konteks", (r) => {
    if (gagalKonteks) return r.fulfill({ status: 500, json: { message: "Konteks uji gagal" } });
    return r.fulfill({ json: konteksDasar });
  });
  await page.route("**/rpc/hrd_m2_daftar", (r) => r.fulfill({ json: [ajuanAwal] }));
  await page.route("**/rpc/hrd_m2_ajukan", async (r) => {
    await new Promise<void>((selesai) => { lepasKirim = selesai; });
    return r.fulfill({ json: [{ nomor: "IZ-20261226-077" }] });
  });

  await page.goto("/outlet/pengajuan-saya/");
  await page.getByRole("button", { name: "Buat pengajuan" }).click();
  await page.getByRole("menuitem", { name: "Perizinan", exact: true }).click();
  const popup = page.getByRole("dialog", { name: "Perizinan baru" });
  await popup.getByLabel("Keterangan").fill("Uji reset sibuk");
  await popup.getByRole("button", { name: "Kirim pengajuan" }).click();

  await expect(popup.getByRole("button", { name: "Batal", exact: true })).toBeDisabled();
  await expect(popup.getByRole("button", { name: "Tutup", exact: true })).toBeDisabled();
  lepasKirim?.();
  await expect(popup).toBeHidden();
  await expect(page.getByText("Pengajuan terkirim · IZ-20261226-077")).toBeVisible();

  gagalKonteks = true;
  await page.getByRole("button", { name: "Buat pengajuan" }).click();
  await page.getByRole("menuitem", { name: "Perizinan", exact: true }).click();
  await expect(popup).toBeVisible();
  await expect(popup.getByRole("button", { name: "Tutup", exact: true })).toBeEnabled();
  await popup.getByRole("button", { name: "Tutup", exact: true }).click();
  await expect(popup).toBeHidden();
});
