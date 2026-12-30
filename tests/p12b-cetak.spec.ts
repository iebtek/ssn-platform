import { expect, test, type Page } from "@playwright/test";
import { formatRupiah } from "../apps/web/app/central-kitchen/_bersama/format-rupiah";
import { cekWarnaCetak } from "./cek-jarak-cetak";
import { fixtureProduksi, hariProduksi } from "./fixture-produksi-db";
import { storagePeran } from "./local-auth.mjs";
import { penjualanContohUntukTes } from "./p11e-contoh-fixture";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")), colorScheme: "dark" });

const ck = "/central-kitchen/";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test.beforeEach(async ({ page }, info) => {
  const tema = info.title.includes("Atur Produk") ? "light" : "dark";
  await page.addInitScript((nilai) => localStorage.setItem("ssn-theme", nilai), tema);
});

test("P12b · Nota dari daftar dan detail menghasilkan cetakan yang sama", async ({ page }) => {
  await penjualanContohUntukTes(page);
  await page.addInitScript(() => {
    window.print = () => {
      const lembar = document.querySelector(".nota-outlet")?.cloneNode(true) as HTMLElement | undefined;
      lembar?.querySelector("time")?.remove();
      document.documentElement.dataset.notaUji = lembar?.innerHTML ?? "";
      window.dispatchEvent(new Event("afterprint"));
    };
  });
  await page.goto(ck + "penjualan-ke-outlet/");
  const aksi = tombol(page, "Aksi PJ-20261129-002");
  const menu = (name: string) => page.getByRole("menuitem", { name, exact: true });
  const konfirmasi = () => tombol(page, "Ya, Lanjutkan").click();
  const hasil = () => page.locator("html").getAttribute("data-nota-uji");
  await aksi.click();
  await menu("Cetak").click();
  await konfirmasi();
  const dariDaftar = await hasil();
  expect(dariDaftar).toContain("PJ-20261129-002");
  await aksi.click();
  await menu("Lihat detail").click();
  await tombol(page, "Cetak").click();
  await konfirmasi();
  expect(await hasil()).toBe(dariDaftar);
  await page.emulateMedia({ media: "print" });
  await cekWarnaCetak(page.locator(".nota-outlet"));
});

test("P12b · Stok Opname memakai lembar cetak baku", async ({ page }) => {
  const uji = await fixtureProduksi();
  const { id } = await uji.rpc<{ id: string }>("ck_simpan_opname", {
    tanggal: hariProduksi, baris: [{ item_id: uji.bahan, rincian_satuan: { g: 80 } }],
  });
  await page.addInitScript(() => {
    window.print = () => { document.documentElement.dataset.cetakUji = "ya"; };
  });
  await page.goto(ck + "stok-opname/?id=" + id);
  await tombol(page, "Cetak").click();
  await expect(page.locator("html")).toHaveAttribute("data-cetak-uji", "ya");
  await page.emulateMedia({ media: "print" });
  const lembar = page.getByRole("article", { name: "Cetak Stok Opname" });
  await cekWarnaCetak(lembar);
  await expect(lembar.getByRole("row").filter({ hasText: uji.namaBahan })).toContainText("80");
});

test("P12b · Atur Produk menautkan Acuan Produksi saat pencarian kosong", async ({ page }, info) => {
  await fixtureProduksi();
  await page.goto(ck + "rencana-produksi/");
  await tombol(page, "Buat Rencana").click();
  await tombol(page, "Atur Produk").click();
  const dialog = page.getByRole("dialog", { name: "Atur Produk" });
  const cari = dialog.getByRole("searchbox", { name: "Cari produk" });
  const pesan = dialog.getByText("Hanya produk dengan resep Aktif yang bisa direncanakan.");
  await cari.fill("P12b-tanpa-hasil");
  await expect(pesan).toBeVisible();
  await page.route("**/rest/v1/rpc/ck_data_produksi", (route) => route.fulfill({ json: { versi: [], barang: [] } }));
  await page.reload();
  await tombol(page, "Buat Rencana").click();
  await tombol(page, "Atur Produk").click();
  await expect(cari).toHaveValue("");
  await expect(pesan).toBeVisible();
  expect(await pesan.evaluate((el) => el.scrollWidth)).toBe(await pesan.evaluate((el) => el.clientWidth));
  const tautan = dialog.getByRole("link", { name: "Buka Acuan Produksi" });
  await expect(tautan).toHaveAttribute("href", ck + "acuan-produksi/");
  if (process.env.P12B_GAMBAR && info.project.name.startsWith("chromium")) {
    await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p12b/atur-produk-" + page.viewportSize()!.width + ".png" });
  }
  await tautan.click();
  await expect(page.getByRole("heading", { name: "Acuan Produksi", exact: true })).toBeVisible();
});

test("P12b · Rupiah membulatkan harga dan menghapus nol pecahan modal", () => {
  expect([formatRupiah(25000.5), formatRupiah(8.17), formatRupiah(-8.5)]).toEqual(["Rp25.001", "Rp8", "−Rp9"]);
  expect([8.174, 8.1, 8, 0.004, -8.175].map((nilai) => formatRupiah(nilai, true)))
    .toEqual(["Rp8,17", "Rp8,1", "Rp8", "Rp0", "−Rp8,18"]);
});
