import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { RincianCekNota } from "../apps/web/app/central-kitchen/faktur-pembelian/data-nota";
import { storagePeran } from "./local-auth.mjs";

const id = "00000000-0000-4000-8000-000000000007";
const bahanId = "00000000-0000-4000-8000-000000000008";
const judul = "Barang di nota, tidak ada di PO ini";
const lokasi = "docs/modul/finance/qa-screenshot/bug-7";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

async function banding(page: Page, bagian: Locator) {
  await mkdir(lokasi, { recursive: true });
  const pembanding = await page.context().newPage();
  const viewport = page.viewportSize()!;
  try {
    await page.setViewportSize({ width: viewport.width, height: 1400 });
    await pembanding.route("https://fonts.googleapis.com/**", (route) => route.abort());
    await pembanding.setViewportSize({ width: 1000, height: 800 });
    const mockup = pathToFileURL(resolve("docs/modul/finance/referensi-mockup/mockup-bug7-barang-di-nota-hp.html")).href;
    for (const tema of ["light", "dark"]) {
      await page.evaluate((tema) => document.documentElement.classList.toggle("dark", tema === "dark"), tema);
      const aplikasi = await bagian.screenshot({ animations: "disabled", scale: "css" });
      await pembanding.goto(mockup);
      await pembanding.evaluate((tema) => { document.documentElement.dataset.theme = tema; }, tema);
      const acuan = await pembanding.locator(".screen").filter({ hasText: "A · kartu per barang" }).locator(".sec").screenshot();
      await pembanding.setContent(`<style>body{margin:0;font:16px system-ui}main{display:flex;align-items:start;gap:12px;width:max-content;background:#eee;padding:8px}h2{font-size:16px;margin:0 0 6px}img{display:block}</style><main>
        <section><h2>Mockup A</h2><img src="data:image/png;base64,${acuan.toString("base64")}"></section>
        <section><h2>Aplikasi 360 px</h2><img src="data:image/png;base64,${aplikasi.toString("base64")}"></section>
      </main>`);
      await pembanding.locator("main").screenshot({ path: `${lokasi}/banding-360-${tema}.png`, scale: "css" });
    }
  } finally {
    await page.setViewportSize(viewport);
    await pembanding.close();
  }
}

test("BUG-7 · kartu HP memuat aksi dan barang PO lain, laptop memakai tabel", async ({ page }, info) => {
  const nota: RincianCekNota = {
    id, nomor: "FP-UJI-007", supplier: "Pemasok Uji", tanggal: "2026-12-07", dibuat: "2026-12-07T00:00:00Z",
    selesai: "2026-12-07T00:01:00Z", status: "perlu_cek", alasan: null, peran: "inventory",
    po: "PO-UJI-007", foto: [], contoh: false, upaya: id, total: 100, totalNota: 313000,
    baris: [{ id, nama: "Saset Uji", satuan: "pcs", jumlah: 1, harga: 100, hargaPO: 100 }],
    barangLuar: [
      { indeks: 0, nama: "Barang contoh", satuan: "Pcs", jumlah: 1, harga: 265000, subtotal: 265000, bahanId: null, poLain: null },
      { indeks: 1, nama: "Kunyit", satuan: "kg", jumlah: 2, harga: 24000, subtotal: 48000, bahanId: null, poLain: "PO-20261205-005" },
    ],
  };
  await page.route("**/rest/v1/ck_bahan?*", (route) => route.fulfill({
    json: [{ id: bahanId, nama: "Kemasan Uji", status: "aktif" }],
  }));
  await page.route("**/rpc/ck_rincian_cek_nota", (route) => route.fulfill({ json: nota }));
  await page.route("**/rpc/ck_tambah_barang_luar_po", (route) => {
    expect(route.request().postDataJSON().data).toMatchObject({ id, indeks: 0, bahan_id: bahanId, alasan: "Barang nota dikonfirmasi." });
    nota.barangLuar = nota.barangLuar!.slice(1);
    return route.fulfill({ json: id });
  });
  await page.goto("/central-kitchen/faktur-pembelian/?cek=" + id);
  const bagian = page.getByRole("region", { name: judul });
  const hp = page.viewportSize()!.width === 360;
  const kartu = bagian.getByRole("list", { name: judul });
  const tabel = bagian.getByRole("table", { name: judul });
  const barang = hp ? kartu.getByRole("listitem") : tabel.getByRole("row");
  const biasa = barang.filter({ hasText: "Barang contoh" });
  const poLain = barang.filter({ hasText: "Kunyit" });
  const pilihan = biasa.getByRole("combobox", { name: "Bahan Baku Barang contoh" });
  const tambah = biasa.getByRole("button", { name: "Tambahkan" });

  await expect(hp ? kartu : tabel).toBeVisible();
  await expect(hp ? tabel : kartu).toHaveCount(0);
  await expect(biasa.getByRole("link", { name: "Tambah Bahan Baku" })).toHaveAttribute("href", "/central-kitchen/bahan-baku/?buat=1");
  await expect(pilihan).toBeEnabled();
  await expect(tambah).toBeDisabled();
  await expect(poLain.getByText("Dibayar lewat PO itu", { exact: true })).toBeVisible();
  await expect(poLain.getByRole("combobox")).toHaveCount(0);
  await expect(poLain.getByRole("button")).toHaveCount(0);
  if (hp) {
    await expect(biasa.getByText("Di nota 1 Pcs", { exact: true })).toBeVisible();
    await expect(biasa.getByText("Rp265.000", { exact: true })).toBeVisible();
    await expect(poLain.getByText("Ada di PO-20261205-005", { exact: true })).toHaveClass(/bg-blue-100/);
    const kotak = (await biasa.boundingBox())!;
    for (const kontrol of [pilihan, tambah]) {
      const batas = (await kontrol.boundingBox())!;
      expect(batas.x).toBeGreaterThan(kotak.x);
      expect(batas.x + batas.width).toBeLessThan(kotak.x + kotak.width);
      expect(batas.width).toBeGreaterThan(kotak.width * 0.9);
    }
    expect(await bagian.evaluate((el) => el.scrollWidth)).toBe(await bagian.evaluate((el) => el.clientWidth));
    if (process.env.BUG7_BANDING && info.project.name === "chromium-360") await banding(page, bagian);
  } else {
    await expect(tabel.getByRole("columnheader")).toHaveText(["Barang di nota", "Jml di Nota", "Harga nota", "Bahan Baku", "Aksi"]);
  }

  await pilihan.click();
  await page.getByRole("option", { name: "Kemasan Uji" }).click();
  await expect(tambah).toBeEnabled();
  await page.getByRole("textbox", { name: "Alasan", exact: true }).fill("Barang nota dikonfirmasi.");
  await tambah.click();
  await expect(biasa).toHaveCount(0);
  await expect(poLain).toBeVisible();
});
