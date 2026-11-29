import { expect, test, type Locator, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const ck = "/central-kitchen/";
const minyak = "[Contoh] Minyak Bawang";
const botol = minyak + " Botol 150 ml";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function buatBahan(page: Page) {
  await tombol(page, "Buat bahan baku").click();
}

async function aturFrekuensi(page: Page) {
  await buatBahan(page);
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
  await tombol(page, "Terapkan").click();
  await expect(dialog).toHaveCount(0);
}

async function buatRencana(page: Page) {
  await tombol(page, "Buat Rencana").click();
  await tombol(page, "Atur Produk").click();
  await page.getByRole("dialog").getByRole("checkbox", { name: minyak, exact: true }).check();
  await tombol(page, "Terapkan").click();
}

async function buatLog(page: Page) {
  await tombol(page, "Di luar rencana").click();
  await page.getByRole("combobox", { name: "Produk", exact: true }).click();
  await page.getByRole("option", { name: minyak, exact: true }).click();
}

async function buatPacking(page: Page) {
  await buatLog(page);
  await page.getByRole("textbox", { name: "Hasil Real", exact: true }).fill("4500");
  await tombol(page, "Simpan hasil masak").click();
  await tombol(page, "Ya, Simpan").click();
}

async function buatNota(page: Page) {
  await tombol(page, "Buat dokumen").click();
  await tombol(page, "Atur Barang").click();
  const dialog = page.getByRole("dialog", { name: "Atur Barang" });
  await dialog.getByRole("checkbox", { name: botol, exact: true }).check();
  await tombol(page, "Terapkan").click();
  await expect(dialog).toHaveCount(0);
}

type Isian = {
  menu: string;
  jalur: string;
  peran: "inventory" | "owner" | "manager";
  buka?: (page: Page) => Promise<void>;
  label: string;
  pilih?: (page: Page) => Locator;
  uang?: boolean;
  bulat?: boolean;
  gagal?: readonly string[];
};
const tandaMinus = ["minus-awal"];
const masukanBebas = ["c", "spasi", "d", "minus-awal", "minus-akhir"];
const komaBulat = ["e"];
const isian: Isian[] = [
  { menu: "Bahan Baku", jalur: "bahan-baku", peran: "inventory", buka: buatBahan, label: "Harga beli", uang: true, gagal: tandaMinus },
  { menu: "Bahan Baku", jalur: "bahan-baku", peran: "inventory", buka: async (page) => {
    await buatBahan(page);
    await tombol(page, "Tambah satuan").click();
  }, label: "Konversi ke satuan dasar", gagal: tandaMinus, pilih: (page) => page.getByRole("textbox", { name: /^Konversi ke / }).last() },
  { menu: "Bahan Baku", jalur: "bahan-baku", peran: "inventory", buka: buatBahan, label: "Min", gagal: tandaMinus, pilih: (page) => page.getByRole("textbox", { name: /^Min \(/ }) },
  { menu: "Bahan Baku · Frekuensi opname", jalur: "bahan-baku", peran: "inventory", buka: aturFrekuensi, label: "Ulangi setiap", bulat: true },
  { menu: "Bahan Baku · Frekuensi opname", jalur: "bahan-baku", peran: "inventory", buka: tanggalBulanan, label: "Tanggal", bulat: true, gagal: ["a", "b", "minus-awal", "minus-akhir"],
    pilih: (page) => page.getByRole("dialog").getByLabel("Tanggal", { exact: true }) },
  { menu: "Purchase Order", jalur: "purchase-order", peran: "inventory", buka: buatDokumen, label: "Jumlah", gagal: masukanBebas },
  { menu: "Purchase Order", jalur: "purchase-order", peran: "inventory", buka: buatDokumen, label: "Harga satuan", uang: true, gagal: masukanBebas },
  { menu: "Faktur Pembelian", jalur: "faktur-pembelian", peran: "inventory", buka: buatDokumen, label: "Diterima", gagal: masukanBebas },
  { menu: "Faktur Pembelian", jalur: "faktur-pembelian", peran: "inventory", buka: buatDokumen, label: "Harga Beli", uang: true, gagal: masukanBebas },
  { menu: "Faktur Pembelian", jalur: "faktur-pembelian", peran: "inventory", buka: buatDokumen, label: "Total (Rp)", uang: true, gagal: masukanBebas },
  { menu: "Stok Opname", jalur: "stok-opname", peran: "inventory", buka: buatDokumen, label: "Jumlah fisik", gagal: masukanBebas,
    pilih: (page) => page.getByRole("table").locator("tbody tr").first().getByRole("textbox").first() },
  { menu: "Stok Terbuang", jalur: "stok-terbuang", peran: "inventory", buka: buatDokumen, label: "Jumlah", gagal: masukanBebas },
  { menu: "Rencana Produksi", jalur: "rencana-produksi", peran: "inventory", buka: buatRencana, label: "Batch " + minyak, bulat: true, gagal: komaBulat },
  { menu: "Rencana Produksi", jalur: "rencana-produksi", peran: "inventory", buka: buatRencana, label: "Jumlah Botol 150 ml " + minyak, bulat: true, gagal: komaBulat },
  { menu: "Log Produksi · Masak", jalur: "log-produksi", peran: "inventory", buka: buatLog, label: "Batch", bulat: true, gagal: komaBulat },
  { menu: "Log Produksi · Masak", jalur: "log-produksi", peran: "inventory", buka: buatLog, label: "Hasil Real" },
  { menu: "Log Produksi · Masak", jalur: "log-produksi", peran: "inventory", buka: buatLog, label: "Berat sebelum diproses [Contoh] Kulit Ayam" },
  { menu: "Log Produksi · Masak", jalur: "log-produksi", peran: "inventory", buka: buatLog, label: "Berat setelah diproses [Contoh] Kulit Ayam" },
  { menu: "Log Produksi · Masak", jalur: "log-produksi", peran: "inventory", buka: buatLog, label: "Hasil sampingan" },
  { menu: "Log Produksi · Packing", jalur: "log-produksi", peran: "inventory", buka: buatPacking, label: "Dipacking [Contoh] Botol 150 ml", bulat: true, gagal: komaBulat },
  { menu: "Log Produksi · Packing", jalur: "log-produksi", peran: "inventory", buka: buatPacking, label: "Tidak lolos QC [Contoh] Botol 150 ml", bulat: true, gagal: komaBulat },
  { menu: "Log Produksi · Packing", jalur: "log-produksi", peran: "inventory", buka: buatPacking, label: "Terbuang karena gagal QC" },
  { menu: "Penjualan ke Outlet", jalur: "penjualan-ke-outlet", peran: "inventory", buka: buatNota, label: "Jumlah " + botol, gagal: tandaMinus },
  { menu: "Penjualan ke Outlet", jalur: "penjualan-ke-outlet", peran: "manager", buka: buatNota, label: "Harga Jual " + botol, gagal: tandaMinus },
  { menu: "Harga Produk", jalur: "harga-produk", peran: "owner", label: "Harga Jual " + botol, gagal: tandaMinus },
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

      // Cocokkan daftar gejala dulu agar perubahan perilaku dan kendala otomasi tetap terlihat.
      if (kolom.gagal) {
        expect(gagal.map(({ cek }) => cek), JSON.stringify(gagal)).toEqual(kolom.gagal);
        test.fail(true, "Temuan P9p (" + kolom.gagal.join(", ") + "). Lihat QA-P9p.");
      }
      expect(gagal).toEqual([]);
    });
  });
}

test.fixme("Acuan Produksi · aktif setelah P9o digabung", () => {});
test.fixme("Acuan Packing · aktif setelah P9o digabung", () => {});
