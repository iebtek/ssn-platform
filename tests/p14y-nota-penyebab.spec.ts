import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import type { RincianCekNota } from "../apps/web/app/central-kitchen/faktur-pembelian/data-nota";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("purchasing")) });

const url = "/central-kitchen/faktur-pembelian/?cek=00000000-0000-4000-8000-000000000014";
const kasus = [
  ["berhasil", null],
  ["yakin_rendah", "AI kurang yakin, cek manual"],
  ["kunci_kosong", "AI belum aktif: kunci AI belum dipasang."],
  ["foto_gagal", "Foto nota tidak bisa dibuka. Unggah ulang fotonya."],
  ["ai_ditolak", "AI gagal membaca nota (kode: ai_ditolak). Coba Baca ulang."],
  ["ai_terpotong", "AI gagal membaca nota (kode: ai_terpotong). Coba Baca ulang."],
  ["json_rusak", "AI gagal membaca nota (kode: json_rusak). Coba Baca ulang."],
  ["kosong", "AI tidak menemukan baris barang di foto."],
] as const;

test("P14y · Cek harga memperlihatkan penyebab dan mempertahankan angka kurang yakin", async ({ page, browserName }) => {
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  const berhasilBaca = { jumlahNota: 10, hargaNota: 22000 };
  const id = url.split("=")[1];
  const hasil: RincianCekNota = {
    id, nomor: "FP-20261205-900", tanggal: "2026-12-05", supplier: "Pemasok Uji",
    po: "PO-20261205-900", dibuat: "2026-12-05T10:00:00+07:00", selesai: "2026-12-05T10:01:00+07:00",
    peran: "inventory", status: "siap_bayar", alasan: null, contoh: false, foto: [],
    upaya: id, total: 220000,
    baris: [{ id, nama: "Telur uji", satuan: "pcs", jumlah: 10, harga: 22000, nota: berhasilBaca }],
  };
  const fotoUji = process.env.P14Y_FOTO_UJI;
  if (fotoUji) {
    hasil.foto = ["foto-uji.png"];
    await page.route("**/storage/v1/object/sign/ck-nota", (route) => route.fulfill({
      json: [{ path: hasil.foto[0], signedURL: "/p14y-foto-uji.png", error: null }],
    }));
    await page.route("**/storage/v1/p14y-foto-uji.png", (route) => route.fulfill({ path: fotoUji }));
  }
  await page.route("**/rest/v1/rpc/ck_rincian_cek_nota", (route) => route.fulfill({ json: hasil }));
  for (const [penyebab, pesan] of kasus) {
    const yakinRendah = penyebab === "yakin_rendah";
    const sukses = penyebab === "berhasil";
    hasil.penyebab = penyebab;
    hasil.status = sukses ? "siap_bayar" : "perlu_cek";
    hasil.alasan = sukses ? null : yakinRendah ? pesan : "Nota belum terbaca";
    hasil.baris[0].nota = sukses || yakinRendah ? berhasilBaca : null;
    await page.goto(url);
    await expect(page.getByText(sukses ? "Siap dibayar" : "Perlu cek harga", { exact: true })).toBeVisible();
    const ulang = page.getByRole("button", { name: "Baca ulang", exact: true });
    if (pesan) {
      await expect(page.getByText(pesan, { exact: true })).toBeVisible();
      await expect(ulang).toBeEnabled();
    } else await expect(ulang).toHaveCount(0);
    const perbandingan = page.getByRole("table", { name: "Perbandingan harga nota" })
      .or(page.getByRole("list", { name: "Perbandingan harga nota" }));
    if (yakinRendah) {
      await expect(perbandingan.getByText("Cek manual", { exact: true })).toBeVisible();
      await expect(perbandingan).toContainText("Rp22.000");
      await expect(perbandingan).toContainText("10 pcs");
      await expect(perbandingan.getByText("Tidak terbaca", { exact: true })).toHaveCount(0);
    }
    const folder = process.env.P14Y_GAMBAR;
    if (folder && browserName === "chromium" && (sukses || yakinRendah || penyebab === "ai_terpotong")) {
      if (fotoUji) {
        const gambar = page.getByRole("button", { name: "Perbesar foto nota 1" }).locator("img");
        await expect.poll(() => gambar.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
      }
      await mkdir(folder, { recursive: true });
      await page.screenshot({ path: folder + "/cek-harga-" + penyebab + "-" + page.viewportSize()!.width + ".png",
        animations: "disabled", scale: "css" });
    }
  }
});
