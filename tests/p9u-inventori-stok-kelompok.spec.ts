import { expect, test, type Page } from "@playwright/test";
import { katalogStokUji } from "./p11f-fixture";

const alamat = "/central-kitchen/inventori-stok/";

const bahanBaku = "! Bahan P9u";
const bahan = (i: number) => ({
  id: "bahan-p9u-" + i, nama: bahanBaku + " " + i, sku: "P9U-" + i, status: "aktif",
  monitor: false, min_stok: null, kategori_id: "p9u",
});

async function katalogUji(page: Page, jumlah = 1) {
  const fixture = await katalogStokUji();
  const ids = [fixture.induk, ...fixture.varian.map((v) => v.id)];
  const filterProduk = (kolom: string) => kolom + "=in.(" + ids.join(",") + ")";
  const [produk, saldo, rekap] = await Promise.all([
    fixture.baca<unknown[]>("ck_produk?" + filterProduk("id")),
    fixture.baca<unknown[]>("ck_daftar_stok?" + filterProduk("item_id")),
    fixture.baca<unknown[]>("rpc/ck_rekap_stok?mulai=" + fixture.hari.slice(0, 7) + "-01&akhir=" + fixture.hari + "&" + filterProduk("item_id")),
  ]);
  const daftar = Array.from({ length: jumlah }, (_, i) => bahan(i + 1));
  const data: Record<string, unknown> = {
    ck_bahan: daftar,
    ck_bahan_satuan: daftar.map(({ id }) => ({ bahan_id: id, satuan: "g", urutan: 1, konversi_ke_dasar: 1, status: "aktif" })),
    ck_produk: produk,
    ck_kategori: [{ id: "p9u", nama: "Bumbu" }],
    ck_daftar_stok: [...saldo, ...daftar.map(({ id }) => ({ item_id: id, saldo: 80 }))],
    ck_rekap_stok: [...rekap, ...daftar.map(({ id }) => ({ item_id: id, saldo_akhir: 80, awal: 80 }))],
  };
  await page.route(/\/rest\/v1\/(?:rpc\/)?ck_(bahan|bahan_satuan|produk|kategori|daftar_stok|rekap_stok)\b/, (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("select") === "harga_modal") return route.continue();
    const path = url.pathname;
    return route.fulfill({ json: data[path.split("/").at(-1)!] });
  });
  return fixture;
}

test("Inventori Stok · induk dan varian mengikuti pola Harga Produk dan punya detail sendiri", async ({ page, browser }, info) => {
  const { nama: namaInduk, induk: idInduk, varian, label } = await katalogUji(page);
  await page.goto(alamat);
  const daftar = page.getByRole("table", { name: "Inventori Stok", exact: true });
  const row = (nama: string) => daftar.getByRole("row").filter({ has: page.getByRole("button", { name: "Lihat stok " + nama, exact: true }) });
  const induk = row(namaInduk);
  const curah = row(namaInduk + " · Belum dikemas");
  const botol150 = row(varian[0].nama);
  const botol250 = row(varian[1].nama);
  const biasa = row(bahanBaku + " 1");
  const indentasi = ".lucide-corner-down-right";
  await expect(induk.getByText("2 varian", { exact: false })).toBeVisible();
  await expect(biasa.getByRole("cell", { name: "Bahan", exact: true })).toBeVisible();
  await expect(biasa.getByRole("cell", { name: "80", exact: true }).last()).toBeVisible();
  await expect(biasa.locator(indentasi)).toHaveCount(0);
  await expect(botol150.locator(indentasi)).toBeVisible();
  await expect(botol250.locator(indentasi)).toBeVisible();
  expect((await induk.boundingBox())!.y).toBeLessThan((await botol150.boundingBox())!.y);
  expect((await botol150.getByText(label[0], { exact: true }).boundingBox())!.x)
    .toBeGreaterThan((await induk.getByText(namaInduk, { exact: false }).last().boundingBox())!.x + 8);
  await expect(induk.getByRole("cell", { name: "1.380", exact: true }).last()).toBeVisible();
  await expect(curah.getByRole("cell", { name: "1.200", exact: true }).last()).toBeVisible();
  await expect(curah.getByText("Menunggu packing", { exact: true })).toBeVisible();
  await expect(botol150.getByRole("cell", { name: "18", exact: true }).last()).toBeVisible();

  const gulir = daftar.locator("..");
  const status = daftar.getByRole("columnheader", { name: "Status", exact: true });
  const aksi = daftar.getByRole("columnheader", { name: "Aksi", exact: true });
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (lebar === 1280) {
    const utuh = async (label: typeof status) => label.evaluate((el) => {
      const wadah = el.closest('[data-slot="table-container"]')!.getBoundingClientRect();
      const aksi = el.closest("tr")!.lastElementChild!.getBoundingClientRect();
      const teks = document.createRange();
      teks.selectNodeContents(el);
      const rect = teks.getBoundingClientRect();
      const batas = el === el.closest("tr")!.lastElementChild ? wadah.right : Math.min(aksi.left, wadah.right);
      return rect.left >= wadah.left && rect.right <= batas + 1;
    });
    await expect.poll(() => utuh(status)).toBe(true);
    await expect.poll(() => utuh(aksi)).toBe(true);
    for (const baris of [biasa, induk, curah, botol150, botol250]) {
      const lencana = baris.getByText(baris === curah ? "Menunggu packing" : baris === botol250 ? "Kosong" : "Normal", { exact: true });
      const selAksi = baris.getByRole("cell").last();
      const [kotakLencana, kotakAksi] = await Promise.all([lencana.boundingBox(), selAksi.boundingBox()]);
      expect(kotakLencana!.x + kotakLencana!.width).toBeLessThanOrEqual(kotakAksi!.x + 1);
    }
    expect(await gulir.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  } else if (lebar === 360) {
    expect(await gulir.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(0);
    await gulir.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
    await expect.poll(() => gulir.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    await gulir.evaluate((el) => { el.scrollLeft = 0; });
  }

  const cari = page.getByRole("textbox", { name: "Cari barang", exact: true });
  await cari.fill(label[0]);
  await expect(induk).toBeVisible();
  await expect(botol150).toBeVisible();
  await expect(botol250).toHaveCount(0);
  await expect(biasa).toHaveCount(0);
  await cari.fill(namaInduk);
  await expect(botol150).toBeVisible();
  await expect(botol250).toBeVisible();

  for (const [baris, id, saldo] of [
    [induk, idInduk, "1.200 g"],
    [botol150, varian[0].id, "18 " + varian[0].satuan_hasil],
  ] as const) {
    await baris.getByRole("button", { name: /^Lihat stok/ }).click();
    await expect(page).toHaveURL(alamat + "?stok=" + id);
    await expect(page.getByRole("region", { name: "Informasi stok" }).getByText(saldo, { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^Detail Stok/ })).toBeVisible();
    await page.getByRole("link", { name: "Kembali ke Inventori Stok" }).click();
  }

  if (process.env.P9U_GAMBAR && info.project.name.startsWith("chromium")) {
    await cari.fill("");
    await cari.blur();
    const kiri = await page.screenshot({ animations: "disabled", scale: "css" });
    await page.goto("/central-kitchen/harga-produk/");
    await page.getByRole("searchbox", { name: "Cari barang", exact: true }).fill("Minyak Bawang");
    await page.getByRole("searchbox", { name: "Cari barang", exact: true }).blur();
    await expect(page.getByRole("table", { name: "Harga Produk" })
      .getByText("Botol 150 ml", { exact: true }).filter({ visible: true })).toBeVisible();
    const kanan = await page.screenshot({ animations: "disabled", scale: "css" });
    const { width, height } = page.viewportSize()!;
    const galeri = await browser.newPage({ viewport: { width: width * 2, height } });
    try {
      await galeri.setContent('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0;display:flex">' + [kiri, kanan].map((gambar) =>
        `<img style="flex:none;width:${width}px;height:${height}px" src="data:image/png;base64,${gambar.toString("base64")}">`).join(""));
      await galeri.screenshot({ path: `docs/modul/produksi-ck/qa-screenshot/p9u/banding-${width}.png` });
    } finally {
      await galeri.close();
    }
  }
});

test("Inventori Stok · halaman berikutnya mengulang induk kelompok yang berlanjut", async ({ page }) => {
  const { nama: namaInduk, varian } = await katalogUji(page, 23);
  await page.goto(alamat);
  const daftar = page.getByRole("table", { name: "Inventori Stok", exact: true });
  await expect(daftar.getByRole("button", { name: "Lihat stok " + varian[0].nama, exact: true })).toBeVisible();
  await expect(daftar.getByRole("button", { name: "Lihat stok " + varian[1].nama, exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Halaman berikutnya" }).click();
  await expect(daftar.getByText("(lanjutan)", { exact: false })).toBeVisible();
  await expect(daftar.getByRole("button", { name: "Lihat stok " + namaInduk, exact: true })).toBeVisible();
  await expect(daftar.getByRole("button", { name: "Lihat stok " + varian[1].nama, exact: true })).toBeVisible();
});
