import { tungguDaftarLog } from "./siap-daftar-log";
import { penjualanContohUntukTes } from "./p11e-contoh-fixture";
import { acuanContohUntukTes } from "./p11c-contoh-fixture";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { fixtureProduksi, hariProduksi } from "./fixture-produksi-db";
import { storagePeran } from "./local-auth.mjs";

const ck = "/central-kitchen/";
const minyak = "[Contoh] Minyak Bawang";
const botol = minyak + " Botol 150 ml";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function buatBahan(page: Page) {
  await tombol(page, "Buat bahan baku").click();
}

async function buatBahanDimonitor(page: Page) {
  await buatBahan(page);
  await page.getByRole("switch", { name: "Monitor" }).click();
}

async function aturFrekuensi(page: Page) {
  await buatBahanDimonitor(page);
  await tombol(page, "Atur frekuensi").click();
}

async function tanggalBulanan(page: Page) {
  await aturFrekuensi(page);
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("combobox").first().click();
  await page.getByRole("option", { name: "bulan", exact: true }).click();
  await dialog.getByRole("combobox").nth(1).click();
  await page.getByRole("option", { name: "Tanggal", exact: true }).click();
}

async function buatDokumen(page: Page) {
  await page.getByRole("button", { name: /^Buat dokumen$/i }).click();
  await tombol(page, "Atur Barang").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("row").filter({ has: page.getByRole("cell") }).getByRole("checkbox").first().check();
  await tombol(page, "Terapkan (1)").click();
  await expect(dialog).toHaveCount(0);
}

async function buatRencana(page: Page) {
  const uji = await fixtureProduksi();
  await page.reload();
  const kepala = page.locator("main header").filter({
    has: page.getByRole("heading", { name: "Rencana Produksi", exact: true }),
  });
  await kepala.getByRole("button", { name: "Buat Rencana", exact: true }).click();
  await tombol(page, "Atur Produk").click();
  const dialog = page.getByRole("dialog", { name: "Atur Produk" });
  await dialog.getByRole("searchbox", { name: "Cari produk" }).fill(uji.nama);
  await dialog.getByRole("checkbox", { name: uji.nama, exact: true }).check();
  await tombol(page, "Terapkan (1)").click();
}

async function buatLog(page: Page) {
  const uji = await fixtureProduksi();
  await page.reload();
  await tungguDaftarLog(page);
  await tombol(page, "Di luar rencana").click();
  await page.getByRole("combobox", { name: "Produk", exact: true }).click();
  await page.getByRole("option", { name: uji.nama, exact: true }).click();
}

async function buatPacking(page: Page) {
  const uji = await fixtureProduksi();
  const { id } = await uji.rpc<{ id: string }>("ck_simpan_log_masak", {
    produk_id: uji.produkId, tanggal: hariProduksi, batch: 1, hasil_real: 100,
  });
  await page.goto(ck + "log-produksi/?id=" + id);
}

async function buatNota(page: Page) {
  await tombol(page, "Buat dokumen").click();
  await tombol(page, "Atur Barang").click();
  const dialog = page.getByRole("dialog", { name: "Atur Barang" });
  await dialog.getByRole("checkbox", { name: botol, exact: true }).check();
  await tombol(page, "Terapkan (1)").click();
  await expect(dialog).toHaveCount(0);
}

async function ubahAcuanProduksi(page: Page) {
  await tombol(page, "Ubah [Contoh] Bumbu Kencur").click();
}

async function ubahAcuanPacking(page: Page) {
  await tombol(page, "Lihat [Contoh] Botol 150 ml").click();
  await tombol(page, "Ubah").click();
}

type Isian = {
  menu: string;
  jalur: string;
  peran: "inventory" | "owner" | "manager" | "purchasing";
  buka?: (page: Page) => Promise<void>;
  label: string;
  pilih?: (page: Page) => Locator;
  uang?: boolean;
  bulat?: boolean;
};
const isian: Isian[] = [
  { menu: "Bahan Baku", jalur: "bahan-baku", peran: "purchasing", buka: buatBahan, label: "Harga beli", uang: true },
  { menu: "Bahan Baku", jalur: "bahan-baku", peran: "inventory", buka: async (page) => {
    await buatBahan(page);
    await tombol(page, "Tambah satuan").click();
  }, label: "Konversi ke satuan dasar", pilih: (page) => page.getByRole("textbox", { name: /^Konversi ke / }).last() },
  { menu: "Bahan Baku", jalur: "bahan-baku", peran: "inventory", buka: buatBahanDimonitor, label: "Stok minimum", pilih: (page) => page.getByRole("textbox", { name: /^Stok minimum \(/ }) },
  { menu: "Bahan Baku · Frekuensi opname", jalur: "bahan-baku", peran: "inventory", buka: aturFrekuensi, label: "Ulangi setiap", bulat: true },
  { menu: "Bahan Baku · Frekuensi opname", jalur: "bahan-baku", peran: "inventory", buka: tanggalBulanan, label: "Tanggal", bulat: true,
    pilih: (page) => page.getByRole("dialog").getByLabel("Tanggal", { exact: true }) },
  { menu: "Purchase Order", jalur: "purchase-order", peran: "purchasing", buka: buatDokumen, label: "Jumlah" },
  { menu: "Purchase Order", jalur: "purchase-order", peran: "purchasing", buka: buatDokumen, label: "Harga satuan", uang: true },
  { menu: "Faktur Pembelian", jalur: "faktur-pembelian", peran: "inventory", buka: buatDokumen, label: "Diterima" },
  { menu: "Faktur Pembelian", jalur: "faktur-pembelian", peran: "inventory", buka: buatDokumen, label: "Harga Beli", uang: true },
  { menu: "Faktur Pembelian", jalur: "faktur-pembelian", peran: "inventory", buka: buatDokumen, label: "Total (Rp)", uang: true },
  { menu: "Stok Opname", jalur: "stok-opname", peran: "inventory", buka: buatDokumen, label: "Jumlah fisik",
    pilih: (page) => page.getByRole("table", { name: "Rincian Barang" }).locator(".opname-anak").first().getByRole("textbox") },
  { menu: "Stok Terbuang", jalur: "stok-terbuang", peran: "inventory", buka: buatDokumen, label: "Jumlah" },
  { menu: "Rencana Produksi", jalur: "rencana-produksi", peran: "inventory", buka: buatRencana, label: "Batch produk", pilih: (page) => page.getByRole("textbox", { name: /^Batch Saus / }), bulat: true },
  { menu: "Rencana Produksi", jalur: "rencana-produksi", peran: "inventory", buka: buatRencana, label: "Jumlah kemasan", pilih: (page) => page.getByRole("textbox", { name: /^Jumlah Wadah / }), bulat: true },
  { menu: "Log Produksi · Masak", jalur: "log-produksi", peran: "inventory", buka: buatLog, label: "Batch", bulat: true },
  { menu: "Log Produksi · Masak", jalur: "log-produksi", peran: "inventory", buka: buatLog, label: "Hasil Real" },
  { menu: "Log Produksi · Masak", jalur: "log-produksi", peran: "inventory", buka: buatLog, label: "Berat sebelum diproses", pilih: (page) => page.getByRole("textbox", { name: /^Berat sebelum diproses Tepung / }) },
  { menu: "Log Produksi · Masak", jalur: "log-produksi", peran: "inventory", buka: buatLog, label: "Berat setelah diproses", pilih: (page) => page.getByRole("textbox", { name: /^Berat setelah diproses Tepung / }) },
  { menu: "Log Produksi · Masak", jalur: "log-produksi", peran: "inventory", buka: buatLog, label: "Hasil sampingan" },
  { menu: "Log Produksi · Packing", jalur: "log-produksi", peran: "inventory", buka: buatPacking, label: "Layak jual per kemasan", pilih: (page) => page.getByRole("textbox", { name: /^Layak jual Wadah / }), bulat: true },
  { menu: "Log Produksi · Packing", jalur: "log-produksi", peran: "inventory", buka: buatPacking, label: "Tidak layak", pilih: (page) => page.getByRole("textbox", { name: /^Tidak layak Wadah / }), bulat: true },
  { menu: "Log Produksi · Packing", jalur: "log-produksi", peran: "inventory", buka: buatPacking, label: "Terbuang sebelum dikemas" },
  { menu: "Penjualan ke Outlet", jalur: "penjualan-ke-outlet", peran: "inventory", buka: buatNota, label: "Jumlah " + botol },
  { menu: "Penjualan ke Outlet", jalur: "penjualan-ke-outlet", peran: "manager", buka: buatNota, label: "Harga Jual " + botol },
  { menu: "Harga Produk", jalur: "harga-produk", peran: "owner", label: "Harga Jual " + botol },
  ...["Takaran [Contoh] Minyak Goreng", "Biaya tambahan (gas, tenaga)", "Hasil standar per batch",
    "Toleransi waste", "Isi [Contoh] Plastik Vakum 250 g"].map((label): Isian => ({
    menu: "Acuan Produksi", jalur: "acuan-produksi", peran: "manager", buka: ubahAcuanProduksi, label,
  })),
  { menu: "Acuan Packing", jalur: "acuan-packing", peran: "manager", buka: ubahAcuanPacking, label: "Jumlah [Contoh] Botol 150 ml" },
];

const tombolUbah = process.platform === "darwin" ? "Meta" : "Control";
async function ketikUlang(input: Locator, teks: string) {
  await input.press(tombolUbah + "+a");
  await input.press("Backspace");
  await input.pressSequentially(teks);
}

for (const kolom of isian) {
  test.describe(kolom.menu + " · " + kolom.label, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(kolom.peran)) });
    test("format dan penolakan masukan", async ({ page, context, browserName }) => {
      test.skip(browserName !== "chromium", "Matriks P9p memakai Chromium 360 dan 1280");
      test.setTimeout(25_000);
      if (["penjualan-ke-outlet", "harga-produk"].includes(kolom.jalur)) await penjualanContohUntukTes(page);
      if (kolom.jalur.startsWith("acuan-")) await acuanContohUntukTes(page);
      await page.goto(ck + kolom.jalur + "/");
      await kolom.buka?.(page);
      const input = kolom.pilih?.(page) ?? page.getByRole("textbox", { name: kolom.label, exact: true });
      await expect(input).toBeEditable();
      await input.focus();
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.evaluate(() => navigator.clipboard.writeText("12a"));

      const awalan = kolom.uang ? "Rp" : "";
      const gagal: { cek: string; aktual: string; harapan: string }[] = [];
      async function periksa(kode: string, diharap: string) {
        const terbaca = await input.inputValue();
        if (terbaca !== diharap) gagal.push({ cek: kode, aktual: terbaca, harapan: diharap });
      }
      await ketikUlang(input, "25000");
      await periksa("a", awalan + "25.000");
      await input.press("Backspace");
      await periksa("b", awalan + "2.500");

      await ketikUlang(input, "12");
      await input.pressSequentially("abc");
      await periksa("c", awalan + "12");

      await ketikUlang(input, "12");
      await input.press("ArrowLeft");
      await input.press("Space");
      await periksa("spasi", awalan + "12");

      await ketikUlang(input, "12");
      await input.press(tombolUbah + "+a");
      await input.evaluate((element) => {
        element.addEventListener("paste", (event) => {
          element.setAttribute("data-p9p-paste", (event as ClipboardEvent).clipboardData?.getData("text/plain") ?? "");
        }, { once: true });
      });
      await input.press(tombolUbah + "+v");
      await expect(input).toHaveAttribute("data-p9p-paste", "12a");
      await periksa("d", awalan + "12");

      await ketikUlang(input, kolom.bulat ? "12," : "12,5");
      await periksa("e", awalan + (kolom.bulat ? "12" : "12,5"));

      await ketikUlang(input, "12");
      await input.press(tombolUbah + "+a");
      await input.press("ArrowLeft");
      await input.press("-");
      await periksa("minus-awal", awalan + "12");
      await ketikUlang(input, "12");
      await input.press("-");
      await periksa("minus-akhir", awalan + "12");

      expect(gagal).toEqual([]);
    });
  });
}
