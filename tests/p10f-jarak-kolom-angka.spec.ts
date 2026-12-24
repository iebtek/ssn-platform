import { dataFotoNotaUji } from "./p14b-nota-fixture";
import { penjualanContohUntukTes } from "./p11e-contoh-fixture";
import { randomUUID } from "node:crypto";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { cekTabelGeser } from "./cek-tabel-geser";
import { sesiUji, storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")), colorScheme: "light" });

async function siapkanDokumen() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:(54321|60101|60201|60301|60401|60501|60601|60701|60801)$/.test(url))
    throw Error("P10f memakai Supabase lokal.");
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p10f-" + kode, "owner", true);
  async function simpan<T>(nama: string, data: object): Promise<T> {
    const respons = await fetch(url + "/rest/v1/rpc/ck_simpan_" + nama, {
      method: "POST",
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: "Bearer " + sesi.access_token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ data }),
    });
    expect(respons.ok, nama + " · HTTP " + respons.status).toBe(true);
    return respons.json();
  }

  const [bahan_id, supplier_id] = await Promise.all([
    simpan<string>("bahan", { nama: "Bahan P10f " + kode, sku: "P10F-" + kode,
      satuan: [{ satuan: "g", konversi_ke_dasar: 1 }] }),
    simpan<string>("supplier", { nama: "Pemasok P10f " + kode, telepon: "uji" }),
  ]);
  const tanggal = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
  const data = { tanggal, supplier_id, baris: [{ bahan_id, satuan: "g", qty: 20, harga_satuan: 1400 }] };
  const faktur = await simpan<{ nomor: string }>("faktur", { ...data, ...await dataFotoNotaUji(sesi.access_token) });
  const po = await simpan<{ nomor: string }>("po", { ...data, draf: true });
  return { bahan_id, faktur, po };
}

async function cekBatasAngka(tabel: Locator, namaAngka: string, namaBerikutnya: string) {
  const kepala = tabel.getByRole("columnheader", { name: namaAngka, exact: true });
  await expect(kepala).toBeVisible();
  await expect(kepala).toHaveCSS("text-align", "right");
  const kolom = await kepala.evaluate((el) => (el as HTMLTableCellElement).cellIndex);
  await expect(tabel.getByRole("columnheader").nth(kolom + 1)).toHaveText(namaBerikutnya);
  if (namaBerikutnya === "Aksi") await tabel.locator("..").evaluate((wadah) => {
    // Ukur pasangan saat Aksi yang beku sudah berada di sisi Total.
    wadah.scrollLeft = wadah.scrollWidth;
  });

  const isi = tabel.locator("tbody tr").first().getByRole("cell");
  await expect(isi.nth(kolom)).toHaveCSS("text-align", "right");
  for (const sel of [kepala, isi.nth(kolom)]) {
    const jarak = await sel.evaluate((el) => {
      const tepiIsi = (sel: Element) => {
        const isi = document.createRange();
        isi.selectNodeContents(sel);
        return isi.getBoundingClientRect();
      };
      return tepiIsi(el.nextElementSibling!).left - tepiIsi(el).right;
    });
    expect(jarak, namaAngka + " → " + namaBerikutnya + " · jarak isi sel").toBeGreaterThanOrEqual(24);
  }

  const sebelumnya = tabel.getByRole("columnheader").nth(kolom - 1);
  await expect(sebelumnya).toHaveCSS("text-align", "right");
  await expect(sebelumnya).toHaveCSS("padding-right", "6px");
  await expect(isi.nth(kolom - 1)).toHaveCSS("padding-right", "6px");
}

async function tangkap(page: Page, tabel: Locator, nama: string) {
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (!process.env.P10F_GAMBAR) return;
  if (lebar === 360) {
    const angka = tabel.locator("thead [data-angka]").last();
    await angka.evaluate((sel) => {
      const wadah = sel.closest<HTMLElement>("[data-slot=table-container]")!;
      const tepiBeku = sel.parentElement!.firstElementChild!.getBoundingClientRect().right;
      wadah.scrollLeft += sel.getBoundingClientRect().left - tepiBeku;
    });
  }
  await tabel.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: "docs/modul/produksi-ck/qa-screenshot/p10f/" + nama + "-" + lebar + ".png",
    animations: "disabled", scale: "css",
  });
}

test("P10f · jeda setelah angka di Detail Stok dan daftar pembelian", async ({ page }) => {
  const { bahan_id, faktur, po } = await siapkanDokumen();
  await page.goto("/central-kitchen/inventori-stok/?stok=" + bahan_id);
  const gerakan = page.getByRole("table", { name: /Stok Setelah/ });
  const harga = page.getByRole("table", { name: /Modal sesudah/ });
  await expect(gerakan.getByRole("link", { name: "Buka " + faktur.nomor })).toBeVisible();
  await cekBatasAngka(gerakan, "Stok Setelah", "Dokumen");
  await cekBatasAngka(harga, "Modal sesudah", "Dokumen");
  if (page.viewportSize()!.width === 360) {
    await tangkap(page, gerakan, "pergerakan-stok");
    await tangkap(page, harga, "riwayat-harga-beli");
  } else {
    await tangkap(page, gerakan, "detail-stok");
  }

  for (const [jalur, nama, nomor, sesudahTotal] of [
    ["purchase-order", "Purchase Order", po.nomor, "Status"],
    ["faktur-pembelian", "Faktur Pembelian", faktur.nomor, "Pembayaran"],
  ]) {
    await page.goto("/central-kitchen/" + jalur + "/");
    await page.getByRole("textbox", { name: "Cari dokumen" }).fill(nomor);
    const tabel = page.getByRole("table", { name: nama, exact: true });
    await expect(tabel.locator("tbody tr")).toHaveCount(1);
    await expect(tabel.getByRole("cell", { name: nomor, exact: true })).toBeVisible();
    await cekBatasAngka(tabel, "Total", sesudahTotal);
    await tangkap(page, tabel, jalur);
  }
});

test("P10f · TabelCK memberi jeda dari Total ke Status di Penjualan", async ({ page }) => {
  await penjualanContohUntukTes(page);
  await page.goto("/central-kitchen/penjualan-ke-outlet/");
  const tabel = page.getByRole("table", { name: "Penjualan", exact: true });
  await expect(tabel.getByRole("cell", { name: "PJ-20261129-003", exact: true })).toBeVisible();
  await cekBatasAngka(tabel, "Total", "Status");
  await tangkap(page, tabel, "penjualan");

  await page.getByRole("button", { name: "Buat dokumen" }).click();
  await page.getByRole("button", { name: "Atur Barang" }).click();
  const pemilih = page.getByRole("dialog", { name: "Atur Barang" }).getByRole("table", { name: "Pilihan barang" });
  if (page.viewportSize()!.width < 640) {
    await cekTabelGeser(pemilih);
    const kartu = pemilih.getByRole("row").filter({ has: page.getByRole("checkbox") }).first();
    await expect(kartu.getByRole("checkbox")).toBeVisible();
    const stok = pemilih.getByRole("columnheader", { name: "Stok CK" });
    await stok.scrollIntoViewIfNeeded();
    await expect(stok).toBeInViewport();
  } else {
    await expect(pemilih.getByRole("columnheader", { name: "Stok CK" })).toHaveCSS("padding-right", "24px");
  }
});
