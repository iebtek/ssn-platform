import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { klikAksiBilah } from "./bilah-aksi";
import { cariDataInduk } from "./data-induk-fixture";
import { sesiUji, storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

async function fixture() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:(54321|60101|60201|60301|60401|60501|60601|60701|60801)$/.test(url))
    throw new Error("BUG-80 memakai Supabase lokal.");
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-bug80-" + kode, "owner", true);
  async function rpc<T>(nama: string, data: object) {
    const respons = await fetch(url + "/rest/v1/rpc/ck_" + nama, {
      method: "POST",
      headers: { Authorization: "Bearer " + sesi.access_token, apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
    });
    expect(respons.ok, "RPC " + nama + " HTTP " + respons.status).toBe(true);
    return await respons.json() as T;
  }
  const nama = "[Contoh] Bahan BUG80 " + kode;
  const item_id = await rpc<string>("simpan_bahan", {
    nama, sku: "B80-" + kode, satuan: [{ satuan: "gram", konversi_ke_dasar: 1, harga_beli: 100 }],
  });
  const opname = () => rpc<string>("simpan_opname", {
    tanggal: new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date()),
    baris: [{ item_id, jenis_item: "bahan", rincian_satuan: { gram: 1 } }],
  });
  return { rpc, kode, nama, item_id, opname };
}

test("BUG-80 · popup Hapus menampilkan identitas dan alasan stok", async ({ page }) => {
  const { nama, item_id, opname } = await fixture();
  await opname();
  await page.goto("/central-kitchen/bahan-baku/");
  const baris = await cariDataInduk(page, "Bahan Baku", nama);
  await baris.getByRole("button", { name: "Hapus " + nama, exact: true }).click();
  const dialog = page.getByRole("alertdialog", { name: "Hapus bahan baku?" });
  await expect(dialog.locator("dt").filter({ hasText: "Nama" })).toBeVisible();
  await expect(dialog.locator("dd").first()).toHaveText(nama);
  await dialog.getByRole("button", { name: "Ya, hapus" }).click();
  const ditolak = page.getByRole("alertdialog", { name: "bahan baku tidak bisa dihapus" });
  await expect(ditolak.getByText("Masih dipakai", { exact: true })).toBeVisible();
  await expect(ditolak.getByRole("link", { name: "Lihat Detail Stok" }))
    .toHaveAttribute("href", "/central-kitchen/inventori-stok/?stok=" + item_id);
  await expect(ditolak.getByRole("button", { name: "Ya, hapus" })).toHaveCount(0);
  await expect(ditolak.locator('[data-slot="alert-dialog-cancel"]')).toHaveText("Tutup");
  await expect(ditolak.getByRole("button")).toHaveCount(2);
});

test("BUG-80 · Hapus dari detail Bahan Baku kembali ke daftar", async ({ page }) => {
  const { rpc, kode } = await fixture();
  const nama = "[Contoh] Bahan Detail " + kode;
  await rpc("simpan_bahan", {
    nama, sku: "B80D-" + kode,
    satuan: [{ satuan: "gram", konversi_ke_dasar: 1, harga_beli: 100 }],
  });
  await page.goto("/central-kitchen/bahan-baku/");
  const baris = await cariDataInduk(page, "Bahan Baku", nama);
  await baris.getByRole("button", { name: "Ubah " + nama, exact: true }).click();
  await klikAksiBilah(page, "Hapus");
  const dialog = page.getByRole("alertdialog", { name: "Hapus bahan baku?" });
  await dialog.getByRole("button", { name: "Ya, hapus" }).click();
  await expect(page.getByRole("status").filter({ hasText: nama + " dihapus." })).toBeVisible();
  await expect(page.getByRole("row", { name: nama, exact: false })).toHaveCount(0);
});
