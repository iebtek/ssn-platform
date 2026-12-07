import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import type { RincianCekNota } from "../apps/web/app/central-kitchen/faktur-pembelian/data-nota";
import { storagePeran } from "./local-auth.mjs";

const id = "00000000-0000-4000-8000-000000001406";
const url = "/central-kitchen/faktur-pembelian/?cek=" + id;
const nama = "Alu Sachet Uji";
const pesanAlasan = "Isi alasan bila ada barang yang tidak bisa dicek ke nota atau total berbeda dari nota.";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const harga = (page: Page) => page.getByLabel("Penyesuaian Harga Satuan " + nama, { exact: true }).filter({ visible: true });
const alasan = (page: Page) => page.getByRole("textbox", { name: "Alasan", exact: true });
const tampil = (page: Page, label: string) => page.getByText(label, { exact: true }).filter({ visible: true });

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

function notaUji(): RincianCekNota {
  return {
    id, nomor: "FP-UJI-001", supplier: "Pemasok Uji", tanggal: "2026-12-07", dibuat: "2026-12-07T00:00:00Z",
    selesai: "2026-12-07T00:01:00Z", status: "perlu_cek", penyebab: "berhasil", peran: "inventory",
    po: "PO-UJI-001", alasan: null, contoh: false, upaya: id, foto: [], total: 100, totalNota: 265000,
    baris: [{ id, nama, satuan: "pcs", jumlah: 1, harga: 100, hargaPO: 100,
      nota: { jumlahNota: null, hargaNota: null, tidakAdaDiNota: true } }],
    barangLuar: [{ indeks: 0, nama: "Barang contoh", satuan: "pcs", jumlah: 1, harga: 265000, subtotal: 265000,
      bahanId: null, poLain: null }],
  };
}

async function banding(page: Page) {
  const area = page.viewportSize()!;
  const lokasi = "docs/modul/finance/qa-screenshot/p14c-6";
  await mkdir(lokasi, { recursive: true });
  const mockup = await page.context().newPage();
  try {
    await page.setViewportSize({ width: area.width, height: area.width === 360 ? 1240 : 1050 });
    await mockup.setViewportSize({ width: 1500, height: 1100 });
    await mockup.goto(pathToFileURL(resolve("docs/modul/finance/referensi-mockup/mockup-cek-harga-v4.html")).href);
    const layar = mockup.locator(area.width === 360 ? ".screen .hp" : ".screen .desk").first();
    const pembanding = await page.context().newPage();
    try {
      for (const tema of ["light", "dark"]) {
        await page.evaluate((nilai) => document.documentElement.classList.toggle("dark", nilai === "dark"), tema);
        await mockup.evaluate((nilai) => { document.documentElement.dataset.theme = nilai; }, tema);
        const aplikasi = await page.screenshot({ fullPage: true, animations: "disabled", scale: "css" });
        const contoh = await layar.screenshot({ scale: "css" });
        await pembanding.setContent(`<style>body{margin:0;font:16px system-ui}main{display:flex;align-items:start;width:max-content;background:#eee;padding:8px;gap:12px}
          h2{font-size:16px;margin:0 0 6px}img{display:block}</style><main>
          <section><h2>Mockup Owner</h2><img src="data:image/png;base64,${contoh.toString("base64")}"></section>
          <section><h2>Aplikasi ${area.width} px</h2><img src="data:image/png;base64,${aplikasi.toString("base64")}"></section></main>`);
        await pembanding.locator("main").screenshot({ path: `${lokasi}/banding-${area.width}-${tema}.png`, scale: "css" });
      }
    } finally { await pembanding.close(); }
  } finally {
    await page.setViewportSize(area);
    await mockup.close();
  }
}

test("P14c-6 · barang hilang dan barang tambahan, selisih serta alasan di dua tindakan", async ({ page }, info) => {
  const nota = notaUji();
  let dipanggil = 0;
  await page.route("**/rpc/ck_rincian_cek_nota", (route) => route.fulfill({ json: nota }));
  await page.route("**/rpc/ck_putuskan_harga_nota", (route) => {
    dipanggil++;
    expect(route.request().postDataJSON().data).toMatchObject({ keputusan: "setujui", alasan: "Nota dikonfirmasi." });
    nota.status = "siap_bayar";
    return route.fulfill({ status: 204 });
  });
  await page.goto(url);
  await expect(tampil(page, "1 barang Faktur tidak ada di nota · 1 barang di nota tidak ada di Faktur.")).toBeVisible();
  await expect(tampil(page, "Tidak ada di nota")).toBeVisible();
  await expect(tampil(page, "Perlu cek manual")).toBeVisible();
  await expect(tampil(page, "beda Rp264.900 dari nota")).toBeVisible();
  await expect(alasan(page)).toHaveAccessibleDescription(/wajib karena ada barang.*total berbeda/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  if (process.env.P14C6_BANDING && info.project.name.startsWith("chromium")) await banding(page);

  await tombol(page, "Pakai Harga PO").click();
  await expect(tampil(page, pesanAlasan)).toBeVisible();
  await tombol(page, "Pakai Penyesuaian Harga").click();
  await expect(tampil(page, pesanAlasan)).toBeVisible();
  expect(dipanggil).toBe(0);
  await harga(page).fill("200");
  await expect(tampil(page, "Perlu cek manual")).toHaveCount(0);
  await expect(tampil(page, "beda Rp264.800 dari nota")).toBeVisible();
  await expect(tampil(page, "+Rp100")).toHaveCount(2);
  await expect(tampil(page, "Tidak ada di nota")).toBeVisible();
  await alasan(page).fill("Nota dikonfirmasi.");
  await tombol(page, "Pakai Harga PO").click();
  await expect(page.getByText("Harga Faktur tersimpan. Faktur siap dibayar.")).toBeVisible();
  expect(dipanggil).toBe(1);
});

test("P14c-6 · tanpa PO, hanya total yang lengkap diberi label sesuai nota", async ({ page }) => {
  const nota = notaUji();
  nota.baris[0].nota = { hargaNota: 100, jumlahNota: 1 };
  nota.barangLuar = [];
  nota.totalNota = 100;
  await page.route("**/rpc/ck_rincian_cek_nota", (route) => route.fulfill({ json: nota }));
  await page.goto(url);
  await expect(tampil(page, "sama dengan PO")).toHaveClass(/text-muted-foreground/);
  nota.po = null;
  nota.baris[0].hargaPO = null;
  await page.reload();
  await expect(tampil(page, "sama dengan Faktur")).toHaveClass(/text-muted-foreground/);
  await expect(tampil(page, "sesuai nota")).toBeVisible();
  await expect(alasan(page)).not.toHaveAttribute("required", "");

  nota.baris[0].nota = { hargaNota: null, jumlahNota: 1, tidakTerbaca: true };
  nota.status = "siap_bayar";
  nota.totalNota = 200;
  await page.reload();
  await expect(tampil(page, "1 barang Faktur tidak terbaca di nota.")).toBeVisible();
  await expect(tampil(page, "Perlu cek manual")).toBeVisible();
  await expect(tampil(page, "sesuai nota")).toHaveCount(0);
  await alasan(page).fill(" ");
  await tombol(page, "Simpan perubahan").click();
  await expect(tampil(page, pesanAlasan)).toBeVisible();
});
