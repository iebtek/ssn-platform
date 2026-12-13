import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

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
}

async function gambar(page: Page, layar: string) {
  if (!process.env.P57_GAMBAR) return;
  await page.screenshot({ path: process.env.P57_GAMBAR + "/" + layar + "-" + page.viewportSize()?.width + ".png",
    animations: "disabled" });
}

test("P57 lima tab memakai tabel, filter dan menu bersama", async ({ page }) => {
  await fixture(page);
  await page.goto(awal + "&tahap=1");
  const tabel = page.getByRole("table", { name: "Transfer karyawan" });
  const filter = page.getByRole("toolbar", { name: "Pencarian dan filter Transfer karyawan" });
  const cari = filter.getByRole("searchbox", { name: "Cari nama" });
  await expect(tabel.getByText(pegawai[0].nama)).toBeVisible();
  await expect(page.getByRole("tab", { name: "Gaji TF 1 27" })).toHaveAttribute("aria-selected", "true");
  await expect(tabel.getByRole("columnheader", { name: "Akun Wallet" })).toHaveCount(0);
  const urutan = await tabel.getByRole("columnheader").allTextContents();
  expect(urutan.slice(0, 2)).toEqual(["Nama", "Status bayar"]);
  expect(urutan.at(-1)).toBe("Aksi");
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
  await page.getByRole("menuitem", { name: "Unggah bukti" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Unggah bukti" })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Simpan" })).toBeDisabled();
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
  await gambar(page, "transfer-komp");
  await page.getByRole("tab", { name: /Gaji TF 1/ }).click();
  await expect(tabel.getByText(pegawai[0].nama)).toBeVisible();
  const judulTransfer = await page.getByRole("heading", { name: "Transfer karyawan", exact: true }).boundingBox();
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
