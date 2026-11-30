import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });
const ck = "/central-kitchen/";

async function fixture() {
  const kode = randomUUID().slice(0, 6);
  const { access_token } = await sesiUji("qa-p12c-" + kode, "owner", true);
  const { rpc, permintaan, saldo } = aksesProduksi(access_token);
  const tepung = "Tepung Tapioka " + kode;
  const nama = "Chili Oil " + kode;
  const bahan = await rpc<string>("ck_simpan_bahan", {
    nama: tepung, sku: "P12C-" + kode, satuan: [
      { satuan: "g", konversi_ke_dasar: 1 }, { satuan: "pack", konversi_ke_dasar: 1000 },
      { satuan: "sak", konversi_ke_dasar: 25000 },
    ],
  });
  const supplier = await rpc<string>("ck_simpan_supplier", { nama: "Pemasok " + kode, telepon: "uji" });
  await rpc("ck_simpan_faktur", { tanggal: hariProduksi, supplier_id: supplier,
    baris: [{ bahan_id: bahan, satuan: "g", qty: 63000, harga_satuan: 1 }] });
  const { produk_id, versi_id } = await rpc<{ produk_id: string; versi_id: string }>("ck_acuan_baru", { nama, satuan_hasil: "g" });
  const label = ["Botol 250 ml", "Botol 300 ml", "Sachet 10 ml", "Pouch 500 ml", "Jerigen 1 L"];
  const isi = [250, 300, 10, 500, 1000];
  const varian = [];
  const satuanKemasan = () => rpc<{ nama: string; id: string }[]>("ck_daftar_satuan_kemasan", {});
  const satuanAda = new Map((await satuanKemasan()).map(({ nama, id }) => [nama, id]));
  for (const [i, nama] of label.entries()) {
    const satuan = ["botol", "botol", "sachet", "pouch", "jerigen"][i];
    let satuan_kemasan_id = satuanAda.get(satuan);
    if (!satuan_kemasan_id) {
      try {
        satuan_kemasan_id = await rpc<string>("ck_atur_satuan_kemasan", { aksi: "tambah", nama: satuan });
      } catch (error) {
        satuan_kemasan_id = (await satuanKemasan()).find((unit) => unit.nama === satuan)?.id;
        if (!satuan_kemasan_id) throw error;
      }
      satuanAda.set(satuan, satuan_kemasan_id);
    }
    const acuan_packing_id = await rpc<string>("ck_simpan_acuan_packing", {
      nama: nama + " " + kode, satuan_kemasan_id, bahan: [{ bahan_id: bahan, jumlah: 1 }],
    });
    varian.push({ nama: nama + " " + kode, satuan, acuan_packing_id, isi: isi[i] });
  }
  await rpc("ck_simpan_draf_resep", { produk_id, versi_id, hasil_standar: 10200,
    baris: [{ jenis_item: "bahan", item_id: bahan, takaran: 1 }],
    kemasan: varian.map(({ acuan_packing_id, isi }) => ({ acuan_packing_id, isi })) });
  await rpc("ck_aktifkan_resep", { versi_id, alasan_perubahan: "Uji P12c" });
  const produk = await (await permintaan("ck_produk?select=id,nama,satuan_hasil&produk_induk_id=eq." + produk_id)).json() as
    { id: string; nama: string; satuan_hasil: string }[];
  const hasil = varian.map((v) => ({ ...v, id: produk.find((p) => p.nama === nama + " " + v.nama)!.id }));
  await rpc("ck_simpan_opname", { tanggal: hariProduksi, baris: [
    { jenis_item: "produk", item_id: produk_id, rincian_satuan: { g: 1200 } },
    ...hasil.map((v, i) => ({ jenis_item: "produk", item_id: v.id, rincian_satuan: { [v.satuan]: [16, 6, 120, 4, 0][i] } })),
  ] });
  return { produk_id, bahan, tepung, nama, kode, varian: hasil, saldo, permintaan };
}

test("P12c · hitung bahan campur satuan dan opname produk per varian", async ({ page }, info) => {
  const f = await fixture();
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  await page.goto(ck + "stok-opname/");
  const tombol = (name: string) => page.getByRole("button", { name, exact: true });
  await tombol("Buat dokumen").click();
  await tombol("Atur Barang").click();
  const pilih = page.getByRole("dialog", { name: "Atur Barang" });
  for (const nama of [f.tepung, f.nama]) {
    await pilih.getByLabel("Cari nama atau SKU").fill(nama);
    const centang = pilih.getByRole("checkbox", { name: new RegExp("^" + nama) });
    await expect(centang).toHaveCount(1);
    await centang.check();
  }
  await pilih.getByRole("button", { name: "Terapkan" }).click();
  const kelompok = (nama: string) => page.locator("[data-opname-barang]").filter({ has: page.getByText(nama, { exact: true }) }).filter({ visible: true });
  const bahan = kelompok(f.tepung), produk = kelompok(f.nama);
  await expect(bahan.getByRole("textbox")).toHaveCount(4);
  for (const [unit, jumlah] of [["sak", "2"], ["pack", "10"], ["g", "500"]]) {
    await bahan.getByRole("textbox", { name: unit, exact: true }).fill(jumlah);
  }
  await expect(bahan.getByText("60,5 kg", { exact: false }).filter({ visible: true }).first()).toBeVisible();
  await expect(bahan.getByText("−2,5 kg", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(produk.getByRole("textbox", { name: /^Stok fisik/ })).toHaveCount(6);
  await produk.getByRole("textbox", { name: "Stok fisik Belum dikemas · " + f.nama }).fill("1080");
  for (const [i, jumlah] of ["16", "5", "120", "4"].entries()) {
    await produk.getByRole("textbox", { name: "Stok fisik " + f.varian[i].nama + " · " + f.nama }).fill(jumlah);
  }
  await expect(produk.getByText("10.200 → 9.780 g", { exact: false })).toBeVisible();
  const kecil = page.viewportSize()!.width === 360;
  if (kecil) await produk.getByText("Catatan per varian", { exact: true }).click();
  const catatan = "Catatan " + f.varian[1].nama + " · " + f.nama;
  await produk.getByRole("textbox", { name: catatan, exact: true }).fill("Uji satu botol");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  if (process.env.P12C_GAMBAR && info.project.name.startsWith("chromium")) {
    if (kecil) await produk.getByText("Catatan per varian", { exact: true }).click();
    const viewport = page.viewportSize()!;
    await page.setViewportSize({ ...viewport, height: kecil ? 1650 : 1250 });
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      document.querySelector("main > .overflow-y-auto")?.scrollTo(0, 0);
    });
    await page.screenshot({ path: `docs/modul/produksi-ck/qa-screenshot/p12c/opname-${viewport.width}.png`, animations: "disabled" });
    await page.setViewportSize(viewport);
  }
  await tombol("Simpan Draf").click();
  await expect(page.getByRole("status").filter({ hasText: "tersimpan sebagai draf" })).toBeVisible();
  await tombol("Ubah").click();
  await expect(produk.getByRole("textbox", { name: "Stok fisik " + f.varian[4].nama + " · " + f.nama })).toHaveValue("");
  await produk.getByRole("textbox", { name: "Stok fisik " + f.varian[4].nama + " · " + f.nama }).fill("0");
  await tombol("Simpan Final").click();
  await tombol("Ya, simpan").click();
  await expect(page.getByRole("status").filter({ hasText: "tersimpan." })).toBeVisible();
  expect(await Promise.all([f.bahan, f.produk_id, f.varian[1].id].map(f.saldo))).toEqual([60500, 1080, 5]);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".opname-cetak")).toContainText(f.varian[1].nama);
  await expect(page.locator(".opname-cetak")).toContainText("Uji satu botol");
  await page.emulateMedia({ media: "screen" });

  const nomor = await page.getByLabel("Nomor dokumen", { exact: true }).inputValue();
  await page.getByRole("link", { name: "Kembali ke Stok Opname" }).click();
  await page.getByRole("textbox", { name: /cari/i }).fill(f.varian[1].nama);
  const dokumen = page.getByRole("row").filter({ hasText: nomor });
  await expect(dokumen.getByRole("cell", { name: "2", exact: true })).toBeVisible();

  await page.goto(ck + "inventori-stok/");
  await page.getByRole("textbox", { name: "Cari barang" }).fill(f.nama);
  const tabel = page.getByRole("table", { name: "Inventori Stok" });
  await expect(tabel.getByRole("row").filter({ hasText: "total setara" })).toContainText("9.780");
  await expect(tabel.getByRole("row").filter({ hasText: "Belum dikemas" }).filter({ hasText: "Menunggu packing" })).toContainText("1.080");
  for (const v of f.varian) await expect(tabel.getByText(v.nama, { exact: true })).toBeVisible();
  await expect(tabel.getByRole("row").filter({ hasText: f.varian[4].nama })).toContainText("Kosong");
  if (process.env.P12C_GAMBAR && info.project.name.startsWith("chromium")) {
    await page.screenshot({ path: `docs/modul/produksi-ck/qa-screenshot/p12c/inventori-${page.viewportSize()!.width}.png`, animations: "disabled" });
  }
  await tabel.getByRole("button", { name: "Lihat stok " + f.nama + " · Belum dikemas", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Detail Stok/ })).toBeVisible();
  await expect(page.getByRole("region", { name: "Informasi stok" })).toContainText("1.080 g");

  await page.goto(ck + "stok-terbuang/");
  await tombol("Buat dokumen").click();
  await tombol("Atur Barang").click();
  await pilih.getByLabel("Cari nama atau SKU").fill(f.nama);
  await expect(pilih.getByRole("checkbox", { name: new RegExp(f.nama + " · Belum dikemas") })).toBeVisible();
  await expect(pilih.getByRole("checkbox", { name: new RegExp(f.nama + " " + f.varian[1].nama) })).toBeVisible();
});
