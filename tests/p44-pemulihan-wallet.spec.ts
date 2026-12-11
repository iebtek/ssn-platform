import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { hariProduksi } from "./fixture-produksi-db";
import { storagePeran } from "./local-auth.mjs";

async function gambar(page: Page, info: TestInfo, nama: string) {
  if (!process.env.P44_GAMBAR || !info.project.name.startsWith("chromium")) return;
  await page.screenshot({ path: `${process.env.P44_GAMBAR}/${nama}-${page.viewportSize()?.width}.png`, animations: "disabled" });
}

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("P44 · laporan mencoba ulang, menandai manual, lalu membatalkan dengan alasan", async ({ page }, info) => {
  const utama = { id: "p44-uji", nomor: "BYR-P44-UJI", tanggal: hariProduksi, supplier: "Supplier Uji",
    faktur: ["FP-P44-1","FP-P44-2"], metode: "transfer", akun: "Akun Uji", akun_id: "akun-uji",
    total: 40000, biaya_admin: 1500, bukti: "bukti-uji.pdf", status_wallet: "gagal",
    pesan_wallet: "Kategori tidak ada di Wallet.", batal_pada: null as string | null, alasan_batal: null as string | null };
  const tindakan: unknown[] = [];
  await page.route("**/rpc/fin_laporan_pembayaran", (route) => route.fulfill({ json: [utama] }));
  await page.route("**/rpc/fin_wallet_p44_pilihan", (route) => route.fulfill({ json: {
    akun: [{ id: "akun-uji", nama: "Akun Uji" }, { id: "akun-cadangan", nama: "Akun Cadangan" }],
    kategori: [{ id: "kat-bahan", nama: "Bahan Uji" }],
  } }));
  await page.route("**/rpc/fin_wallet_p44_tindakan", (route) => {
    const { data } = route.request().postDataJSON();
    tindakan.push(data);
    utama.pesan_wallet = "";
    if (data.aksi === "ulang") utama.status_wallet = "belum_tercatat";
    if (data.aksi === "manual") utama.status_wallet = "manual";
    if (data.aksi === "batal") {
      utama.status_wallet = "hapus_manual";
      utama.batal_pada = new Date().toISOString();
      utama.alasan_batal = data.alasan;
    }
    if (data.aksi === "hapus_manual") utama.status_wallet = "dibatalkan";
    return route.fulfill({ json: 1 });
  });
  await page.goto("/head-office/laporan-pembayaran/?nomor=BYR-P44-UJI");
  const baris = page.getByRole("row").filter({ hasText: utama.nomor });
  const menu = baris.getByRole("button", { name: "Aksi " + utama.nomor });
  async function buka(nama: string, langsung = false) {
    if (langsung) {
      await expect(menu).toHaveCount(0);
      await baris.getByRole("button", { name: nama + " " + utama.nomor, exact: true }).click();
    } else {
      await menu.click();
      await page.getByRole("menuitem", { name: nama, exact: true }).click();
    }
    return page.getByRole("dialog");
  }
  await expect(baris).toContainText("Kategori tidak ada di Wallet.");
  await expect(baris).toContainText("Rp1.500");
  await gambar(page, info, "laporan");
  await menu.click();
  await gambar(page, info, "laporan-menu");
  await page.keyboard.press("Escape");
  const batalOtomatis = await buka("Batalkan pembayaran");
  await expect(batalOtomatis).toContainText("tercatat otomatis akan dihapus di Wallet");
  await gambar(page, info, "laporan-batal");
  await batalOtomatis.getByRole("button", { name: "Batal", exact: true }).click();
  const ulang = await buka("Coba lagi");
  await ulang.getByRole("combobox", { name: "Akun", exact: true }).click();
  await page.getByRole("option", { name: "Akun Cadangan", exact: true }).click();
  await ulang.getByRole("combobox", { name: "Kategori", exact: true }).click();
  await page.getByRole("option", { name: "Bahan Uji", exact: true }).click();
  await gambar(page, info, "laporan-coba");
  await ulang.getByRole("button", { name: "Kirim ulang" }).click();
  await expect(baris).toContainText("Menunggu Wallet");
  expect(tindakan[0]).toMatchObject({ aksi: "ulang", akun: "akun-cadangan", kategori: "kat-bahan" });

  utama.status_wallet = "gagal";
  await page.reload();
  await expect(baris).toContainText("Gagal");
  const manual = await buka("Tandai sudah dicatat manual");
  await gambar(page, info, "laporan-manual");
  await manual.getByRole("button", { name: "Tandai sudah dicatat", exact: true }).click();
  await expect(baris).toContainText("Tercatat · manual");
  const batal = await buka("Batalkan pembayaran", true);
  await expect(batal).toContainText("2 Faktur kembali Siap dibayar.");
  await expect(batal.getByRole("button", { name: "Batalkan", exact: true })).toBeDisabled();
  await batal.getByRole("textbox", { name: "Alasan pembatalan" }).fill("Rekening uji keliru");
  await gambar(page, info, "laporan-batal-manual");
  await batal.getByRole("button", { name: "Batalkan", exact: true }).click();
  await expect(baris).toContainText("Hapus manual di Wallet");
  await expect(page.getByText("Total biaya admin periode ini")).toContainText("Rp0");
  expect(tindakan[2]).toMatchObject({ aksi: "batal", alasan: "Rekening uji keliru" });
  const hapus = await buka("Tandai sudah dihapus di Wallet", true);
  await hapus.getByRole("button", { name: "Tandai sudah dihapus di Wallet" }).click();
  await expect(baris).toContainText("Dibatalkan");
});
