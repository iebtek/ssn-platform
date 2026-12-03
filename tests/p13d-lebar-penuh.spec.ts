import { tungguDaftarLog } from "./siap-daftar-log";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")), reducedMotion: "no-preference" });

const menu = "/central-kitchen/";
const areaIsi = "main > .overflow-y-auto > div";
const sidebar = (page: Page) => page.getByRole("button", { name: "Buka atau tutup menu" });
const kartu = (page: Page, heading: string) => page.getByRole("heading", { name: heading, exact: true })
  .locator("xpath=ancestor::*[@data-slot='card'][1]");

type Layar = {
  nama: string;
  rute: string;
  tombol?: string;
  kartu?: string;
  pembanding?: "dua-kolom" | "harga";
  potret?: boolean;
};

const layar: Layar[] = [
  { nama: "penjualan", rute: "penjualan-ke-outlet", tombol: "Buat dokumen", kartu: "Informasi" },
  { nama: "stok-opname", rute: "stok-opname", tombol: "Buat dokumen", kartu: "Informasi dokumen", potret: true },
  { nama: "stok-terbuang", rute: "stok-terbuang", tombol: "Buat dokumen", kartu: "Informasi dokumen" },
  { nama: "inventori-detail", rute: "inventori-stok", kartu: "Informasi stok", potret: true },
  { nama: "purchase-order", rute: "purchase-order", tombol: "Buat dokumen", kartu: "Informasi Dokumen", potret: true },
  { nama: "faktur-pembelian", rute: "faktur-pembelian", tombol: "Buat dokumen", kartu: "Informasi Dokumen" },
  { nama: "bahan-baku", rute: "bahan-baku", tombol: "Buat bahan baku", kartu: "Buat bahan baku", potret: true },
  { nama: "supplier", rute: "supplier", tombol: "Buat supplier", kartu: "Buat supplier" },
  { nama: "pembeli", rute: "data-pembeli", tombol: "Tambah pembeli", kartu: "Buat pembeli" },
  { nama: "acuan-produksi", rute: "acuan-produksi", tombol: "Acuan Baru", pembanding: "dua-kolom" },
  { nama: "acuan-packing", rute: "acuan-packing", tombol: "Tambah Acuan Packing", pembanding: "dua-kolom" },
  { nama: "rencana-produksi", rute: "rencana-produksi", tombol: "Buat Rencana", pembanding: "dua-kolom" },
  { nama: "log-produksi", rute: "log-produksi", tombol: "Di luar rencana", pembanding: "dua-kolom" },
  { nama: "harga-produk", rute: "harga-produk", pembanding: "harga" },
];

async function dataUji() {
  const kode = randomUUID().slice(0, 8);
  const { access_token } = await sesiUji("qa-p13d-" + kode, "owner", true);
  const { rpc } = aksesProduksi(access_token);
  const [bahan, supplier] = await Promise.all([
    rpc<string>("ck_simpan_bahan", { nama: "Tepung " + kode, sku: "P13D-" + kode, satuan: [{ satuan: "g", konversi_ke_dasar: 1 }] }),
    rpc<string>("ck_simpan_supplier", { nama: "Pemasok " + kode, telepon: "uji" }),
  ]);
  const dasar = { tanggal: hariProduksi, draf: true, supplier_id: supplier };
  const item = { item_id: bahan, bahan_id: bahan, satuan: "g", qty: 10, harga_satuan: 10 };
  const [po, faktur, opname, terbuang] = await Promise.all([
    rpc<{ id: string }>("ck_simpan_po", { ...dasar, baris: [item] }),
    rpc<{ id: string }>("ck_simpan_faktur", { ...dasar, baris: [item] }),
    rpc<{ id: string }>("ck_simpan_opname", { ...dasar, baris: [{ item_id: bahan, rincian_satuan: { g: 10 } }] }),
    rpc<{ id: string }>("ck_simpan_terbuang", { ...dasar, baris: [{ ...item, alasan: "Rusak" }] }),
  ]);
  return {
    "inventori-stok": "?stok=" + bahan,
    "purchase-order": "?id=" + po.id,
    "faktur-pembelian": "?id=" + faktur.id,
    "stok-opname": "?id=" + opname.id,
    "stok-terbuang": "?id=" + terbuang.id,
  } as Record<string, string>;
}

async function buka(page: Page, layar: Layar, query = "") {
  await page.goto(menu + layar.rute + "/" + query);
  if (layar.rute === "log-produksi" && !query) await tungguDaftarLog(page);
  if (layar.tombol) await page.getByRole("button", { name: layar.tombol, exact: true }).click({ timeout: 10_000 });
  if (layar.kartu) return kartu(page, layar.kartu);
  if (layar.pembanding === "harga") return page.getByRole("table", { name: "Harga Produk" }).locator("xpath=../..");
  return page.locator("[data-tata-letak]");
}

function geometri(lokasi: Locator, bandingDuaKolom: boolean) {
  return lokasi.evaluate((el, { areaIsi, bandingDuaKolom }) => {
    const isi = document.querySelector(areaIsi)!;
    const kananIsi = isi.getBoundingClientRect().right - parseFloat(getComputedStyle(isi).paddingRight);
    const kotak = el.getBoundingClientRect();
    const luar = isi.parentElement!;
    const bawah = el.closest("section")?.querySelector('[aria-label="Ringkasan"]');
    const kartuKanan = bandingDuaKolom
      ? Math.max(...Array.from(el.querySelectorAll<HTMLElement>("[data-slot=card]"))
        .filter((k) => k.getClientRects().length).map((k) => k.getBoundingClientRect().right))
      : kotak.right;
    return {
      jarak: kananIsi - kartuKanan,
      lebar: kotak.width,
      geser: Math.max(document.documentElement.scrollWidth - innerWidth, luar.scrollWidth - luar.clientWidth),
      bilah: bawah ? kananIsi - bawah.getBoundingClientRect().right : 0,
    };
  }, { areaIsi, bandingDuaKolom });
}

async function aturSidebar(page: Page, terbuka: boolean) {
  const tombol = sidebar(page);
  if (await tombol.getAttribute("aria-expanded") !== String(terbuka)) await tombol.click();
  await expect(tombol).toHaveAttribute("aria-expanded", String(terbuka));
  await page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await Promise.allSettled(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished));
  });
}

async function banding(page: Page, gambar: Buffer, acuan: Buffer, nama: string) {
  const base64 = await page.evaluate(async ([kiri, kanan]) => {
    const [a, b] = await Promise.all([kiri, kanan].map(async (data) => {
      const img = new Image();
      img.src = "data:image/png;base64," + data;
      await img.decode();
      return img;
    }));
    const canvas = document.createElement("canvas");
    canvas.width = a.width + b.width + 16;
    canvas.height = Math.max(a.height, b.height) + 28;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#f0f0f0";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#171717";
    ctx.font = "14px sans-serif";
    ctx.fillText("Layar uji", 8, 19);
    ctx.fillText("Acuan Penjualan", a.width + 24, 19);
    ctx.drawImage(a, 0, 28);
    ctx.drawImage(b, a.width + 16, 28);
    return canvas.toDataURL().split(",")[1];
  }, [gambar.toString("base64"), acuan.toString("base64")]);
  const folder = "docs/modul/produksi-ck/qa-screenshot/p13d";
  await mkdir(folder, { recursive: true });
  await writeFile(folder + "/banding-" + nama + ".png", Buffer.from(base64, "base64"));
}

for (const lebar of [1280, 1536]) {
  test("P13d · seluruh form dan detail sejajar dengan Penjualan di " + lebar, async ({ page }, info) => {
    test.skip(info.project.name !== "chromium-1280", "Ukuran laptop diuji di Chromium.");
    await page.setViewportSize({ width: lebar, height: 900 });
    const dokumen = await dataUji();
    const pembanding: Record<string, number> = {};
    let potretPenjualan: Buffer | undefined;
    const detail = layar.filter((l) => l.tombol && dokumen[l.rute])
      .map((l) => ({ ...l, nama: l.nama + "-detail", tombol: undefined, potret: false }));
    for (const l of [...layar, ...detail]) {
      await test.step(l.nama, async () => {
        const sasaran = await buka(page, l, l.tombol ? "" : dokumen[l.rute]);
        await expect(sasaran).toBeVisible();
        const ukuran: number[] = [];
        for (const terbuka of [true, false]) {
          await aturSidebar(page, terbuka);
          const ukur = () => geometri(sasaran, l.pembanding === "dua-kolom");
          await expect.poll(async () => Math.abs((await ukur()).jarak)).toBeLessThanOrEqual(1);
          const { lebar: w, geser, bilah } = await ukur();
          expect(geser, l.nama).toBeLessThanOrEqual(1);
          expect(Math.abs(bilah), l.nama + " bilah bawah").toBeLessThanOrEqual(1);
          ukuran.push(w);
          if (l.nama === "penjualan") pembanding[String(terbuka)] = w;
          else expect(Math.abs(w - pembanding[String(terbuka)]), l.nama).toBeLessThanOrEqual(1);
        }
        expect(ukuran[1] - ukuran[0], l.nama).toBeGreaterThan(100);
        if (process.env.P13D_GAMBAR === "1" && lebar === 1536) {
          if (l.nama === "penjualan") potretPenjualan = await page.screenshot({ animations: "disabled" });
          if (l.potret && potretPenjualan) await banding(page, await page.screenshot({ animations: "disabled" }), potretPenjualan, l.nama + "-1536-kecil");
        }
      });
    }
  });
}

test("P13d · kartu form tetap muat di HP", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium-360", "Bukti visual HP dibuat sekali.");
  const penjualan = await buka(page, layar[0]);
  await expect(penjualan).toBeVisible();
  const acuan = await geometri(penjualan, false);
  const potret = process.env.P13D_GAMBAR === "1" ? await page.screenshot({ animations: "disabled" }) : undefined;
  const opname = await buka(page, layar[1]);
  await expect(opname).toBeVisible();
  expect(await geometri(opname, false)).toEqual(acuan);
  expect(acuan.geser).toBe(0);
  if (potret) await banding(page, await page.screenshot({ animations: "disabled" }), potret, "stok-opname-360");
});
