import { expect, test, type Locator, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const JUDUL_INFO = "Informasi pengajuan";

async function expectRincian(popup: Locator, nilai: string[]) {
  await expect(popup.locator("dl dt")).toHaveText(nilai.filter((_, i) => i % 2 === 0));
  await expect(popup.locator("dl dd")).toHaveText(nilai.filter((_, i) => i % 2 === 1));
}

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

for (const peran of ["crew", "owner"] as const) {
  test("Pengajuan saya memakai X dan memulihkan fokus · " + peran, async ({ page }) => {
    const { width } = page.viewportSize()!;
    await page.setViewportSize({ width, height: width === 360 ? 520 : 720 });
    const rpc = {
      peran_saya: peran, hrd_team_outlet: true, hrd_boleh_ajukan_kompensasi: true,
      hrd_m2_daftar: [{ id: "ajuan-uji", nomor: "IZ-20261216-001", nama: "Kru Uji",
        jenis: "izin", rincian: "tidak_masuk", sebab: "sakit", status: "Menunggu HRD", tanggal: "2026-12-16",
        alasan: "Alasan sintetis panjang. ".repeat(40), info: "Sakit ke-2 bulan ini", bukti: [], nominal: null }],
    };
    for (const [nama, json] of Object.entries(rpc)) {
      await page.route("**/rpc/" + nama, (r) => r.fulfill({ json }));
    }
    await page.goto("/outlet/pengajuan-saya/");
    const pemicu = page.getByRole("button", { name: "Lihat IZ-20261216-001" });
    await pemicu.focus();
    await pemicu.press("Enter");
    const popup = page.getByRole("dialog", { name: "Pengajuan saya", exact: true });
    const tutup = popup.getByRole("button", { name: "Tutup", exact: true });
    await expect(tutup).toHaveCSS("width", "36px");
    await expect(tutup).toHaveCSS("height", "36px");
    await expect(tutup).toHaveAttribute("data-tutup-popup", "true");
    await expect(tutup).toBeFocused();
    await expect(popup.locator('[data-slot="dialog-footer"]')).toHaveCount(0);
    await expectRincian(popup, [
      "Pengaju", "Kru Uji", "No. pengajuan", "IZ-20261216-001", "Tanggal", "16/12/2026",
      "Jenis", "Perizinan · Tidak masuk · Sakit",
    ]);
    await expect(popup.getByText("Alasan pengaju", { exact: true })).toBeVisible();
    await expect(popup.getByText(JUDUL_INFO, { exact: true })).toBeVisible();
    await expect(popup.getByText("Sakit ke-2 bulan ini", { exact: true })).toBeVisible();
    await expect(popup.getByRole("heading", { name: "Bukti", exact: true })).toHaveCount(0);
    const batas = (await popup.boundingBox())!;
    const letak = (await tutup.boundingBox())!;
    expect(letak.x + letak.width).toBeLessThanOrEqual(batas.x + batas.width);
    expect(letak.y + letak.height).toBeLessThanOrEqual(batas.y + batas.height);
    if (width === 360) {
      const terakhir = popup.getByText("Sakit ke-2 bulan ini", { exact: true });
      const isi = popup.locator("div.overflow-y-auto").filter({ has: page.getByText("Sakit ke-2 bulan ini", { exact: true }) });
      expect(await isi.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(0);
      await expect(terakhir).not.toBeInViewport();
      await terakhir.scrollIntoViewIfNeeded();
      expect(await isi.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
      await expect(terakhir).toBeInViewport({ ratio: 1 });
      await expect(tutup).toBeInViewport({ ratio: 1 });
    }
    await page.keyboard.press("Escape");
    await expect(popup).toBeHidden();
    await expect(pemicu).toBeFocused();
    await pemicu.click();
    await tutup.click();
    await expect(pemicu).toBeFocused();
  });
}


test("Popup pengajuan menyusun banding dan kelompok bukti", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const rpc = {
    peran_saya: "crew", hrd_team_outlet: true, hrd_boleh_ajukan_kompensasi: true,
    hrd_m2_daftar: [{ id: "banding-uji", nomor: "BD-20261216-001", nama: "Kru Uji",
      jenis: "banding", rincian: "lupa_absen", sebab: null, status: "Disetujui", tanggal: "2026-12-16",
      alasan: "Alasan banding sintetis", info: "Koreksi masuk TF 2", bukti: ["ajuan/bukti-1.png"], nominal: 25000,
      masuk: "08:00:00", pulang: "17:00:00", nama_absen: "Staf Uji", nama_penerima: "Penerima Uji", catatan: "Catatan keputusan sintetis" }],
  };
  for (const [nama, json] of Object.entries(rpc)) await page.route("**/rpc/" + nama, (r) => r.fulfill({ json }));
  await page.goto("/outlet/pengajuan-saya/");
  const pemicu = page.getByRole("button", { name: "Lihat BD-20261216-001" });
  await pemicu.click();
  const popup = page.getByRole("dialog", { name: "Pengajuan saya", exact: true });
  await expectRincian(popup, [
    "Pengaju", "Kru Uji", "No. pengajuan", "BD-20261216-001", "Tanggal", "16/12/2026",
    "Jenis", "Banding · Tidak absen / lupa absen", "Jam", "08:00–17:00", "Yang tidak masuk", "Staf Uji",
    "Penerima", "Penerima Uji", "Nominal", "Rp25.000",
  ]);
  const info = popup.locator("div.rounded-lg.border").filter({ has: page.getByText(JUDUL_INFO, { exact: true }) });
  await expect(info.locator("p")).toHaveText([JUDUL_INFO, "Koreksi masuk TF 2"]);
  const catatan = popup.locator("div.rounded-lg.border").filter({ has: page.getByText("Catatan pemeriksa", { exact: true }) });
  await expect(catatan.locator("p")).toHaveText(["Catatan pemeriksa", "Catatan keputusan sintetis"]);
  await expect(popup.getByRole("heading", { name: "Bukti", exact: true })).toBeVisible();
  await expect(popup.getByRole("button", { name: "Lihat bukti 1", exact: true })).toBeVisible();
});


const kompensasi = {
  id: "kompensasi-uji", nomor: "KP-20261216-001", nama: "Pengaju Uji",
  jenis: "kompensasi", rincian: "tidak_masuk", sebab: null, status: "Menunggu HRD", tanggal: "2026-12-16",
  alasan: "Kompensasi untuk petugas pengganti jadwal.", info: "Sakit ke-2 bulan ini", bukti: [], nominal: 25000,
  nama_absen: "Staf Uji", nama_penerima: null,
};
const berkasBukti = "ajuan/bukti-1.png";

async function tiruRpc(page: Page, rpc: Record<string, unknown>) {
  for (const [nama, json] of Object.entries(rpc)) await page.route("**/rpc/" + nama, (r) => r.fulfill({ json }));
}

async function bukaKeputusan(page: Page, info = kompensasi.info, aksi: "Setujui" | "Tolak" = "Setujui") {
  await tiruRpc(page, { hrd_m2_daftar: [{ ...kompensasi, info, bukti: [berkasBukti] }], hrd_m2_penerima: [] });
  await page.goto("/head-office/verifikasi-pengajuan/");
  await page.getByRole("searchbox", { name: "Cari nama atau nomor" }).fill("KP-20261216-001");
  await page.getByRole("button", { name: "Aksi KP-20261216-001" }).click();
  await page.getByRole("menuitem", { name: aksi, exact: true }).click();
  return page.getByRole("dialog", { name: aksi + " pengajuan", exact: true });
}

test("Popup keputusan mempertahankan bukti, isian, dan aksi Batal", async ({ page }) => {
  const popup = await bukaKeputusan(page);
  await expectRincian(popup, [
    "Pengaju", "Pengaju Uji", "No. pengajuan", "KP-20261216-001", "Tanggal", "16/12/2026",
    "Jenis", "Kompensasi · Tidak masuk", "Yang tidak masuk", "Staf Uji", "Nominal", "Rp25.000",
  ]);
  const info = popup.locator("div.rounded-lg.border").filter({ has: page.getByText(JUDUL_INFO, { exact: true }) });
  await expect(info.locator("p")).toHaveText([JUDUL_INFO, "Sakit ke-2 bulan ini"]);
  await expect(popup.getByRole("heading", { name: "Bukti", exact: true })).toHaveCount(0);
  await page.route("**/storage/v1/object/sign/**/" + berkasBukti, (r) => r.fulfill({ status: 404, json: { message: "Bukti uji tidak tersedia" } }));
  const permintaanBukti = page.waitForRequest("**/storage/v1/object/sign/**/" + berkasBukti);
  await popup.getByRole("button", { name: "Lihat bukti 1", exact: true }).click();
  await permintaanBukti;
  await expect(popup.getByText("Bukti belum bisa dibuka. Coba lagi.")).toBeVisible();
  await expect(popup.getByRole("textbox", { name: "Catatan (opsional)" })).toBeVisible();
  await expect(popup.getByRole("button", { name: "Batal", exact: true })).toBeVisible();
  await expect(popup.getByRole("button", { name: "Setujui", exact: true })).toBeVisible();
  await popup.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(popup).toBeHidden();
});

test("Popup keputusan menyembunyikan blok informasi saat kosong", async ({ page }) => {
  const popup = await bukaKeputusan(page, null);
  await expect(popup.getByText(JUDUL_INFO, { exact: true })).toHaveCount(0);
  await expect(popup.locator("div.rounded-lg.border")).toHaveCount(0);
  await popup.getByRole("button", { name: "Batal", exact: true }).click();
});

async function tangkapPopup(page: Page, popup: Locator, nama: string) {
  await expect(popup).toBeVisible();
  const info = popup.locator("div.rounded-lg.border").filter({ has: page.getByText(JUDUL_INFO, { exact: true }) });
  await expect(info.locator("p")).toHaveText([JUDUL_INFO, "Sakit ke-2 bulan ini"]);
  const { width, height } = page.viewportSize()!;
  for (const tema of ["terang", "gelap"]) {
    await page.locator("html").evaluate((el, gelap) => el.classList.toggle("dark", gelap), tema === "gelap");
    await page.screenshot({ path: `${process.env.P127_GAMBAR}/${nama}-${width}x${height}-${tema}.png`, animations: "disabled" });
  }
}

for (const [width, height] of [[1280, 720], [360, 800], [360, 520]]) {
  test(`Tangkapan BUG-77 ${width}x${height}`, async ({ page }, proyek) => {
    test.skip(!process.env.P127_GAMBAR || proyek.project.name !== `chromium-${width}`, "Khusus tangkapan sesuai ukuran profil.");
    await page.setViewportSize({ width, height });
    const banding = {
      ...kompensasi, id: "banding-uji", nomor: "BD-20261216-001", jenis: "banding", rincian: "lupa_absen",
      tanggal: "2026-12-16", status: "Disetujui", nama_absen: null, nominal: null, bukti: [berkasBukti],
      alasan: "Saya sudah bekerja sesuai jadwal dan menyertakan bukti kehadiran.", masuk: "08:00", pulang: "17:00",
    };
    await tiruRpc(page, {
      hrd_team_outlet: true, hrd_boleh_ajukan_kompensasi: true, hrd_m2_daftar: [kompensasi, banding],
    });
    await page.goto("/outlet/pengajuan-saya/");
    for (const [nama, nomor] of [["pengajuan-kompensasi", kompensasi.nomor], ["pengajuan-banding", banding.nomor]]) {
      await page.getByRole("button", { name: "Lihat " + nomor, exact: true }).click();
      const popup = page.getByRole("dialog", { name: "Pengajuan saya", exact: true });
      await tangkapPopup(page, popup, nama);
      await popup.getByRole("button", { name: "Tutup", exact: true }).click();
    }

    const keputusan = await bukaKeputusan(page);
    await tangkapPopup(page, keputusan, "verifikasi-setujui");
    await keputusan.getByRole("button", { name: "Batal", exact: true }).click();

    const tolak = await bukaKeputusan(page, kompensasi.info, "Tolak");
    await tangkapPopup(page, tolak, "verifikasi-tolak");
    await tolak.getByRole("button", { name: "Batal", exact: true }).click();

    const finance = {
      ...kompensasi, mulai: kompensasi.tanggal, status: "Disetujui", nama_penerima: "Penerima Uji",
      jabatan: "Staf", outlet: "Outlet Uji", outlet_id: "01", bank: "Bank Contoh", lengkap: false,
      dibayar_pada: null, pemulihan: [],
    };
    await tiruRpc(page, {
      hrd_p57_baca: { rekening: [], voucher: [], freelance: [], transfer: [] },
      hrd_p57_kompensasi: [finance], hrd_m2_daftar: [finance],
    });
    await page.route("**/functions/v1/periode-gaji", (r) => r.fulfill({ json: { bulan: "2026-12-01", orang: [], bayar: [] } }));
    await page.goto("/head-office/transfer-karyawan/?bulan=2026-12&tab=kompensasi");
    const tabel = page.getByRole("table", { name: "Kompensasi", exact: true });
    await tabel.getByRole("button", { name: "Aksi " + finance.nomor, exact: true }).click();
    await page.getByRole("menuitem", { name: "Lihat detail pengajuan", exact: true }).click();
    await tangkapPopup(page, page.getByRole("dialog", { name: "Kompensasi", exact: true }), "finance-kompensasi");
  });
}
