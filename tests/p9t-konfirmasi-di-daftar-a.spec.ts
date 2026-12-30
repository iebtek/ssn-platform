import { buktiP45 } from "./p45-bukti";
import { klikAksiBilah } from "./bilah-aksi";
import { penjualanContohUntukTes } from "./p11e-contoh-fixture";
import { acuanContohUntukTes } from "./p11c-contoh-fixture";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { cariDataInduk } from "./data-induk-fixture";
import { sesiUji, storagePeran } from "./local-auth.mjs";
import { unggahFotoUji } from "./p5-foto-fixture.mjs";
import { pembeliContohUntukTes } from "./p9i-pembeli-fixture";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const ck = "/central-kitchen/";
const kasusStok = [
  { slug: "stok-opname", jenis: "opname" },
  { slug: "stok-terbuang", jenis: "terbuang" },
] as const;
const kasusInduk = [
  { slug: "bahan-baku", jenis: "bahan", judul: "Bahan Baku" },
  { slug: "supplier", jenis: "supplier", judul: "Supplier" },
  { slug: "data-pembeli", jenis: "pembeli", judul: "Pembeli" },
] as const;

async function contoh() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:(54321|60101|60201|60301|60401|60501|60601|60701|60801)$/.test(url))
    throw Error("P9t memakai Supabase lokal.");
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p9t-a-" + kode, "owner", true);
  const headers = { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + sesi.access_token };
  async function panggil(path: string, data?: unknown) {
    const respons = await fetch(url + "/rest/v1/" + path, data === undefined
      ? { headers }
      : { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ data }) });
    expect(respons.ok, path + " status " + respons.status).toBe(true);
    return respons.json();
  }
  return {
    kode,
    rpc: (nama: string, data: unknown) => panggil("rpc/ck_" + nama, data),
    baca: (path: string) => panggil(path),
    foto: (path: string) => unggahFotoUji(url, sesi, path),
  };
}

async function konfirmasi(page: Page, sasaran: string, tindakan: string) {
  const menu = page.getByRole("button", { name: "Aksi " + sasaran, exact: true, includeHidden: true });
  // Daftar stok memakai tombol Void langsung jika semua baris punya maksimal dua aksi.
  const pemicu = tindakan === "Void"
    ? menu.or(page.getByRole("button", { name: "Void " + sasaran, exact: true, includeHidden: true }))
    : menu;
  await pemicu.scrollIntoViewIfNeeded();
  const lewatMenu = (await pemicu.getAttribute("aria-haspopup")) === "menu";
  if (lewatMenu) await pemicu.click();
  const posisi = () => pemicu.evaluate((el) => ({
    kiri: el.closest("[data-slot=table-container]")?.scrollLeft,
    atas: el.closest(".overflow-y-auto")?.scrollTop,
  }));
  const sebelum = await posisi();
  if (lewatMenu) await page.getByRole("menuitem", { name: tindakan, exact: true }).click();
  else await pemicu.click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  expect(await posisi()).toEqual(sebelum);
  return dialog;
}

const alamat = (slug: string) => new RegExp(ck + slug + "/$");
const baris = (page: Page, nama: string) => page.getByRole("row").filter({ hasText: nama });
const pesan = (page: Page, teks: string) => page.getByRole("status").filter({ hasText: teks });

for (const { slug, jenis } of kasusStok) {
  test("P9t A · Hapus, Final, dan Void tetap di daftar " + slug, async ({ page }, info) => {
    const { kode, rpc, baca, foto } = await contoh();
    const item = await rpc("simpan_bahan", {
      nama: "[Contoh] P9t " + kode, sku: "P9T-" + kode,
      satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
    });
    const tanggal = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
    const barisOpname = { item_id: item, jenis_item: "bahan", rincian_satuan: { g: 10 } };
    if (jenis === "terbuang") await rpc("simpan_opname", { tanggal, baris: [barisOpname] });
    const hapus = await rpc("simpan_" + jenis, { tanggal, draf: true, baris: [] });
    const dokumen = await rpc("simpan_" + jenis, { tanggal, draf: true, baris: [
      jenis === "opname" ? barisOpname : { item_id: item, jenis_item: "bahan", satuan: "g", qty: 1, alasan: "Rusak" },
    ] });
    if (jenis === "terbuang") {
      const [simpan] = await baca("ck_stok_terbuang_baris?terbuang_id=eq." + dokumen.id);
      await foto(dokumen.id + "/" + simpan.id + ".jpg");
      await rpc("simpan_terbuang", { id: dokumen.id, tanggal, draf: true, baris: [
        { item_id: item, jenis_item: "bahan", satuan: "g", qty: 1, alasan: "Rusak" },
      ] });
    }

    await page.goto(ck + slug + "/");
    const cari = page.getByLabel("Cari nomor atau barang", { exact: true });
    await cari.fill(hapus.nomor);
    const diDaftar = () => expect(page).toHaveURL(alamat(slug));
    let dialog = await konfirmasi(page, hapus.nomor, "Hapus");
    await expect(dialog).toContainText(hapus.nomor);
    await diDaftar();
    await dialog.getByRole("button", { name: "Batal" }).click();
    await diDaftar();
    await expect(baris(page, hapus.nomor)).toContainText("Draf");
    dialog = await konfirmasi(page, hapus.nomor, "Hapus");
    await dialog.getByRole("button", { name: "Ya, hapus" }).click();
    await expect(baris(page, hapus.nomor)).toHaveCount(0);
    await expect(pesan(page, hapus.nomor + " dihapus.")).toBeVisible();
    await diDaftar();

    await cari.fill(dokumen.nomor);
    const endpoint = (url: URL) => url.pathname === "/rest/v1/ck_stok_" + jenis + "_baris"
      && url.searchParams.get(jenis + "_id") === "eq." + dokumen.id;
    const kirim = jenis === "opname" ? "Simpan Final" : "Ajukan";
    const setuju = jenis === "opname" ? "Ya, simpan" : "Ajukan";
    let lanjutkan!: () => void;
    const tahan = new Promise<void>((resolve) => { lanjutkan = resolve; });
    let dibaca!: () => void;
    const mulaiBaca = new Promise<void>((resolve) => { dibaca = resolve; });
    await page.route(endpoint, async (route) => {
      dibaca();
      await tahan;
      await route.continue();
    }, { times: 1 });
    try {
      dialog = await konfirmasi(page, dokumen.nomor, kirim);
      await diDaftar();
      await expect(dialog.getByText("Memuat isi draf…")).toBeVisible();
      await expect(dialog.getByRole("button", { name: setuju, exact: true })).toBeDisabled();
      await mulaiBaca;
      await dialog.getByRole("button", { name: "Batal" }).click();
      await diDaftar();
      await expect(baris(page, dokumen.nomor)).toContainText("Draf");
    } finally {
      lanjutkan();
    }
    dialog = await konfirmasi(page, dokumen.nomor, kirim);
    await dialog.getByRole("button", { name: setuju, exact: true }).click();
    const statusFinal = jenis === "opname" ? "Tersimpan" : "Disetujui";
    await expect(baris(page, dokumen.nomor)).toContainText(jenis === "opname" ? statusFinal : "Menunggu persetujuan");
    await expect(pesan(page, dokumen.nomor + (jenis === "opname" ? " tersimpan." : " diajukan."))).toBeVisible();
    await diDaftar();
    if (jenis === "terbuang") {
      const [pengajuan] = await baca("ck_stok_terbuang?select=diubah_pada&id=eq." + dokumen.id);
      await rpc("putuskan_terbuang", { id: dokumen.id, keputusan: "setujui", diubah_pada: pengajuan.diubah_pada });
      await page.reload();
      await cari.fill(dokumen.nomor);
      await expect(baris(page, dokumen.nomor)).toContainText(statusFinal);
    }

    dialog = await konfirmasi(page, dokumen.nomor, "Void");
    await diDaftar();
    await dialog.getByLabel("Alasan Void").fill("Uji batal");
    await dialog.getByRole("button", { name: "Batal" }).click();
    await diDaftar();
    await expect(baris(page, dokumen.nomor)).toContainText(statusFinal);
    dialog = await konfirmasi(page, dokumen.nomor, "Void");
    await expect(dialog.getByLabel("Alasan Void")).toHaveValue("");
    await dialog.getByLabel("Alasan Void").fill("Uji konfirmasi daftar");
    const folder = process.env.P9T_A_BUKTI;
    if (folder) {
      await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
      await page.screenshot({ path: folder + "/" + slug + "-" + info.project.name + ".png", animations: "disabled" });
    }
    await dialog.getByRole("button", { name: "Void dokumen" }).click();
    await expect(baris(page, dokumen.nomor)).toContainText("Void");
    await expect(pesan(page, dokumen.nomor + " dibatalkan.")).toBeVisible();
    await diDaftar();
  });
}

for (const { slug, jenis, judul } of kasusInduk) {
  test("P9t A · Hapus tetap di daftar " + slug, async ({ page }) => {
    const { kode, rpc } = await contoh();
    const nama = "[Contoh] P9t " + kode;
    await rpc("simpan_" + jenis, jenis === "bahan" ? {
      nama, sku: "P9T-" + kode, satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
    } : { nama, telepon: "uji" });
    await page.goto(ck + slug + "/");
    const hasil = await cariDataInduk(page, judul, nama);
    const hapus = hasil.getByRole("button", { name: "Hapus " + nama, exact: true });
    const dialog = page.getByRole("alertdialog");
    await hapus.click();
    await expect(dialog).toContainText(nama);
    await expect(page).toHaveURL(alamat(slug));
    await dialog.getByRole("button", { name: "Batal" }).click();
    await expect(hapus).toBeVisible();
    await expect(page).toHaveURL(alamat(slug));
    await hapus.click();
    await dialog.getByRole("button", { name: "Ya, hapus" }).click();
    await expect(baris(page, nama)).toHaveCount(0);
    await expect(page.getByText(nama + " dihapus.", { exact: true })).toBeVisible();
    await expect(page).toHaveURL(alamat(slug));
  });
}

test("P9t A · Final, Void, Cetak dan Hapus tetap di daftar Penjualan", async ({ page }, info) => {
  await penjualanContohUntukTes(page);
  const slug = "penjualan-ke-outlet";
  const draf = "PJ-20261129-003";
  const final = "PJ-20261129-002";
  await pembeliContohUntukTes(page);
  await page.addInitScript(() => {
    window.print = () => { document.body.dataset.notaDicetak = document.querySelector(".nota-outlet")?.textContent ?? ""; };
  });
  await page.goto(ck + slug + "/");
  const diDaftar = () => expect(page).toHaveURL(alamat(slug));
  let dialog = await konfirmasi(page, final, "Cetak");
  await diDaftar();
  await dialog.getByRole("button", { name: "Batal" }).click();
  await expect(page.locator("body")).not.toHaveAttribute("data-nota-dicetak");
  await diDaftar();
  dialog = await konfirmasi(page, final, "Cetak");
  await dialog.getByRole("button", { name: "Ya, Lanjutkan" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-nota-dicetak", new RegExp(final));
  await diDaftar();

  dialog = await konfirmasi(page, draf, "Hapus");
  await diDaftar();
  await dialog.getByRole("button", { name: "Batal" }).click();
  await diDaftar();
  await expect(baris(page, draf)).toContainText("Draf");
  dialog = await konfirmasi(page, draf, "Simpan Final");
  await diDaftar();
  await dialog.getByRole("button", { name: "Batal" }).click();
  await diDaftar();
  await expect(baris(page, draf)).toContainText("Draf");
  dialog = await konfirmasi(page, draf, "Simpan Final");
  await dialog.getByRole("button", { name: /^(Tetap Final|Ya, Simpan)$/ }).click();
  await expect(baris(page, draf)).toContainText("Final");
  await expect(pesan(page, draf + " tersimpan.")).toBeVisible();
  await diDaftar();

  dialog = await konfirmasi(page, final, "Void");
  await diDaftar();
  await dialog.getByLabel("Alasan Void").fill("Uji batal");
  await dialog.getByRole("button", { name: "Batal" }).click();
  await diDaftar();
  await expect(baris(page, final)).toContainText("Final");
  dialog = await konfirmasi(page, final, "Void");
  await expect(dialog.getByLabel("Alasan Void")).toHaveValue("");
  await dialog.getByLabel("Alasan Void").fill("Uji konfirmasi daftar");
  const folder = process.env.P9T_A_BUKTI;
  if (folder) {
    await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
    await page.screenshot({ path: folder + "/" + slug + "-" + info.project.name + ".png", animations: "disabled" });
  }
  await dialog.getByRole("button", { name: "Void dokumen" }).click();
  await expect(baris(page, final)).toContainText("Void");
  await expect(pesan(page, final + " dibatalkan.")).toBeVisible();
  await diDaftar();

  const aksiVoid = baris(page, final).getByRole("button", { name: "Aksi " + final, exact: true });
  await aksiVoid.click();
  await expect(page.getByRole("menuitem")).toHaveText(["Lihat detail"]);
  const lihat = page.getByRole("menuitem", { name: "Lihat detail", exact: true });
  await expect(lihat.locator("svg.lucide-eye")).toBeVisible();
  await buktiP45(page, "penjualan-ke-outlet");
  if (process.env.P10A_GAMBAR) {
    await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p10a/penjualan-" + page.viewportSize()!.width + ".png",
      animations: "disabled", scale: "css" });
  }
  await lihat.click();
  const kepala = page.locator("[data-kepala-detail]");
  await expect(kepala).toContainText(final);
  await expect(kepala.getByText("Void", { exact: true })).toBeVisible();

  await page.unrouteAll();
  await penjualanContohUntukTes(page);
  await page.reload();
  dialog = await konfirmasi(page, draf, "Hapus");
  await dialog.getByRole("button", { name: "Ya, hapus" }).click();
  await expect(baris(page, draf)).toHaveCount(0);
  await expect(pesan(page, draf + " dihapus.")).toBeVisible();
  await diDaftar();
});

test("P9t A · Hapus produk tanpa versi tetap di daftar Acuan Produksi", async ({ page }) => {
  await acuanContohUntukTes(page);
  const slug = "acuan-produksi";
  const nama = "[Contoh] Acuan P9t";
  const tombol = (name: string) => page.getByRole("button", { name, exact: true });
  const dialog = page.getByRole("dialog");
  await page.goto(ck + slug + "/");
  await tombol("Acuan Baru").click();
  await page.getByLabel("Nama produk").fill(nama);
  await page.getByRole("combobox", { name: "Jenis", exact: true }).click();
  await page.getByRole("option", { name: "Sub Produk", exact: true }).click();
  await page.getByLabel("Satuan hasil", { exact: true }).fill("g");
  await page.getByLabel("Hasil standar per batch").fill("100");
  await tombol("Atur Bahan").click();
  await dialog.getByRole("searchbox", { name: "Cari barang" }).fill("Kencur");
  await dialog.getByRole("checkbox", { name: "Pilih [Contoh] Kencur", exact: true }).check();
  await tombol("Terapkan (1)").click();
  await page.getByLabel("Takaran [Contoh] Kencur", { exact: true }).fill("50");
  await tombol("Simpan Draf").click();
  await expect(page.getByText("Draf versi 1 tersimpan.")).toBeVisible();
  await klikAksiBilah(page, "Hapus");
  const hapusDraf = page.getByRole("alertdialog", { name: "Hapus draf resep?", exact: true });
  await expect(hapusDraf.locator("dd").first()).toHaveText(nama);
  await hapusDraf.getByRole("button", { name: "Hapus draf", exact: true }).click();

  const hapus = tombol("Hapus " + nama);
  const konfirmasiHapus = page.getByRole("alertdialog", { name: "Hapus produk?", exact: true });
  await hapus.click();
  await expect(konfirmasiHapus).toContainText(nama);
  await expect(page).toHaveURL(alamat(slug));
  await konfirmasiHapus.getByRole("button", { name: "Batal" }).click();
  await expect(hapus).toBeVisible();
  await expect(page).toHaveURL(alamat(slug));
  await hapus.click();
  await tombol("Hapus produk").click();
  await expect(baris(page, nama)).toHaveCount(0);
  await expect(page.getByText("Produk berhasil dihapus.")).toBeVisible();
  await expect(page).toHaveURL(alamat(slug));
});
