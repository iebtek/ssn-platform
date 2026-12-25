import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

const jadwal = { setiap: 1, periode: "hari", hari: [], urutan: "pertama", tanggal: 1, bulanan: "tanggal", mulai: hariProduksi };
const ringkasan = "Setiap 1 hari.";

async function dataUji() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:(54321|60101|60201|60301|60401|60501|60601|60701|60801)$/.test(url)) {
    throw Error("P144 memakai database lokal.");
  }
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p144-" + kode, "inventory", true);
  const headers = { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + sesi.access_token,
    "Content-Type": "application/json" };
  async function rpc<T>(fungsi: string, data?: object): Promise<T> {
    const respons = await fetch(url + "/rest/v1/rpc/" + fungsi, { method: "POST", headers, body: JSON.stringify(data ? { data } : {}) });
    expect(respons.ok, fungsi + " · " + respons.status).toBe(true);
    return respons.json();
  }
  const nama = "[C#1] Bakso " + kode;
  const id = await rpc<string>("ck_simpan_bahan", {
    nama, sku: "P144-" + kode, monitor: true, min_stok: 150, frekuensi_opname: jadwal,
    satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
  });
  return {
    id, nama,
    dijadwalkan: async () => (await rpc<{ baris: { item_id: string }[] }>("ck_opname_hari_ini")).baris.some((b) => b.item_id === id),
    tersimpan: async () => {
      const respons = await fetch(url + "/rest/v1/ck_bahan?select=monitor,min_stok,frekuensi_opname&id=eq." + id, { headers });
      expect(respons.ok).toBe(true);
      return (await respons.json() as { monitor: boolean; min_stok: number; frekuensi_opname: object }[])[0];
    },
  };
}

async function bukaUbah(page: Page, nama: string) {
  await page.goto("/central-kitchen/bahan-baku/");
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill(nama);
  await page.getByRole("button", { name: "Ubah " + nama, exact: true }).click();
  await page.getByRole("table", { name: "Satuan bahan", exact: true }).waitFor();
}

async function periksaKartu(page: Page, info: TestInfo, keadaan: "nyala" | "mati") {
  const judul = page.getByRole("heading", { name: "Persediaan", exact: true });
  await judul.evaluate((el) => el.scrollIntoView({ block: "center" }));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  if (keadaan === "nyala") {
    const kotak = async (sasaran: ReturnType<Page["getByRole"]>) => (await sasaran.boundingBox())!;
    const [sakelar, isian, tombol, kepala] = [
      await kotak(page.getByRole("switch", { name: "Monitor", exact: true })),
      await kotak(page.getByRole("textbox", { name: "Stok minimum (g)", exact: true })),
      await kotak(page.getByRole("button", { name: "Atur frekuensi", exact: true })),
      await kotak(judul),
    ];
    if (page.viewportSize()!.width === 1280) {
      const tengah = (k: typeof isian) => k.y + k.height / 2;
      expect(Math.abs(tengah(sakelar) - tengah(isian))).toBeLessThanOrEqual(6);
      expect(Math.abs(tengah(tombol) - tengah(isian))).toBeLessThanOrEqual(2);
      expect(kepala.x + kepala.width).toBeLessThan(sakelar.x);
      expect(sakelar.x + sakelar.width).toBeLessThan(isian.x);
      expect(isian.x + isian.width).toBeLessThan(tombol.x);
    } else {
      expect(kepala.y + kepala.height).toBeLessThanOrEqual(sakelar.y);
      expect(sakelar.y + sakelar.height).toBeLessThan(isian.y);
      expect(isian.y + isian.height).toBeLessThan(tombol.y);
    }
    expect(isian.width).toBeCloseTo(160, 0);
  }
  if (process.env.P144_GAMBAR && info.project.name.startsWith("chromium")) {
    const dir = "docs/modul/produksi-ck/qa-screenshot/p144";
    await mkdir(dir, { recursive: true });
    await page.screenshot({ path: `${dir}/${keadaan}-${page.viewportSize()!.width}.png`, animations: "disabled" });
  }
}

test("P144 · Monitor mati menyembunyikan Min dan jadwal, nilai lama kembali saat dinyalakan", async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  const uji = await dataUji();
  const sakelar = page.getByRole("switch", { name: "Monitor", exact: true });
  const minimum = page.getByRole("textbox", { name: "Stok minimum (g)", exact: true });
  const atur = page.getByRole("button", { name: "Atur frekuensi", exact: true });
  const simpan = async () => {
    await page.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Bahan baku tersimpan." })).toBeVisible();
  };
  expect(await uji.dijadwalkan()).toBe(true);

  await bukaUbah(page, uji.nama);
  await expect(sakelar).toBeChecked();
  await expect(minimum).toHaveValue("150");
  await expect(page.getByText(ringkasan, { exact: true })).toBeVisible();
  await periksaKartu(page, info, "nyala");
  await minimum.fill("");
  await sakelar.click();
  await expect(minimum).toHaveCount(0);
  await expect(atur).toBeHidden();
  await expect(page.getByText(ringkasan, { exact: true })).toBeHidden();
  await periksaKartu(page, info, "mati");
  await simpan();
  expect(await uji.tersimpan()).toMatchObject({ monitor: false, min_stok: 150, frekuensi_opname: jadwal });
  expect(await uji.dijadwalkan()).toBe(false);

  await page.goto("/central-kitchen/inventori-stok/?stok=" + uji.id);
  const stok = page.getByRole("region", { name: "Informasi stok" });
  await expect(stok.getByText("Min —", { exact: true })).toBeVisible();
  await expect(stok.getByText("Menipis", { exact: true })).toHaveCount(0);

  await bukaUbah(page, uji.nama);
  await expect(sakelar).not.toBeChecked();
  await expect(minimum).toHaveCount(0);
  await expect(atur).toBeHidden();
  await sakelar.click();
  await expect(minimum).toHaveValue("150");
  await expect(page.getByText(ringkasan, { exact: true })).toBeVisible();
  await simpan();
  expect(await uji.tersimpan()).toMatchObject({ monitor: true, min_stok: 150, frekuensi_opname: jadwal });
  expect(await uji.dijadwalkan()).toBe(true);
});
