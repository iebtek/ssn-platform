import { expect, test, type Locator, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const JUDUL_INFO = "Informasi pemeriksaan";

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
  alasan: "Kompensasi untuk petugas pengganti jadwal.", info: null, bukti: [], nominal: 25000,
  nama_absen: "Staf Uji", nama_penerima: null,
};
const berkasBukti = "ajuan/bukti-1.png";

async function tiruRpc(page: Page, rpc: Record<string, unknown>) {
  for (const [nama, json] of Object.entries(rpc)) await page.route("**/rpc/" + nama, (r) => r.fulfill({ json }));
}

async function bukaKeputusan(page: Page) {
  await tiruRpc(page, { hrd_m2_daftar: [{ ...kompensasi, bukti: [berkasBukti] }], hrd_m2_penerima: [] });
  await page.goto("/head-office/verifikasi-pengajuan/");
  await page.getByRole("searchbox", { name: "Cari nama atau nomor" }).fill("KP-20261216-001");
  await page.getByRole("button", { name: "Aksi KP-20261216-001" }).click();
  await page.getByRole("menuitem", { name: "Setujui", exact: true }).click();
  return page.getByRole("dialog", { name: "Setujui pengajuan", exact: true });
}

test("Popup keputusan mempertahankan bukti, isian, dan aksi Batal", async ({ page }) => {
  const popup = await bukaKeputusan(page);
  await expectRincian(popup, [
    "Pengaju", "Pengaju Uji", "No. pengajuan", "KP-20261216-001", "Tanggal", "16/12/2026",
    "Jenis", "Kompensasi · Tidak masuk", "Yang tidak masuk", "Staf Uji", "Nominal", "Rp25.000",
  ]);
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
