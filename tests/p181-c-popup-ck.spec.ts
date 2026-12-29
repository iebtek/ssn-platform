import { expect, test, type Page } from "@playwright/test";
import { fixtureProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran } from "./local-auth.mjs";
import { buktiPopupCK } from "./p181-c-bukti";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem("ssn-theme", "light")));

const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function dataUji() {
  const uji = await fixtureProduksi();
  const sesi = await sesiUji("qa-p181c-" + uji.kode, "owner", true);
  async function produk(awalan: string) {
    const nama = awalan + " " + uji.kode, kategori = "Kat " + awalan + " " + uji.kode;
    const respons = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/rpc/ck_kategori_tambah", {
      method: "POST",
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + sesi.access_token, "Content-Type": "application/json" },
      body: JSON.stringify({ nama: kategori, jenis: "produk" }),
    });
    expect(respons.ok).toBe(true);
    const id = await uji.rpc<{ produk_id: string; versi_id: string }>("ck_acuan_baru", { nama, jenis: "Sub Produk", satuan_hasil: "g" });
    await uji.rpc("ck_simpan_draf_resep", { ...id, kategori_id: await respons.json(), hasil_standar: 100, biaya_tambahan_pct: 0,
      baris: [{ jenis_item: "bahan", item_id: uji.bahan, takaran: 80, menyusut: true }], kemasan: [] });
    await uji.rpc("ck_aktifkan_resep", { versi_id: id.versi_id, alasan_perubahan: "Data uji P181-C" });
    const [{ kode }] = await (await uji.permintaan("ck_produk?select=kode&id=eq." + id.produk_id)).json();
    return { nama, kategori, sku: kode as string };
  }
  return { kode: uji.kode, kuah: await produk("Kuah Kaldu Pedas"), sambal: await produk("Sambal") };
}

test("P181-C Rencana Produksi: SKU tampil dan bisa dicari, Kategori menyaring tanpa menghapus centang", async ({ page }) => {
  const { kode, kuah, sambal } = await dataUji();
  await page.goto("/central-kitchen/rencana-produksi/");
  await tombol(page, "Buat Rencana").click();
  await tombol(page, "Atur Produk").click();
  const dialog = page.getByRole("dialog", { name: "Atur Produk" });
  await expect(dialog.getByRole("columnheader")).toHaveText(["Pilih", "Nama", "Kategori", "Satuan"]);
  const cari = dialog.getByRole("searchbox", { name: "Cari produk" });
  const centangKuah = dialog.getByRole("checkbox", { name: kuah.nama, exact: true });
  const centangSambal = dialog.getByRole("checkbox", { name: sambal.nama, exact: true });

  await cari.fill(kuah.sku.toLowerCase());
  const baris = dialog.getByRole("row").filter({ has: page.getByRole("checkbox", { name: kuah.nama, exact: true }) });
  await expect(baris.getByRole("cell")).toHaveText(["", kuah.nama + kuah.sku, kuah.kategori, "g"]);
  await expect(centangSambal).toHaveCount(0);
  await centangKuah.check();
  const nama = baris.getByRole("button", { name: kuah.nama, exact: true });
  const [kotakNama, kotakSel] = await Promise.all([nama, baris.getByRole("cell").nth(1)].map((el) => el.boundingBox()));
  expect(kotakNama!.x + kotakNama!.width).toBeLessThanOrEqual(kotakSel!.x + kotakSel!.width);
  if (page.viewportSize()!.width < 640) {
    await nama.click();
    await expect(page.getByRole("tooltip")).toHaveText(kuah.nama);
  }

  await cari.fill(kode);
  await expect(centangSambal).toBeVisible();
  await dialog.getByRole("button", { name: "Filter Kategori" }).click();
  await page.getByRole("option", { name: sambal.kategori }).click();
  await page.keyboard.press("Escape");
  await expect(dialog.getByRole("checkbox")).toHaveCount(1);
  await centangSambal.check();
  await expect(dialog.getByText("2 dipilih", { exact: true })).toBeVisible();
  await buktiPopupCK(dialog, "rencana-kategori");
  await dialog.getByRole("button", { name: "Terapkan (2)", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Batch " + kuah.nama, exact: true })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Batch " + sambal.nama, exact: true })).toBeVisible();

  await tombol(page, "Atur Produk").click();
  await cari.fill(kode);
  await expect(centangKuah).toBeChecked();
  await expect(centangSambal).toBeChecked();
});

test("P181-C Rencana Produksi: produk tetap bisa dipilih saat SKU dan Kategori gagal dimuat", async ({ page }) => {
  const { kode, kuah } = await dataUji();
  const alamat = "**/rest/v1/ck_produk?*";
  await page.route(alamat, (rute) => rute.fulfill({ status: 500, json: { message: "Gagal uji" } }));
  await page.goto("/central-kitchen/rencana-produksi/");
  await tombol(page, "Buat Rencana").click();
  await tombol(page, "Atur Produk").click();
  const dialog = page.getByRole("dialog", { name: "Atur Produk" });
  await dialog.getByRole("searchbox", { name: "Cari produk" }).fill(kode);
  await dialog.getByRole("checkbox", { name: kuah.nama, exact: true }).check();
  const galat = dialog.getByRole("alert");
  await expect(galat).toBeVisible();
  await page.unroute(alamat);
  await galat.getByRole("button", { name: "Coba lagi" }).click();
  await expect(galat).toHaveCount(0);
  await expect(dialog.getByText(kuah.sku, { exact: true })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Terapkan (1)", exact: true })).toBeVisible();
});

test("P181-C Acuan Produksi: SKU produk tampil dan bisa dicari, spasi ganda tetap cocok", async ({ page }) => {
  const { kode, kuah, sambal } = await dataUji();
  await page.goto("/central-kitchen/acuan-produksi/");
  await tombol(page, "Acuan Baru").click();
  await tombol(page, "Atur Bahan").click();
  const dialog = page.getByRole("dialog", { name: "Atur Bahan" });
  const cari = dialog.getByRole("searchbox", { name: "Cari barang" });
  const centangKuah = dialog.getByRole("checkbox", { name: "Pilih " + kuah.nama, exact: true });

  await cari.fill(kuah.sku);
  const baris = dialog.getByRole("row").filter({ has: page.getByRole("checkbox", { name: "Pilih " + kuah.nama, exact: true }) });
  await expect(baris.getByRole("cell")).toHaveText(["", kuah.nama + kuah.sku, "Produk", kuah.kategori, "g"]);
  await expect(dialog.getByRole("checkbox", { name: "Pilih " + sambal.nama, exact: true })).toHaveCount(0);
  await buktiPopupCK(dialog, "acuan-produk-sku");

  await cari.fill(" kuah   kaldu  pedas " + kode + " ");
  await expect(centangKuah).toBeVisible();
  await expect(dialog.getByRole("checkbox")).toHaveCount(1);
});
