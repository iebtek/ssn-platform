import { klikAksiBilah } from "./bilah-aksi";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storagePeran } from "./local-auth.mjs";

type Peran = "owner" | "manager" | "inventory" | "hrd";
const produksi = "/central-kitchen/acuan-produksi/";
const packing = "/central-kitchen/acuan-packing/";

async function sebagai(peran: Peran, kode: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:(54321|60101|60201|60301|60401|60501|60601|60701|60801)$/.test(url))
    throw Error("P11c memakai Supabase lokal.");
  const sesi = await sesiUji("qa-p11c-" + kode + "-" + peran, peran, true);
  return (rpc: string, data: object) => fetch(url + "/rest/v1/rpc/" + rpc, {
    method: "POST",
    headers: {
      apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + sesi.access_token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ data }),
  });
}

async function dataUji() {
  const kode = randomUUID().slice(0, 8);
  const sebagaiOwner = await sebagai("owner", kode);
  async function rpc<T>(fungsi: string, data: object = {}) {
    const hasil = await sebagaiOwner(fungsi, data);
    const isi = hasil.status === 204 ? undefined : await hasil.json();
    expect(hasil.ok, fungsi + " · " + (isi?.message ?? hasil.status)).toBe(true);
    return isi as T;
  }
  const bahan = "Tepung P11c " + kode;
  const bahanId = await rpc<string>("ck_simpan_bahan", {
    nama: bahan, sku: "P11C-" + kode, satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
  });
  // Fixture modal tanpa kunci seluruh tabel dari impor data induk.
  if (!/^[0-9a-f-]{36}$/.test(bahanId)) throw Error("ID bahan uji tidak valid.");
  const stack = portJalur().id;
  if (!stack) throw Error("Pilih jalur Supabase lokal untuk P11c.");
  execFileSync("docker", ["exec", "-i", "supabase_db_" + stack, "psql", "-Xq", "-v", "ON_ERROR_STOP=1", "-U", "postgres"],
    { input: "update ck.stok_saldo set harga_modal=25 where jenis_item='bahan' and item_id='" + bahanId + "';" });
  const satuan = "pack " + kode;
  const satuanId = await rpc<string>("ck_atur_satuan_kemasan", { aksi: "tambah", nama: satuan });
  return { kode, bahan, bahanId, satuan, satuanId, rpc };
}

async function bukti(page: Page, nama: string) {
  if (!process.env.P11C_GAMBAR) return;
  const lokasi = "docs/modul/produksi-ck/qa-screenshot/p11c";
  await mkdir(lokasi, { recursive: true });
  await page.screenshot({ path: lokasi + "/" + nama + "-" + page.viewportSize()?.width + ".png", fullPage: true });
}

async function pilih(page: Page, dialog: string, nama: string) {
  await page.getByRole("button", { name: dialog, exact: true }).click();
  const popup = page.getByRole("dialog", { name: dialog });
  const cari = popup.getByRole("searchbox");
  if (await cari.count()) await cari.fill(nama);
  const pilihan = popup.getByRole("checkbox", { name: "Pilih " + nama });
  await expect(pilihan).toBeVisible();
  await pilihan.check();
  await popup.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
}

async function bukaBaris(page: Page, layar: "Acuan Produksi" | "Acuan Packing", nama: string, aksi: "Lihat" | "Ubah") {
  const tabel = page.getByRole("table", { name: layar, exact: true });
  await tabel.and(page.locator("table:not([aria-busy='true'])")).waitFor();

  const cari = page.getByRole("searchbox", { name: layar === "Acuan Packing" ? "Cari packing" : "Cari produk atau bahan", exact: true });
  // Pakai peristiwa tombol pada input terkontrol WebKit, seperti pencarian data induk.
  await cari.fill("");
  await cari.pressSequentially(nama);
  await expect(cari).toHaveValue(nama);
  const baris = tabel.getByRole("row").filter({ has: page.getByRole("cell", { name: nama, exact: true }) });
  await baris.waitFor();
  const tombol = baris.getByRole("button", { name: aksi + " " + nama, exact: true });
  await expect(tombol).toBeEnabled();
  await tombol.click();
}

async function tungguBahanResep(page: Page, bahan: string) {
  const tabel = page.getByRole("table", { name: "Bahan masak", exact: true });
  const baris = tabel.getByRole("row").filter({ has: page.getByText(bahan, { exact: true }) });
  await baris.waitFor();
  return baris;
}

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("P11c · Owner menyimpan packing, versi, varian, dan menjaga produk terpakai", async ({ page }) => {
  const { kode, bahan, bahanId, satuan, rpc } = await dataUji();
  const namaPacking = "Pack P11c " + kode, nama = "Saus P11c " + kode;
  await page.goto(packing);
  await page.getByRole("button", { name: "Tambah Acuan Packing" }).click();
  await page.getByLabel("Nama packing").fill(namaPacking);
  await page.getByRole("combobox", { name: "Satuan kemasan" }).click();
  await page.getByRole("option", { name: satuan, exact: true }).click();
  await pilih(page, "Atur Bahan", bahan);
  const [simpanPacking] = await Promise.all([
    page.waitForResponse("**/rpc/ck_simpan_acuan_packing"),
    page.getByRole("button", { name: "Simpan", exact: true }).click(),
  ]);
  expect(simpanPacking.ok()).toBe(true);
  const idPacking = await simpanPacking.json() as string;
  const [packingTersimpan] = await rpc<{ bahan: { bahan_id: string; jumlah: number }[] }[]>("ck_acuan_packing", { id: idPacking });
  expect(packingTersimpan.bahan).toMatchObject([{ bahan_id: bahanId, jumlah: 1 }]);
  await expect(page.getByText("Acuan Packing berhasil disimpan.")).toBeVisible();
  await page.reload();
  // Daftar bisa selesai sebelum katalog bahan yang dipakai komposisi.
  await expect(page.getByRole("button", { name: "Tambah Acuan Packing", exact: true })).toBeEnabled({ timeout: 20_000 });
  await bukaBaris(page, "Acuan Packing", namaPacking, "Lihat");
  await expect(page.getByRole("table", { name: "Komposisi" })).toContainText(bahan);
  await bukti(page, "packing");

  await page.goto(produksi);
  await page.getByRole("button", { name: "Acuan Baru", exact: true }).click();
  await page.getByLabel("Nama produk").fill(nama);
  await page.getByLabel("Satuan hasil").fill("g");
  await page.getByLabel("Hasil standar per batch").fill("200");
  await pilih(page, "Atur Bahan", bahan);
  await page.getByLabel("Takaran " + bahan, { exact: true }).fill("100");
  await pilih(page, "Atur Kemasan", namaPacking);
  await page.getByLabel("Isi " + namaPacking, { exact: true }).fill("50");
  await page.getByRole("button", { name: "Simpan Draf", exact: true }).click();
  await expect(page.getByText("Draf versi 1 tersimpan.")).toBeVisible();
  const data = await rpc<{ id: string; nama: string }[]>("ck_acuan_produksi");
  const id = data.find((p) => p.nama === nama)!.id;
  await page.reload();
  await bukaBaris(page, "Acuan Produksi", nama, "Ubah");
  const bahanDraf = await tungguBahanResep(page, bahan);
  await expect(bahanDraf.getByLabel("Takaran " + bahan, { exact: true })).toHaveValue("100");

  const aktifkan = async (nomor: number) => {
    await page.getByRole("button", { name: "Aktifkan", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Aktifkan resep" });
    await dialog.getByLabel("Alasan perubahan").fill("Uji versi " + nomor);
    await dialog.getByRole("button", { name: "Aktifkan versi" }).click();
    await expect(page.getByText("Versi " + nomor + " berhasil diaktifkan.")).toBeVisible();
  };
  await aktifkan(1);
  const [terbit] = await rpc<{ versi: { kemasan: { varian_id: string }[] }[] }[]>("ck_acuan_produksi", { produk_id: id });
  expect(terbit.versi[0].kemasan[0].varian_id).toMatch(/^[a-f0-9-]{36}$/);

  await page.getByRole("button", { name: "Ubah", exact: true }).click();
  await page.getByLabel("Takaran " + bahan, { exact: true }).fill("120");
  await aktifkan(2);
  await expect(page.getByRole("table", { name: "Riwayat versi" })).toContainText("Diganti");
  await bukti(page, "produksi");
  await rpc("ck_simpan_opname", {
    tanggal: new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date()),
    baris: [{ jenis_item: "produk", item_id: id, rincian_satuan: { g: 100 } }],
  });
  await klikAksiBilah(page, "Hapus");
  await page.getByRole("alertdialog").getByRole("button", { name: "Hapus produk" }).click();
  const tolakHapus = page.getByRole("alertdialog", { name: "Produk tidak bisa dihapus", exact: true });
  await expect(tolakHapus).toContainText("tidak bisa dihapus");
  await tolakHapus.getByRole("button", { name: "Nonaktifkan", exact: true }).click();
  await expect(page.getByText("Produk berhasil dinonaktifkan.")).toBeVisible();

  await page.goto(packing);
  await bukaBaris(page, "Acuan Packing", namaPacking, "Lihat");
  await klikAksiBilah(page, "Hapus");
  await page.getByRole("alertdialog", { name: "Hapus Acuan Packing?" }).getByRole("button", { name: "Ya, hapus", exact: true }).click();
  const tolakPacking = page.getByRole("alertdialog", { name: "Acuan Packing tidak bisa dihapus" });
  await expect(tolakPacking).toContainText("Dipakai di 2 resep.");
  await expect(tolakPacking.getByRole("button", { name: "Ya, hapus", exact: true })).toHaveCount(0);
});

test("P11c · impor Excel sintetis membuat Draf sekali", async ({ page }) => {
  const { kode, bahan, rpc } = await dataUji();
  const nama = "CK-Uji Roti " + kode;
  const { versi_id } = await rpc<{ versi_id: string }>("ck_acuan_baru", { nama, jenis: "Produk", satuan_hasil: "pcs" });
  await rpc("ck_buang_draf_resep", { versi_id });
  const { judul, baris } = JSON.parse(await readFile("packages/domain/fixtures/impor/resep-contoh.json", "utf8"));
  const { utils, write } = await import("../apps/web/node_modules/xlsx/xlsx.mjs");
  const buku = utils.book_new();
  const sel = (kolom: Record<string, string>) => Array.from({ length: 30 }, (_, i) => kolom[utils.encode_col(i)] ?? null);
  utils.book_append_sheet(buku, utils.aoa_to_sheet([["Uji"], sel(judul), sel({ ...baris[0], C: nama, D: bahan })]), "HPP Database");
  const buffer = write(buku, { bookType: "xlsx", type: "buffer" });
  await page.goto(produksi);
  for (const ringkasan of ["Dibuat 1 · Dilewati 0 · Perlu ditinjau 1", "Dibuat 0 · Dilewati 1 · Perlu ditinjau 0"]) {
    await page.getByRole("button", { name: "Import resep", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Import resep" });
    await dialog.locator("input[type=file]").setInputFiles({ name: "resep-uji.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer });
    const periksa = dialog.getByRole("button", { name: "Periksa" });
    const pemeriksaan = periksa.click();
    await pemeriksaan;
    await expect(dialog.getByText(ringkasan, { exact: true })).toBeVisible();
    if (ringkasan.startsWith("Dibuat 1")) await bukti(page, "impor");
    await dialog.getByRole("button", { name: "Import", exact: true }).click();
    await expect(dialog.getByText("Hasil penyimpanan draf resep.")).toBeVisible();
    await expect(dialog.getByText(ringkasan, { exact: true })).toBeVisible();
    await dialog.getByRole("button", { name: "Selesai" }).click();
  }
  await page.getByRole("searchbox", { name: "Cari produk atau bahan" }).fill(nama);
  await expect(page.getByRole("row").filter({ hasText: nama })).toContainText("Draf");
});

for (const [peran, label] of [["manager", "Manager"], ["inventory", "Inventory"]] as const) {
  test.describe("P11c · akses " + label, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran)) });
    test("hak ubah Acuan Produksi dan Acuan Packing", async ({ page }) => {
      const { kode, bahan, bahanId, satuanId, rpc } = await dataUji();
      const nama = "Draf P11c " + kode;
      const { produk_id, versi_id } = await rpc<{ produk_id: string; versi_id: string }>("ck_acuan_baru",
        { nama, jenis: "Sub Produk", satuan_hasil: "g" });
      await rpc("ck_simpan_draf_resep", { produk_id, versi_id, hasil_standar: 200, biaya_tambahan_pct: 0,
        baris: [{ jenis_item: "bahan", item_id: bahanId, takaran: 100 }] });
      const namaPacking = "Uji peran " + kode;
      await rpc("ck_simpan_acuan_packing", { nama: namaPacking, satuan_kemasan_id: satuanId,
        bahan: [{ bahan_id: bahanId, jumlah: 1 }] });

      await page.goto(produksi);
      await bukaBaris(page, "Acuan Produksi", nama, "Ubah");
      await expect(page.getByRole("button", { name: "Simpan Draf" })).toBeVisible();
      await tungguBahanResep(page, bahan);
      await expect(page.getByText("Rp1.250", { exact: true }).first()).toBeVisible();
      await expect(page.getByRole("button", { name: "Aktifkan", exact: true })).toHaveCount(peran === "manager" ? 1 : 0);

      await page.goto(packing);
      await bukaBaris(page, "Acuan Packing", namaPacking, "Ubah");
      await expect(page.getByRole("button", { name: "Simpan", exact: true })).toBeVisible();
      await expect(page.locator('[data-tombol-bilah] button[data-aksi="hapus"]')).toHaveCount(peran === "manager" ? 1 : 0);
    });
  });
}

test("P11c · akun luar CK ditolak oleh RPC Acuan", async () => {
  const hrd = await sebagai("hrd", randomUUID().slice(0, 8));
  for (const nama of ["ck_acuan_produksi", "ck_acuan_packing"]) {
    const hasil = await hrd(nama, {});
    expect(hasil.status).toBe(403);
    expect(await hasil.json()).toMatchObject({ message: "AKSES_DITOLAK" });
  }
});
