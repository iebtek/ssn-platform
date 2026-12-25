import { expect, test, type Page, type Route } from "@playwright/test";
import { createRequire } from "node:module";
import { storagePeran } from "./local-auth.mjs";
import { geserKeUjung } from "./status-kanan";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const awal = "/head-office/transfer-karyawan/?bulan=2025-02";
const tujuan = { bank: "Bank Contoh", akhir: "9000", lengkap: true, akun: "Akun Uji" };
const pegawai = Array.from({ length: 27 }, (_, i) => ({
  id: "P57-" + i, nama: "Karyawan Uji " + String(i + 1).padStart(2, "0"), jabatan: "Staff",
  outlet_id: i === 0 ? "01" : "02", outlet: i === 0 ? "Outlet 01" : "Outlet 02",
  nominal: { tf1: 100000, tf2: 50000 }, hasil: null, riwayatTransfer: false,
}));
const pembayaran = {
  id: "p57-uji", karyawan_id: "P57-0", jenis: "tf2", voucher_id: null,
  nominal: 50000, tanggal: "2025-02-05", biaya_admin: 2500, batal: false,
  nomor: "TK-UJI", wallet_bayar: "wallet-uji", akun: "Akun Uji", akun_id: "uji",
  kategori_id: "kategori-uji", status_wallet: "gagal", pesan_wallet: "Wallet belum selesai.",
  bukti: "bukti-uji.pdf",
};
const shift = { ...tujuan, id: "shift-uji", nama: "Freelance Uji", jabatan: "Freelance",
  outlet_id: "02", outlet: "Outlet 02", mulai: "2025-02-02T08:00:00Z", nominal: 35000, dibayar_pada: null };
const kompensasi = { ...tujuan, id: "kompensasi-uji", nomor: "KP-UJI", nama: "Penyelia Uji", jabatan: "SPV",
  outlet_id: "01", outlet: "Outlet 01", mulai: "2025-02-04", nominal: 40000, dibayar_pada: null, pemulihan: [] };
const voucher = [
  { id: 1, karyawan_id: "P57-0", voucher: 1, nama: pegawai[0].nama, jabatan: "Staff",
    outlet: "Outlet 01", outlet_id: "01", nominal: 20000, ...tujuan, dibayar_pada: null },
  { id: 2, karyawan_id: "P57-1", voucher: 2, nama: pegawai[1].nama, jabatan: "Staff",
    outlet: "Outlet 02", outlet_id: "02", nominal: 20000, ...tujuan,
    lengkap: false, akhir: null, dibayar_pada: null },
];

async function fixture(page: Page) {
  await page.route("**/functions/v1/periode-gaji", (r) => r.fulfill({ json: {
    bulan: "2025-02-01", orang: pegawai, bayar: [{ karyawan_id: "P57-0", tahap: 2, status: "dibayar" }],
  } }));
  await page.route("**/rest/v1/rpc/hrd_p57_baca", (r) => r.fulfill({ json: {
    rekening: pegawai.map(({ id }) => ({ id, ...tujuan })), voucher, freelance: [shift], transfer: [pembayaran],
  } }));
  await page.route("**/rest/v1/rpc/hrd_p57_kompensasi", (r) => r.fulfill({ json: [kompensasi] }));
  await page.route("**/rest/v1/rpc/hrd_m2_daftar", (r) => {
    expect(r.request().postDataJSON().data).toEqual({ lingkup: "finance", id: kompensasi.id });
    return r.fulfill({ json: [{ ...kompensasi, jenis: "kompensasi", rincian: "tidak_hadir", status: "Disetujui",
      tanggal: kompensasi.mulai, alasan: "Alasan pengajuan uji", nama_absen: "Staf Uji", nama_penerima: kompensasi.nama,
      bukti: ["ajuan/bukti-uji.jpg"], bukti_tf: null }] });
  });
}

async function fixtureP119(page: Page) {
  const kini = {
    id: "P119-kini", nama: "Karyawan Uji P119", jabatan: "Staff", outlet_id: "01", outlet: "Outlet 01",
    nominal: { tf1: 100000, tf2: 0 }, hasil: null, riwayatTransfer: false,
  };
  const zero = { ...tujuan, id: "P119-zero", nama: "Freelance Nol", jabatan: "Freelance", outlet_id: "02", outlet: "Outlet 02",
    mulai: "2025-03-02T08:00:00Z", nominal: 0, dibayar_pada: null };
  const positive = { ...zero, id: "P119-positive", nama: "Freelance Positif", nominal: 35000 };
  let keadaan: "ada" | "kosong" | "galat" = "ada";
  await page.route("**/functions/v1/periode-gaji", (r) => {
    const bulan = r.request().postDataJSON().bulan;
    if (bulan === "2024-12-01") {
      if (keadaan === "galat") return r.fulfill({ status: 503, json: { pesan: "Galat sintetis" } });
      return r.fulfill({ json: { bulan, orang: keadaan === "kosong" ? [] : [
        { ...kini, id: "P119-lalu-1", nama: "Karyawan Lama Uji", nominal: { tf1: 100000, tf2: 50000 } },
        { ...kini, id: "P119-lalu-2", nama: "Karyawan Lunas Uji", nominal: { tf1: 0, tf2: 50000 } },
      ], bayar: [{ karyawan_id: "P119-lalu-1", tahap: 1, status: "menunggu" }] } });
    }
    return r.fulfill({ json: { bulan, orang: [kini], bayar: [] } });
  });
  await page.route("**/rest/v1/rpc/hrd_p57_baca", (r) => r.fulfill({ json: {
    rekening: [{ id: kini.id, ...tujuan }], voucher: [], freelance: [zero, positive],
    transfer: r.request().postDataJSON().data.bulan === "2024-12-01" ? [{ ...pembayaran, karyawan_id: "P119-lalu-2" }] : [],
  } }));
  await page.route("**/rest/v1/rpc/hrd_p57_kompensasi", (r) => r.fulfill({ json: [] }));
  await page.route("**/rest/v1/rpc/fin_ringkasan_wallet", (r) => r.fulfill({ json: { menunggu: 0, terputus_pada: null } }));
  return { zero, positive, ubah: (nilai: typeof keadaan) => { keadaan = nilai; } };
}

async function gambar(page: Page, layar: string) {
  if (!process.env.P57_GAMBAR) return;
  const ukuran = page.viewportSize()!;
  try {
    for (const gelap of [false, true]) {
      await page.evaluate((nilai) => document.documentElement.classList.toggle("dark", nilai), gelap);
      await page.screenshot({ path: `${process.env.P57_GAMBAR}/${layar}-${ukuran.width}x${ukuran.height}-${gelap ? "gelap" : "terang"}.png`,
        animations: "disabled" });
    }
  } finally { await page.evaluate(() => document.documentElement.classList.remove("dark")); }
}

test.beforeEach(async ({ page }) => {
  const width = page.viewportSize()!.width;
  await page.setViewportSize({ width, height: width === 360 ? 800 : 720 });
});

test("P57 lima tab memakai tabel, filter dan menu bersama", async ({ page }) => {
  await fixture(page);
  await page.goto(awal + "&tahap=1");
  const tabel = page.getByRole("table", { name: "Pembayaran karyawan" });
  const filter = page.getByRole("toolbar", { name: "Pencarian dan filter Pembayaran karyawan" });
  const cari = filter.getByRole("searchbox", { name: "Cari nama" });
  await expect(tabel.getByText(pegawai[0].nama)).toBeVisible();
  await expect(page.getByRole("tab", { name: "Gaji TF 1 27" })).toHaveAttribute("aria-selected", "true");
  await expect(tabel.getByRole("columnheader", { name: "Akun Wallet" })).toHaveCount(0);
  const urutan = await tabel.getByRole("columnheader").allTextContents();
  expect(urutan[0]).toBe("Nama");
  expect(urutan.slice(-3)).toEqual(["Status bayar", "Status Wallet", "Aksi"]);
  await expect(page.getByRole("navigation", { name: "Pagination tabel" })).toBeVisible();
  const muat = await page.evaluate(() => ({ layar: window.innerWidth, halaman: document.documentElement.scrollWidth }));
  expect(muat.halaman).toBeLessThanOrEqual(muat.layar);
  if (page.viewportSize()!.width === 360) {
    expect(await tabel.evaluate((el) => {
      const kotak = el.closest<HTMLElement>('[data-slot="table-container"]')!;
      return kotak.scrollWidth > kotak.clientWidth && getComputedStyle(el.querySelector("th")!).position === "sticky";
    })).toBe(true);
  }
  await gambar(page, "transfer-tf1");

  await cari.fill("01");
  await expect(page.getByRole("tab", { name: "Gaji TF 1 1" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Pagination tabel" })).toHaveCount(0);
  await expect(tabel.getByText(pegawai[1].nama)).toHaveCount(0);
  await gambar(page, "transfer-saring");
  await filter.getByRole("button", { name: "Kolom", exact: true }).click();
  await gambar(page, "transfer-kolom");
  await page.keyboard.press("Escape");

  await page.getByRole("tab", { name: /Gaji TF 2/ }).click();
  await expect(tabel.getByText("Sudah dibayar")).toBeVisible();
  await expect(page.getByText("Total biaya admin").getByText(/2\.500/)).toBeVisible();
  await expect(filter.getByRole("button", { name: "Filter Voucher" })).toHaveCount(0);
  await cari.clear();
  await gambar(page, "transfer");
  const menu = tabel.getByRole("button", { name: "Aksi " + pegawai[0].nama });
  await menu.click();
  await expect(page.getByRole("menuitem", { name: "Coba lagi catat Wallet" })).toBeVisible();
  await gambar(page, "transfer-menu");
  await page.getByRole("menuitem", { name: "Ganti bukti" }).click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Ganti bukti" })).toBeVisible();
  await gambar(page, "transfer-ganti");
  await page.getByRole("button", { name: "Batal", exact: true }).click();
  await menu.click();
  await page.getByRole("menuitem", { name: "Batalkan transfer" }).click();
  await expect(page.getByRole("button", { name: "Batalkan", exact: true })).toBeDisabled();
  await gambar(page, "transfer-batal");
  await page.getByRole("button", { name: "Batal", exact: true }).click();

  await page.getByRole("tab", { name: /Seblak Berkah/ }).click();
  await expect(filter.getByRole("button", { name: "Filter Voucher" })).toBeVisible();
  const kosong = tabel.getByRole("row").filter({ hasText: pegawai[1].nama });
  await expect(kosong.getByText("Rekening kosong")).toBeVisible();
  await expect(kosong.getByRole("button", { name: /^Aksi / })).toHaveCount(0);
  await gambar(page, "transfer-berkah");
  await tabel.getByRole("button", { name: "Aksi " + pegawai[0].nama }).click();
  await page.getByRole("menuitem", { name: "Bayar" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Bayar" })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Bayar", exact: true })).toBeDisabled();
  await gambar(page, "transfer-unggah");

  await dialog.getByRole("button", { name: "Batal", exact: true }).click();
  await page.getByRole("tab", { name: /Freelance/ }).click();
  await expect(tabel.getByText(shift.nama, { exact: true })).toBeVisible();
  await expect(tabel.getByText(/Outlet 02/)).toBeVisible();
  await gambar(page, "transfer-fl");
  await page.getByRole("tab", { name: /Kompensasi/ }).click();
  const tabelKomp = page.getByRole("table", { name: "Kompensasi", exact: true });
  await expect(tabelKomp.getByText("KP-UJI", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Aksi KP-UJI" })).toBeVisible();
  await page.getByRole("button", { name: "Aksi KP-UJI" }).click();
  await page.getByRole("menuitem", { name: "Lihat detail pengajuan", exact: true }).click();
  const detail = page.getByRole("dialog", { name: "Kompensasi" });
  await expect(detail.getByText("Alasan pengajuan uji", { exact: true })).toBeVisible();
  await expect(detail.getByText(/Kompensasi ·/)).toBeVisible();
  await expect(detail.getByText("Yang tidak masuk", { exact: true })).toBeVisible();
  await expect(detail.getByText("Staf Uji", { exact: true })).toBeVisible();
  const rincian = detail.locator("dl");
  await expect(rincian.locator("dt")).toHaveText(["Pengaju", "No. pengajuan", "Tanggal", "Jenis", "Yang tidak masuk", "Penerima", "Nominal"]);
  await expect(rincian.locator("dd")).toHaveText([kompensasi.nama, kompensasi.nomor, "04/02/2025", "Kompensasi · 1 orang tidak masuk", "Staf Uji", kompensasi.nama, "Rp40.000"]);
  await expect(rincian.locator("dt").nth(4)).toHaveText("Yang tidak masuk");
  await expect(rincian.locator("dd").nth(4)).toHaveText("Staf Uji");
  await expect(rincian.locator("dt").nth(5)).toHaveText("Penerima");
  await expect(rincian.locator("dd").nth(5)).toHaveText(kompensasi.nama);
  await expect(detail.getByRole("button", { name: "Lihat bukti 1", exact: true })).toBeVisible();
  await gambar(page, "transfer-detail-komp");
  await detail.getByRole("button", { name: "Tutup", exact: true }).click();
  await page.getByRole("tab", { name: /Gaji TF 1/ }).click();
  await expect(tabel.getByText(pegawai[0].nama)).toBeVisible();
  const judulTransfer = await page.getByRole("heading", { name: "Pembayaran karyawan", exact: true }).boundingBox();
  const cariTransfer = await cari.boundingBox();
  const tepiTransfer = await tabel.boundingBox();
  await page.goto("/central-kitchen/supplier/");
  const utama = page.getByRole("main");
  const judulSupplier = utama.getByRole("heading", { level: 1 });
  const filterSupplier = utama.getByRole("toolbar", { name: /Pencarian dan filter/ });
  const cariSupplier = filterSupplier.getByRole("textbox", { name: /^Cari/ }).or(filterSupplier.getByRole("searchbox", { name: /^Cari/ }));
  await expect(cariSupplier).toBeVisible();
  const kotakSupplier = await cariSupplier.boundingBox();
  expect(Math.abs(cariTransfer!.width - kotakSupplier!.width)).toBeLessThanOrEqual(2);
  expect(Math.abs(judulTransfer!.x - (await judulSupplier.boundingBox())!.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(tepiTransfer!.x - (await utama.getByRole("table").boundingBox())!.x)).toBeLessThanOrEqual(2);
});

test("P119 bulan berjalan, banner tagihan lama dan Freelance Rp0", async ({ page }, info) => {
  await page.clock.setFixedTime(new Date("2024-12-31T18:00:00Z"));
  const data = await fixtureP119(page);
  await page.goto("/head-office/transfer-karyawan/");
  const bulan = page.getByRole("button", { name: "Bulan periode" });
  for (const tab of [/Gaji TF 1/, /Freelance/, /Seblak Berkah/, /Kompensasi/, /Gaji TF 2/]) {
    const pilih = page.getByRole("tab", { name: tab });
    await pilih.click();
    await expect(pilih).toHaveAttribute("aria-selected", "true");
    await expect(bulan).toContainText("Januari 2025");
    expect(new URL(page.url()).searchParams.has("bulan")).toBe(false);
  }
  const banner = page.getByText("2 tagihan gaji bulan lalu belum dibayar", { exact: true });
  await expect(banner).toBeVisible();
  await gambar(page, "p119-banner");
  await page.getByRole("searchbox", { name: "Cari nama", exact: true }).fill("Tidak ada");
  await expect(banner).toBeVisible();
  await page.getByRole("link", { name: "Lihat Desember", exact: true }).click();
  await expect(page).toHaveURL(/bulan=2024-12&tab=tf2&status=belum_dibayar/);
  await expect(page.getByRole("button", { name: "Filter Status bayar 1 dipilih", exact: true })).toBeVisible();
  const tabel = page.getByRole("table", { name: "Pembayaran karyawan" });
  await expect(tabel.getByText("Karyawan Lama Uji", { exact: true })).toBeVisible();
  await expect(tabel.getByText("Karyawan Lunas Uji", { exact: true })).toHaveCount(0);
  await page.getByRole("tab", { name: /Gaji TF 1/ }).click();
  await expect(bulan).toContainText("Desember 2024");
  await expect(tabel.getByText("Karyawan Lama Uji", { exact: true })).toBeVisible();

  data.ubah("galat");
  await page.goto("/head-office/transfer-karyawan/?tab=freelance");
  const galat = page.getByRole("alert").filter({ hasText: "Tagihan gaji bulan lalu belum bisa dimuat" });
  await expect(galat).toBeVisible();
  await expect(banner).toHaveCount(0);
  await expect(page.getByRole("tab", { name: /Freelance/ })).toHaveAttribute("aria-selected", "true");
  await gambar(page, "p119-banner-galat");
  data.ubah("kosong");
  await galat.getByRole("button", { name: "Coba lagi" }).click();
  await expect(galat).toHaveCount(0);
  await expect(banner).toHaveCount(0);
  await gambar(page, "p119-tanpa-banner");
  const nol = page.getByRole("row").filter({ hasText: data.zero.nama });
  await expect(nol.getByRole("button", { name: "Bayar " + data.zero.nama, exact: true })).toBeDisabled();
  await expect(nol.getByText("Nominal Rp0", { exact: true })).toBeVisible();
  await geserKeUjung(tabel);
  const status = await nol.getByText("Belum dibayar", { exact: true }).boundingBox();
  const aksiNol = await nol.getByRole("cell").last().boundingBox();
  expect(status!.x + status!.width).toBeLessThanOrEqual(aksiNol!.x + 1);
  await gambar(page, "p119-freelance-nol");
  const positif = page.getByRole("row").filter({ hasText: data.positive.nama });
  await positif.getByRole("button", { name: "Aksi " + data.positive.nama, exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Bayar", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  await info.attach("periode-WIB", { body: "31 Desember 18.00 UTC = 1 Januari WIB, tagihan ditarik dari Desember.", contentType: "text/plain" });
});

test("P119 pemilih bukti Bayar dapat dipakai di dialog HP pendek", async ({ page }) => {
  await fixture(page);
  let kiriman = 0;
  let ukuranFoto = 0;
  let lanjut!: () => void;
  const tertahan = new Promise<void>((resolve) => { lanjut = resolve; });
  await page.route("**/storage/v1/object/hrd-bukti-transfer/**", (r) => {
    ukuranFoto = r.request().postDataBuffer()?.length ?? 0;
    return r.fulfill({ json: { Key: "bukti-uji" } });
  });
  await page.route("**/rest/v1/rpc/hrd_p57_bayar_freelance", async (r) => {
    kiriman++;
    await tertahan;
    await r.fulfill({ json: null });
  });
  await page.goto(awal + "&tab=freelance");
  await page.getByRole("button", { name: "Aksi " + shift.nama }).click();
  await page.getByRole("menuitem", { name: "Bayar", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Bayar" });
  const pilih = dialog.getByRole("button", { name: "Pilih berkas" });
  const bayar = dialog.getByRole("button", { name: "Bayar", exact: true });
  const input = dialog.locator('input[type="file"]');
  await expect(input).toBeHidden();
  await expect(dialog.getByText(shift.nama, { exact: true })).toBeVisible();
  await expect(dialog.getByText("Rp35.000", { exact: true })).toBeVisible();
  await expect(bayar).toBeDisabled();
  await gambar(page, "p119-bukti-kosong");
  await input.setInputFiles({ name: "contoh.txt", mimeType: "text/plain", buffer: Buffer.from("uji") });
  await expect(dialog.getByRole("alert")).toContainText("JPG, PNG, WebP, atau PDF");
  await expect(bayar).toBeDisabled();
  await gambar(page, "p119-bukti-galat");
  await input.setInputFiles({ name: "besar.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(4_194_305) });
  await expect(dialog.getByRole("alert")).toContainText("maksimal 4 MB");
  const nama = "bukti-pembayaran-freelance-sintetis-dengan-nama-berkas-panjang.pdf";
  const pdf = { name: nama, mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\nBukti uji") };
  await pilih.focus();
  const pemilih = page.waitForEvent("filechooser");
  await pilih.press("Enter");
  await (await pemilih).setFiles(pdf);
  await expect(bayar).toBeEnabled();
  await input.dispatchEvent("cancel");
  const pilihan = dialog.getByRole("button", { name: nama, exact: true });
  await expect(pilihan).toBeVisible();
  await pilihan.click();
  if (await pilihan.evaluate((el) => el.scrollWidth > el.clientWidth))
    await expect(page.getByRole("tooltip")).toContainText(nama);
  await gambar(page, "p119-bukti-terpilih");
  await dialog.getByRole("button", { name: "Hapus berkas" }).click();
  await expect(pilih).toBeFocused();
  await expect(bayar).toBeDisabled();
  await input.setInputFiles(pdf);
  await expect(bayar).toBeEnabled();
  if (page.viewportSize()?.width === 360) await page.setViewportSize({ width: 360, height: 520 });
  await expect(bayar).toBeInViewport();
  const png = Buffer.from(await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 32;
    return canvas.toDataURL("image/png").split(",")[1];
  }), "base64");
  await input.setInputFiles({ name: "foto-uji.png", mimeType: "image/png", buffer: Buffer.concat([png, Buffer.alloc(4_194_304)]) });
  await expect(bayar).toBeEnabled();
  await bayar.click();
  try {
    await expect.poll(() => kiriman).toBe(1);
    expect(ukuranFoto).toBeGreaterThan(0);
    expect(ukuranFoto).toBeLessThan(4_194_304);
    await expect(pilih).toBeDisabled();
    await expect(bayar).toBeDisabled();
    await expect(dialog.getByRole("button", { name: "Batal", exact: true })).toBeDisabled();
    await gambar(page, "p119-bukti-sibuk");
  } finally { lanjut(); }
  await expect(dialog).toHaveCount(0);
});

for (const peran of ["finance", "manager"] as const) {
  test.describe("P119 · " + peran, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran)) });
    test("izin aksi pembayaran dan pembatalan", async ({ page }) => {
      await fixture(page);
      await page.goto(awal + "&tab=tf2");
      await page.getByRole("button", { name: "Aksi " + pegawai[0].nama, exact: true }).click();
      await expect(page.getByRole("menuitem", { name: "Lihat bukti", exact: true })).toBeVisible();
      await expect(page.getByRole("menuitem", { name: "Ganti bukti", exact: true })).toHaveCount(peran === "finance" ? 1 : 0);
      await expect(page.getByRole("menuitem", { name: "Batalkan transfer", exact: true })).toHaveCount(peran === "manager" ? 1 : 0);
      await gambar(page, "p119-aksi-" + peran);
      await page.keyboard.press("Escape");
      await page.getByRole("tab", { name: /Freelance/ }).click();
      const aksi = page.getByRole("button", { name: "Aksi " + shift.nama, exact: true });
      if (peran === "finance") {
        await aksi.click();
        await page.getByRole("menuitem", { name: "Bayar", exact: true }).click();
        await expect(page.getByRole("dialog", { name: "Bayar" })).toBeVisible();
        await gambar(page, "p119-bayar-finance");
      } else {
        await expect(aksi).toHaveCount(0);
      }
    });
  });
}

for (const kasus of [
  { tab: "tf1", label: "Gaji", aksi: pegawai[0].nama, nominal: 100000, simpan: "**/functions/v1/wallet-kirim" },
  { tab: "freelance", label: "Freelance", aksi: shift.nama, nominal: shift.nominal, simpan: "**/rest/v1/rpc/hrd_p57_bayar_freelance" },
  { tab: "seblak_berkah", label: "Voucher", aksi: pegawai[0].nama, nominal: 20000, simpan: "**/rest/v1/rpc/hrd_p57_bayar_voucher" },
  { tab: "kompensasi", label: "Kompensasi", aksi: kompensasi.nomor, nominal: kompensasi.nominal, simpan: "**/rest/v1/rpc/hrd_m2_transfer" },
]) {
  test("P57 " + kasus.label + " pulih setelah respons simpan dan ganti bukti terputus", async ({ page }, info) => {
    const komp = kasus.tab === "kompensasi";
    const gaji = kasus.tab === "tf1";
    const jenis = kasus.tab;
    const pesan = "Pembayaran sudah tersimpan dengan isian berbeda. Buka Ganti bukti untuk mengubahnya.";
    type Kiriman = { id: string; bukti: string; tanggal: string; biaya_admin: number; nominal_tampil: number; versi_bukti?: string };
    let terbayar: Kiriman | undefined;
    let pengganti: Kiriman | undefined;
    let unggahan = 0;
    const diterima: Kiriman[] = [];
    const lookupKompensasi: string[] = [];
    if (komp) await page.clock.setFixedTime(new Date("2025-02-05T06:00:00Z"));

    async function catat(r: Route, ganti: boolean) {
      const body = r.request().postDataJSON();
      const kirim: Kiriman = body.data ?? body;
      const lama = ganti ? pengganti : terbayar;
      diterima.push(kirim);
      if (!lama) {
        if (ganti) {
          expect(kirim.versi_bukti).toBe(terbayar?.bukti);
          pengganti = kirim;
        } else terbayar = kirim;
        await r.abort("connectionreset");
      } else if (JSON.stringify(lama) === JSON.stringify(kirim)) {
        await r.fulfill({ json: gaji && !ganti ? lama.id : null });
      } else {
        const tersimpan = { tanggal: lama.tanggal, biaya_admin: lama.biaya_admin };
        await r.fulfill({ status: gaji && !ganti ? 409 : 400,
          json: gaji && !ganti ? { pesan, tersimpan } : { code: "P0001", message: pesan,
            hint: "P57_SUDAH_TERSIMPAN", details: JSON.stringify(tersimpan) } });
      }
    }

    await page.route(kasus.simpan, (r) => catat(r, false));
    await page.route("**/rest/v1/rpc/" + (komp ? "hrd_p57_ganti_bukti_kompensasi" : "hrd_p57_ganti_bukti"),
      (r) => catat(r, true));
    await page.route("**/storage/v1/object/" + (komp ? "hrd-bukti-pengajuan" : "hrd-bukti-transfer") + "/**", (r) => {
      unggahan++;
      return r.fulfill({ json: { Key: "bukti-uji" } });
    });
    if (gaji) {
      const { PDFDocument } = createRequire(process.cwd() + "/apps/web/package.json")("pdf-lib") as typeof import("../apps/web/node_modules/pdf-lib");
      const pdf = await PDFDocument.create();
      pdf.addPage([300, 400]).drawText("Bukti sintetis");
      const isiPdf = Buffer.from(await pdf.save());
      await page.route("**/storage/v1/object/sign/hrd-bukti-transfer/**", (r) =>
        r.fulfill({ json: { signedURL: "/object/sign/hrd-bukti-transfer/bukti-uji.pdf?uji=1" } }));
      await page.route("**/storage/v1/object/sign/hrd-bukti-transfer/bukti-uji.pdf?uji=1", (r) => r.fulfill({
        contentType: "application/pdf", headers: { "Access-Control-Allow-Origin": "*" }, body: isiPdf,
      }));
    }
    await page.route("**/functions/v1/periode-gaji", (r) => r.fulfill({ json: {
      bulan: "2025-02-01", orang: [pegawai[0]], bayar: [],
    } }));
    await page.route("**/rest/v1/rpc/hrd_p57_baca", (r) => {
      const p = pengganti ?? terbayar;
      return r.fulfill({ json: {
        rekening: [{ id: pegawai[0].id, ...tujuan }], voucher, freelance: [shift],
        transfer: p && !komp ? [{ ...pembayaran, ...p, jenis, nominal: kasus.nominal,
          voucher_id: jenis === "seblak_berkah" ? 1 : null, shift_id: jenis === "freelance" ? shift.id : null }] : [],
      } });
    });
    await page.route("**/rest/v1/rpc/hrd_p57_kompensasi", (r) => {
      if (!komp) return r.fulfill({ json: [] });
      const { id, bulan } = r.request().postDataJSON().data;
      const p = pengganti ?? terbayar;
      if (id) {
        lookupKompensasi.push(id);
        if (id !== kompensasi.id || !p) return r.fulfill({ json: [] });
      } else if (p && !p.tanggal.startsWith(bulan.slice(0, 7))) {
        return r.fulfill({ json: [] });
      }
      return r.fulfill({ json: [{ ...kompensasi, mulai: "2025-01-04", ...(p ? {
        dibayar_pada: p.tanggal + "T06:00:00Z", bukti: p.bukti, biaya_admin: p.biaya_admin,
        nomor_bayar: kompensasi.nomor, wallet_bayar: "komp-wallet-uji", status_wallet: "tercatat",
      } : {}) }] });
    });

    await page.goto(awal + "&tab=" + jenis);
    const row = page.getByRole("row").filter({ has: page.getByRole("button", { name: "Aksi " + kasus.aksi, exact: true }) });
    const menu = row.getByRole("button", { name: "Aksi " + kasus.aksi, exact: true });
    await menu.click();
    await page.getByRole("menuitem", { name: "Bayar", exact: true }).click();
    const dialog = page.getByRole("dialog");
    const bayar = dialog.getByRole("button", { name: "Bayar", exact: true });
    const simpan = dialog.getByRole("button", { name: "Simpan", exact: true });
    async function berkas(nama: string) {
      await dialog.locator('input[type="file"]').setInputFiles({
        name: nama + ".pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\nBukti uji"),
      });
    }
    await berkas("awal");
    await bayar.click();
    await expect(bayar).toBeEnabled();
    expect(diterima).toHaveLength(1);
    expect(diterima[0].nominal_tampil).toBe(kasus.nominal);
    await bayar.click();
    await expect(dialog).toHaveCount(0);
    expect(diterima[1]).toEqual(diterima[0]);
    expect(unggahan).toBe(1);

    if (gaji) {
      await menu.click();
      await page.getByRole("menuitem", { name: "Lihat bukti", exact: true }).click();
      const bukti = page.getByRole("dialog", { name: "Bukti pembayaran" });
      await expect(bukti).toBeVisible();
      await expect(bukti.getByText(kasus.aksi, { exact: false })).toBeVisible();
      await expect(bukti.getByRole("img", { name: "Halaman PDF 1" })).toBeVisible();
      await bukti.getByRole("button", { name: "Tutup bukti" }).click();
    }
    await menu.click();
    await page.getByRole("menuitem", { name: "Ganti bukti", exact: true }).click();
    if (komp) {
      await dialog.getByLabel("Tanggal TF").click();
      await page.getByRole("button", { name: "Bulan berikutnya" }).click();
      await page.getByRole("button", { name: "5 Maret 2025", exact: true }).click();
    }
    await berkas("pengganti");
    const biaya = dialog.getByLabel("Biaya admin", { exact: true });
    await biaya.fill("2500");
    await simpan.click();
    await expect(simpan).toBeEnabled();
    expect(diterima).toHaveLength(3);
    expect(diterima[2].versi_bukti).toBe(diterima[0].bukti);
    await biaya.fill("6500");
    await simpan.click();
    await expect(dialog.getByText(/Tanggal TF tersimpan.*Biaya admin Rp2\.500/)).toBeVisible();
    expect(diterima[3]).toEqual({ ...diterima[2], biaya_admin: 6500 });
    expect(unggahan).toBe(2);
    if (komp && info.project.name.startsWith("chromium")) await gambar(page, "transfer-konflik-bukti");
    await dialog.getByRole("button", { name: "Buka Ganti bukti", exact: true }).click();
    await expect(dialog.getByLabel("Biaya admin", { exact: true })).toHaveValue(/2[.]?500/);
    await expect(simpan).toBeDisabled();
    if (komp) {
      expect(diterima[2].tanggal).toBe("2025-03-05");
      expect(lookupKompensasi).toEqual([kompensasi.id]);
      await expect(dialog.getByLabel("Tanggal TF")).toHaveText("5 Mar 2025");
    }
    expect(diterima).toHaveLength(4);
  });
}
