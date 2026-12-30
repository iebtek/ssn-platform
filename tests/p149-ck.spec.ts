import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { sesiUji, storagePeran } from "./local-auth.mjs";

const penjualan = "/central-kitchen/penjualan-ke-outlet/";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function fixture() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:\d+$/.test(url)) throw new Error("P149 CK membutuhkan Supabase lokal.");
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p149-owner-" + kode, "owner", true);
  async function rpc<T>(nama: string, data: object) {
    const respons = await fetch(url + "/rest/v1/rpc/" + nama, {
      method: "POST",
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + sesi.access_token,
        "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
    });
    expect(respons.ok, nama + " · " + respons.status).toBe(true);
    return await respons.json() as T;
  }
  const barang = "[Contoh] Barang " + kode;
  const pembeli = "[Contoh] Pembeli " + kode;
  const id = await rpc<string>("ck_simpan_bahan", {
    nama: barang, sku: "P149-" + kode, bisa_dijual: true, satuan: [{ satuan: "pcs", konversi_ke_dasar: 1 }],
  });
  await rpc("ck_simpan_pembeli", { nama: pembeli, telepon: "uji" });
  const kemarin = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date(Date.now() - 86_400_000));
  await rpc("ck_simpan_opname", { tanggal: kemarin, baris: [{ item_id: id, rincian_satuan: { pcs: 5 } }] });
  await rpc("ck_ubah_harga_jual", { jenis_item: "bahan", item_id: id, harga: 12000 });
  const outlet = (await rpc<{ nama: string; aktif: boolean }[]>("ck_outlet_pembeli", {})).find((o) => o.aktif)!;
  return { barang, pembeli, outlet: outlet.nama };
}

async function buatNota(page: Page, barang: string, pembeli: string) {
  await page.goto(penjualan);
  // Daftar kosong memunculkan tombol kedua, jadi pakai tombol di kepala halaman.
  await page.getByRole("main").locator("header").getByRole("button", { name: "Buat dokumen", exact: true }).click();
  await page.getByRole("combobox", { name: /Pembeli/ }).click();
  await page.getByRole("option", { name: pembeli, exact: true }).click();
  await tombol(page, "Atur Barang").click();
  const dialog = page.getByRole("dialog", { name: "Atur Barang" });
  await dialog.getByRole("searchbox", { name: "Cari barang untuk dijual" }).fill(barang);
  await dialog.getByRole("checkbox", { name: barang, exact: true }).check();
  await tombol(page, "Terapkan (1)").click();
  await page.getByLabel("Jumlah " + barang, { exact: true }).fill("1");
}

async function simpanFinal(page: Page) {
  await tombol(page, "Simpan Final").click();
  await tombol(page, "Ya, Simpan").click();
  const pesan = page.getByRole("status").filter({ hasText: " tersimpan." });
  await expect(pesan).toBeVisible();
  const isi = await pesan.innerText();
  return { nomor: isi.split(" ")[0], isi };
}

async function bukti(page: Page, nama: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await page.screenshot({
    path: "docs/modul/hrd/qa-screenshot/p149/" + nama + "-" + page.viewportSize()!.width + ".png",
    fullPage: true, animations: "disabled", scale: "css",
  });
}

test("P149 · Nota Final ke pembeli beroutlet membuat tugas CK, sakelar mati tidak", async ({ browser, baseURL }, info) => {
  const f = await fixture();
  const context = await browser.newContext({
    baseURL, storageState: await storagePeran("owner"), viewport: info.project.use.viewport,
  });
  try {
    const page = await context.newPage();
    const sakelar = page.getByRole("switch", { name: "Diantar Logistik" });
    await buatNota(page, f.barang, f.pembeli);
    await expect(sakelar).toHaveCount(0);

    await page.goto("/central-kitchen/data-pembeli/");
    await page.getByRole("searchbox", { name: "Cari" }).fill(f.pembeli);
    await tombol(page, "Ubah " + f.pembeli).click();
    await page.getByRole("combobox", { name: /Outlet/ }).click();
    await page.getByRole("option", { name: f.outlet, exact: true }).click();
    await bukti(page, "ck-pembeli");
    await tombol(page, "Simpan").click();
    await expect(page.getByRole("status").filter({ hasText: "Pembeli tersimpan." })).toBeVisible();

    await buatNota(page, f.barang, f.pembeli);
    await expect(sakelar).toBeChecked();
    await expect(page.getByText("antar ke " + f.outlet + ".")).toBeVisible();
    await sakelar.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await bukti(page, "ck-nota");
    const diantar = await simpanFinal(page);
    expect(diantar.isi).toContain("Tugas antar masuk daftar Logistik.");
    await expect(sakelar).toBeDisabled();

    await buatNota(page, f.barang, f.pembeli);
    await sakelar.click();
    await expect(sakelar).not.toBeChecked();
    const sendiri = await simpanFinal(page);
    expect(sendiri.isi).not.toContain("Tugas antar");

    await page.goto("/head-office/pengantaran-barang/");
    const tabel = page.getByRole("table", { name: "Tugas pengantaran terbuka", exact: true });
    await page.getByRole("button", { name: "Filter Jenis", exact: true }).click();
    await page.getByRole("option", { name: /CK/ }).click();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Filter Ambil di", exact: true }).click();
    await page.getByRole("option", { name: /Central Kitchen/ }).click();
    await page.keyboard.press("Escape");
    await page.getByPlaceholder(/Cari dokumen/).fill(diantar.nomor);
    await expect(tabel.getByRole("row").filter({ hasText: diantar.nomor })).toBeVisible();
    await bukti(page, "ck-pengantaran");
    await page.getByPlaceholder(/Cari dokumen/).fill(sendiri.nomor);
    await expect(page.getByRole("row").filter({ hasText: sendiri.nomor })).toHaveCount(0);
  } finally {
    await context.close();
  }
});
