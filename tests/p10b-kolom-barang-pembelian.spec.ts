import { klikAksiBilah } from "./bilah-aksi";
import { acuanContohUntukTes } from "./p11c-contoh-fixture";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { sesiUji, storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const ck = "/central-kitchen/";
const dokumen = [
  { judul: "Purchase Order", jalur: "purchase-order", view: "ck_purchase_order", rpc: "po", galat: "42703" },
  { judul: "Faktur Pembelian", jalur: "faktur-pembelian", view: "ck_faktur", rpc: "faktur", galat: "PGRST204" },
];

async function siapkanPembelian(jenis: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:(54321|60101|60201|60301|60401|60501|60601|60701|60801)$/.test(url)) {
    throw new Error("P10b memakai Supabase lokal.");
  }
  const kode = randomUUID().slice(0, 6);
  const sesi = await sesiUji("qa-p10b-" + kode, "owner", true);
  async function rpc<T>(fungsi: string, data: object) {
    const respons = await fetch(url + "/rest/v1/rpc/ck_" + fungsi, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + sesi.access_token,
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ data }),
    });
    expect(respons.ok, "RPC " + fungsi + " HTTP " + respons.status).toBe(true);
    return await respons.json() as T;
  }
  const namaBarang = ["Tepung Gandum Utuh " + kode, "Minyak Kelapa Murni " + kode];
  const [supplier_id, ...bahan] = await Promise.all([
    rpc<string>("simpan_supplier", { nama: "Pemasok P10b " + kode, telepon: "uji" }),
    ...namaBarang.map((nama, i) => rpc<string>("simpan_bahan", {
      nama, sku: "P10B-" + kode + "-" + i, satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
    })),
  ]);
  const dasar = {
    tanggal: new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date()),
    supplier_id, draf: true,
    baris: bahan.map((bahan_id) => ({ bahan_id, satuan: "g", qty: 1, harga_satuan: 100 })),
  };
  const [cocok, beda] = await Promise.all([
    rpc<{ nomor: string }>("simpan_" + jenis, dasar),
    rpc<{ nomor: string }>("simpan_" + jenis, { ...dasar, baris: dasar.baris.slice(0, 1) }),
  ]);
  return { cocok, beda, namaBarang };
}

async function gambar(page: Page, nama: string) {
  if (!process.env.P10B_GAMBAR) return;
  await page.screenshot({
    path: "docs/modul/produksi-ck/qa-screenshot/p10b/" + nama + "-" + page.viewportSize()!.width + ".png",
    animations: "disabled", scale: "css",
  });
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
});

for (const menu of dokumen) {
  test(menu.judul + " · barang, jumlah, sorotan, dan pilihan kolom", async ({ page }) => {
    const { cocok, beda, namaBarang } = await siapkanPembelian(menu.rpc);
    await page.goto(ck + menu.jalur + "/");
    const tabel = page.getByRole("table", { name: menu.judul, exact: true });
    const kepala = tabel.getByRole("columnheader");
    const cari = page.getByPlaceholder("Cari nomor, supplier, atau barang…");
    const awalKolom = ["Nomor", "Tanggal", "Supplier"];
    const statusKolom = [...(menu.rpc === "faktur" ? ["Pembayaran"] : []), "Status"];
    await expect(kepala).toHaveText([...awalKolom, "Barang", "Total barang", "Total", ...statusKolom, "Aksi"]);
    await expect(kepala.filter({ hasText: /^Total barang$/ })).toHaveCSS("text-align", "right");

    const barisCocok = tabel.getByRole("row").filter({ hasText: cocok.nomor });
    const barisBeda = tabel.getByRole("row").filter({ hasText: beda.nomor });
    await cari.fill(namaBarang[0]);
    await expect(barisBeda.getByRole("cell", { name: "1", exact: true })).toBeVisible();
    await expect(barisCocok.getByRole("cell", { name: "2", exact: true })).toHaveCSS("text-align", "right");
    const barang = barisCocok.getByTitle(namaBarang.join(", "), { exact: true });
    await expect(barang).toBeVisible();
    await expect(barang).toHaveCSS("text-overflow", "ellipsis");

    await cari.fill("  " + namaBarang[1].toUpperCase() + "  ");
    await expect(barisBeda).toHaveCount(0);
    await expect(tabel.locator("tbody tr")).toHaveCount(1);
    await expect(barang).toHaveText(namaBarang[1] + ", " + namaBarang[0]);
    await expect(barang.locator("mark")).toHaveText(namaBarang[1]);
    await expect(barang.locator("mark")).toHaveClass(/\bbg-warning\b/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    if (process.env.P10B_GAMBAR) {
      await cari.fill(namaBarang[1]);
      if (page.viewportSize()!.width < 768) {
        await kepala.filter({ hasText: /^Barang$/ }).evaluate((judul) => {
          const wadah = judul.closest<HTMLElement>("[data-slot=table-container]")!;
          const nomor = judul.parentElement!.firstElementChild!;
          wadah.scrollLeft += judul.getBoundingClientRect().left - nomor.getBoundingClientRect().right;
        });
      }
      await gambar(page, menu.jalur);
    }

    await page.getByRole("button", { name: "Kolom", exact: true }).click();
    await page.getByRole("option", { name: "Barang", exact: true }).click();
    await page.getByRole("option", { name: "Total barang", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(kepala).toHaveText([...awalKolom, "Total", ...statusKolom, "Aksi"]);
    await expect(barisCocok).toBeVisible();
  });

  test(menu.judul + " · database pra-migrasi tetap bisa dibaca", async ({ page }) => {
    const { cocok } = await siapkanPembelian(menu.rpc);
    await page.route("**/rest/v1/" + menu.view + "?*", (route) => {
      const pilih = new URL(route.request().url()).searchParams.get("select") ?? "";
      if (!pilih.split(",").includes("barang")) return route.continue();
      return route.fulfill({ status: 400, json: { code: menu.galat, message: "Kolom barang belum tersedia" } });
    });
    await page.goto(ck + menu.jalur + "/");
    await page.getByRole("textbox", { name: "Cari dokumen" }).fill(cocok.nomor);
    const baris = page.getByRole("row").filter({ hasText: cocok.nomor });
    await expect(baris.getByRole("cell", { name: "—", exact: true })).toHaveCount(menu.rpc === "faktur" ? 3 : 2);
  });
}

test("Acuan Produksi · filter Jenis, Status, dan Draf dapat digabung", async ({ page }) => {
  await acuanContohUntukTes(page);
  await page.goto(ck + "acuan-produksi/");
  const tombol = (name: string) => page.getByRole("button", { name, exact: true });
  const tabel = page.getByRole("table", { name: "Acuan Produksi", exact: true });
  const baris = tabel.locator("tbody tr");
  const adonan = "[Contoh] Adonan Wonton";
  const minyak = "[Contoh] Minyak Bawang";
  await expect(baris).toHaveCount(4);

  async function pilih(nama: string, nilai: string) {
    await tombol("Filter " + nama).click();
    await page.getByRole("option", { name: nilai, exact: true }).click();
    await page.keyboard.press("Escape");
  }
  async function bersihkan(nama: string) {
    await page.getByRole("button", { name: new RegExp("^Filter " + nama + " ") }).click();
    await page.getByText("Hapus filter", { exact: true }).click();
    await page.keyboard.press("Escape");
  }

  await pilih("Jenis", "Sub Produk");
  await expect(baris).toHaveCount(1);
  await expect(baris).toContainText(adonan);
  await pilih("Draf", "Tanpa draf");
  await expect(baris).toContainText(adonan);
  await bersihkan("Draf");
  await bersihkan("Jenis");
  await pilih("Draf", "Ada draf");
  await expect(baris).toHaveCount(1);
  await expect(baris).toContainText(minyak);
  await bersihkan("Draf");
  await expect(baris).toHaveCount(4);

  await tombol("Lihat " + adonan).click();
  await klikAksiBilah(page, "Hapus");
  const konfirmasi = page.getByRole("alertdialog", { name: "Hapus produk?" });
  await konfirmasi.getByRole("button", { name: "Hapus produk", exact: true }).click();
  await page.getByRole("alertdialog", { name: "Produk tidak bisa dihapus" }).getByRole("button", { name: "Nonaktifkan" }).click();
  await page.getByRole("link", { name: "Kembali ke Acuan Produksi", exact: true }).click();
  await pilih("Status", "Nonaktif");
  await expect(baris).toHaveCount(1);
  await expect(baris).toContainText("Nonaktif");
  await expect(baris).toContainText(adonan);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  await gambar(page, "acuan-produksi");
});
