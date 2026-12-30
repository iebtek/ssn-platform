import { expect, test, type Page } from "@playwright/test";
import { fixtureProduksi, hariProduksi } from "./fixture-produksi-db";
import { pilihTanggal } from "./pilih-tanggal";
import { sesiUji, storagePeran } from "./local-auth.mjs";
import { buktiPopupCK } from "./p181-c-bukti";
import { penjualanContohUntukTes } from "./p11e-contoh-fixture";
import { pembeliContohUntukTes } from "./p9i-pembeli-fixture";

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

async function bahanBedaKategori() {
  const uji = await fixtureProduksi();
  let kategorias = await (await uji.permintaan("ck_kategori?jenis=eq.bahan&select=id,nama&limit=2")).json() as { id: string; nama: string }[];
  const buat = (nama: string, sku: string, kategori_id: string) => uji.rpc<string>("ck_simpan_bahan", {
    nama, sku, kategori_id, satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
  });
  const simpanDenganKategoriBaru = async (nama: string, sku: string, kategori: string) => {
    const id = await uji.rpc<string>("ck_simpan_bahan", {
      nama, sku, kategori_baru: kategori, satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
    });
    kategorias = await (await uji.permintaan("ck_kategori?jenis=eq.bahan&select=id,nama")).json() as { id: string; nama: string }[];
    return { id, kategori: kategorias.find((item) => item.nama === kategori) };
  };
  let kategoriA = kategorias[0];
  let a: string;
  if (kategoriA) a = await buat("Bahan A " + uji.kode, "A-" + uji.kode, kategoriA.id);
  else {
    const hasil = await simpanDenganKategoriBaru("Bahan A " + uji.kode, "A-" + uji.kode, "Kategori A " + uji.kode);
    a = hasil.id;
    kategoriA = hasil.kategori;
  }
  let kategoriB = kategorias[1];
  let b: string;
  if (kategoriB) b = await buat("Bahan B " + uji.kode, "B-" + uji.kode, kategoriB.id);
  else {
    const hasil = await simpanDenganKategoriBaru("Bahan B " + uji.kode, "B-" + uji.kode, "Kategori B " + uji.kode);
    b = hasil.id;
    kategoriB = hasil.kategori;
  }
  if (!kategoriA || !kategoriB) throw new Error("Kategori fixture P181-C tidak tersedia setelah disimpan.");
  return { ...uji, a: { id: a, nama: "Bahan A " + uji.kode, sku: "A-" + uji.kode, kategori: kategoriA.nama },
    b: { id: b, nama: "Bahan B " + uji.kode, sku: "B-" + uji.kode, kategori: kategoriB.nama } };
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

for (const { layar, menu, buat } of [
  { layar: "Acuan Produksi", menu: "acuan-produksi", buat: "Acuan Baru" },
  { layar: "Acuan Packing", menu: "acuan-packing", buat: "Tambah Acuan Packing" },
]) {
  test(`P181-C ${layar}: ketuk nama terpotong di 360 px`, async ({ page }) => {
    test.skip(page.viewportSize()?.width !== 360, "Khusus tampilan HP 360 px");
    const { kode, rpc } = await fixtureProduksi();
    const namaBahan = "Tepung Campuran Premium " + kode;
    await rpc("ck_simpan_bahan", { nama: namaBahan, sku: "P-" + kode,
      satuan: [{ satuan: "g", konversi_ke_dasar: 1 }] });
    await page.goto("/central-kitchen/" + menu + "/");
    await tombol(page, buat).click();
    await tombol(page, "Atur Bahan").click();
    const dialog = page.getByRole("dialog", { name: "Atur Bahan" });
    await dialog.getByRole("searchbox", { name: "Cari barang" }).fill(namaBahan);
    const nama = dialog.getByText(namaBahan, { exact: true });
    await expect(nama).toBeVisible();
    expect(await nama.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(0);
    await nama.tap();
    await expect(page.getByRole("tooltip")).toHaveText(namaBahan);
    const [kotakNama, kotakSel] = await Promise.all([nama.boundingBox(), nama.locator("..").boundingBox()]);
    expect(kotakNama!.x + kotakNama!.width).toBeLessThanOrEqual(kotakSel!.x + kotakSel!.width);
    await expect(dialog.getByRole("checkbox", { name: "Pilih " + namaBahan, exact: true })).not.toBeChecked();
    await buktiPopupCK(dialog, menu + "-nama-lengkap");
  });
}

test("P181-C Purchase Order: kolom, Terapkan, dan pilihan lintas filter tetap tersimpan", async ({ page }) => {
  const { kode, a, b } = await bahanBedaKategori();
  await page.goto("/central-kitchen/purchase-order/");
  await tombol(page, "Buat dokumen").click();
  await pilihTanggal(page, hariProduksi);
  await page.getByRole("combobox", { name: "Supplier", exact: true }).click();
  await page.getByRole("option", { name: "Pemasok " + kode, exact: true }).click();
  await tombol(page, "Atur Barang").click();
  const dialog = page.getByRole("dialog", { name: "Atur Barang" });
  await expect(dialog.getByRole("columnheader")).toHaveText(["Pilih", "Nama", "Kategori", "Satuan"]);
  const cari = dialog.getByRole("searchbox", { name: "Cari barang" });
  await cari.fill(a.sku);
  await dialog.getByRole("checkbox", { name: new RegExp(a.sku) }).check();
  await cari.fill(b.sku);
  await dialog.getByRole("checkbox", { name: new RegExp(b.sku) }).check();
  await cari.fill("");
  await dialog.getByRole("button", { name: "Filter Kategori" }).click();
  await page.getByRole("option", { name: a.kategori, exact: true }).click();
  await page.keyboard.press("Escape");
  await dialog.getByRole("checkbox", { name: new RegExp(a.sku) }).uncheck();
  await dialog.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
  await expect(page.getByTestId("baris-barang")).toHaveCount(1);
  await expect(page.getByText(b.nama, { exact: true })).toBeVisible();
});

test("P181-C Penjualan ke Outlet: kolom dan Terapkan menambah barang", async ({ page }) => {
  await penjualanContohUntukTes(page, true);
  await pembeliContohUntukTes(page);
  await page.goto("/central-kitchen/penjualan-ke-outlet/");
  await tombol(page, "Buat dokumen").click();
  await page.getByRole("combobox", { name: /Pembeli/ }).click();
  await page.getByRole("option", { name: "Pembeli Umum Contoh" }).click();
  await tombol(page, "Atur Barang").click();
  const dialog = page.getByRole("dialog", { name: "Atur Barang" });
  await expect(dialog.getByRole("columnheader")).toHaveText(["Pilih", "Barang", "Stok CK", "Satuan", "Harga Jual"]);
  await dialog.getByRole("checkbox", { name: "[Contoh] Minyak Bawang Botol 150 ml", exact: true }).check();
  await expect(dialog.getByText("1 dipilih", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
  await expect(page.getByRole("table", { name: "Barang Dijual" })).toContainText("Minyak Bawang");
});

test("P181-C Stok Opname: kolom dan pilihan lintas filter tetap tersimpan", async ({ page }) => {
  const { a, b } = await bahanBedaKategori();
  await page.goto("/central-kitchen/stok-opname/");
  await tombol(page, "Buat dokumen").click();
  await pilihTanggal(page, hariProduksi);
  await tombol(page, "Atur Barang").click();
  const dialog = page.getByRole("dialog", { name: "Atur Barang" });
  await expect(dialog.getByRole("columnheader")).toHaveText(["Pilih", "Nama", "Kategori", "Satuan", "Jenis", "Stok Sistem"]);
  const cari = dialog.getByRole("searchbox", { name: "Cari nama atau SKU" });
  await cari.fill(a.sku);
  await dialog.getByRole("checkbox", { name: new RegExp(a.sku) }).check();
  await cari.fill(b.sku);
  await dialog.getByRole("checkbox", { name: new RegExp(b.sku) }).check();
  await cari.fill("");
  await dialog.getByRole("button", { name: "Filter Kategori" }).click();
  await page.getByRole("option", { name: a.kategori, exact: true }).click();
  await page.keyboard.press("Escape");
  await dialog.getByRole("checkbox", { name: new RegExp(a.sku) }).uncheck();
  await dialog.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
  await expect(page.getByText(b.nama, { exact: true })).toBeVisible();
});

test("P181-C Acuan Packing: kolom bahan dan Terapkan menambah bahan", async ({ page }) => {
  const { kode, namaBahan } = await fixtureProduksi();
  await page.goto("/central-kitchen/acuan-packing/");
  await tombol(page, "Tambah Acuan Packing").click();
  await page.getByLabel("Nama packing").fill("Packing uji " + kode);
  await page.getByRole("combobox", { name: "Satuan kemasan" }).click();
  await page.getByRole("option", { name: "Pcs " + kode, exact: true }).click();
  await tombol(page, "Atur Bahan").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("columnheader")).toHaveText(["Pilih", "Nama", "Kategori", "Satuan"]);
  await dialog.getByRole("searchbox", { name: "Cari barang" }).fill(namaBahan);
  await dialog.getByRole("checkbox", { name: /Pilih .*Tepung/ }).check();
  await dialog.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
  await expect(page.getByRole("table", { name: "Komposisi" })).toContainText(namaBahan);
});

test("P181-C identitas produk tetap fallback saat ck_kategori gagal", async ({ page }) => {
  const { kode, kuah } = await dataUji();
  const alamat = "**/rest/v1/ck_kategori?*";
  await page.route(alamat, (rute) => rute.fulfill({ status: 500, json: { message: "Gagal uji kategori" } }));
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
  await expect(dialog.getByText(kuah.sku, { exact: true })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Terapkan (1)", exact: true })).toBeVisible();
});
