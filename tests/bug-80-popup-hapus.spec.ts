import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { klikAksiBilah, tombolBilah, lainnyaBilah } from "./bilah-aksi";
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
  await expect(dialog.locator("dl div").filter({ has: page.locator("dt").filter({ hasText: /^Nama$/ }) }).locator("dd")).toHaveText(nama);
  await expect(dialog.locator("dl div").filter({ has: page.locator("dt").filter({ hasText: /^SKU$/ }) }).locator("dd")).toHaveText("B80-" + nama.slice(-8));
  await dialog.getByRole("button", { name: "Ya, hapus" }).click();
  const ditolak = page.getByRole("alertdialog", { name: "Bahan baku tidak bisa dihapus" });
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

test.describe("simulasi BUG-80", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  const tanggalUji = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
  const contoh = { id: "id-bahan-uji", nama: "Sirup Contoh", sku: "SKU-UJI", status: "aktif", monitor: false, min_stok: 0 };
  const pemasok = { id: "id-pemasok-uji", nama: "Supplier Contoh", kota: "Kota Uji", status: "aktif" };
  const pembeli = { ...pemasok, id: "id-pembeli-uji", nama: "Pembeli Contoh" };
  const packing = { id: "id-packing-uji", nama: "Packing Contoh", kode: "PK-UJI", status: "aktif", satuan_kemasan_id: "satuan-packing-uji" };
  const saldo = { jenis: "Saldo", nomor: "-1003", id: contoh.id };
  const pesanDipakai = (daftar: object[]) => ({
    code: "P0001", message: "MASIH_DIPAKAI", details: JSON.stringify(daftar),
  });

  async function server(page: Page, peran = "owner") {
    let bahan = [contoh];
    let supplier = [pemasok];
    const respons: ({ status: number; json: object } | "jaringan")[] = [];
    await page.addInitScript(() => {
      localStorage.setItem("sb-127-auth-token", JSON.stringify({
        access_token: "sesi-sintetis", refresh_token: "perbarui-sintetis",
        expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: "uji", user_metadata: { full_name: "Akun Uji" } },
      }));
    });
    await page.route("**/rest/v1/**", async (route) => {
      const nama = new URL(route.request().url()).pathname.split("/").at(-1);
      switch (nama) {
        case "peran_saya": return route.fulfill({ json: peran });
        case "hrd_pemberitahuan": return route.fulfill({ json: { pesan: [], belum: 0 } });
        case "hrd_team_outlet": return route.fulfill({ json: false });
        case "ck_bahan": return route.fulfill({ json: bahan });
        case "ck_stok_opname":
        case "ck_stok_terbuang":
        case "ck_penjualan":
        case "ck_purchase_order":
        case "ck_faktur": return route.fulfill({ json: [{
          id: "dok-uji", nomor: "DRAF-UJI", status: "Draf", supplier_id: pemasok.id,
          tanggal: tanggalUji, dibuat_pada: tanggalUji + "T00:00:00Z", barang: [],
          pembeli_id: pembeli.id, pembeli_nama: pembeli.nama, total: 0, total_barang: 0,
        }] });
        case "ck_opname_hari_ini": return route.fulfill({ json: { tanggal: tanggalUji, baris: [] } });
        case "hrd_baca_pengaturan_jadwal": return route.fulfill({ json: {
          hari_ini: tanggalUji, boleh_ubah: true, outlet: [], bulan_omzet: [], denda: { revisi: 1, aktif: {} }, kebutuhan: { revisi: 1, aktif: {} },
        } });
        case "hrd_baca_bulan_jadwal": return route.fulfill({ json: { bulan: tanggalUji.slice(0, 7) + "-01",
          omzet: [], abaikan: [], tanggal_merah: [{ tanggal: tanggalUji, keterangan: "Libur Contoh", sumber: "hrd" }],
        } });
        case "hrd_daftar_karyawan": return route.fulfill({ json: { karyawan: [], pengajuan: [], sudah_impor: true,
          pengelola: [{ id: "akun-uji", alamat: "Akun Contoh", aktif: true, peran: "manager" }],
        } });
        case "hrd_terakhir_masuk": return route.fulfill({ json: [
          { undangan_id: "akun-uji", karyawan_id: null, alamat_samar: "Aku•••", terakhir_masuk: null, peran: "manager" },
        ] });
        case "ck_kategori_daftar": return route.fulfill({ json: [{ id: "kat-uji", nama: "Kategori Contoh", dipakai: 0 }] });
        case "ck_acuan_produksi": return route.fulfill({ json: [{
          id: "produk-uji", kode: "UJI-PROD", nama: "Produk Contoh", jenis_produk: "Produk", status: "aktif", satuan_hasil: "g", versi: [],
        }] });
        case "ck_pembeli": return route.fulfill({ json: [pembeli] });
        case "ck_hapus_pembeli": return route.fulfill({ status: 400, json: { message: "Pembeli sudah dipakai di Penjualan. Nonaktifkan pembeli." } });
        case "ck_acuan_packing": return route.fulfill({ json: [packing] });
        case "ck_daftar_satuan_kemasan": return route.fulfill({ json: [{ id: packing.satuan_kemasan_id, nama: "Kotak" }] });
        case "hrd_atur_rute": return route.fulfill({ json: { rutin: [{ hari: 1, outlet: [], tiba: [] }], pengecualian: [], lokasi: [] } });
        case "ck_supplier": return route.fulfill({ json: supplier });
        case "ck_bahan_satuan": return route.fulfill({ json: [
          { id: "satuan-uji", bahan_id: contoh.id, satuan: "ml", konversi_ke_dasar: 1, urutan: 1, status: "aktif" },
        ] });
        case "ck_stok_saldo": return route.fulfill({ json: null });
        case "ck_rincian_metode_supplier": return route.fulfill({ json: { revisi: 0, metode: [], riwayat: [] } });
        case "ck_hapus_bahan":
        case "ck_hapus_supplier": {
          const ditolak = respons.shift();
          if (ditolak === "jaringan") return route.abort("failed");
          if (ditolak) return route.fulfill(ditolak);
          if (nama === "ck_hapus_bahan") bahan = [];
          else supplier = [];
          return route.fulfill({ json: null });
        }
        default: return route.fulfill({ json: [] });
      }
    });
    return respons;
  }

  const popup = (page: Page) => page.getByRole("alertdialog");
  const konfirmasi = (page: Page) => popup(page).getByRole("button", { name: "Ya, hapus", exact: true });
  const kaki = (page: Page) => popup(page).locator('[data-slot="alert-dialog-cancel"]');
  const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

  test("Supplier dari detail ditolak atau berhasil dan memuat ulang daftar", async ({ page }) => {
    const respons = await server(page);
    respons.push({ status: 400, json: pesanDipakai([]) });
    await page.goto("/central-kitchen/supplier/");
    await tombol(page, "Ubah " + pemasok.nama).click();
    await klikAksiBilah(page, "Hapus");
    await expect(popup(page).locator("dd")).toHaveText([pemasok.nama, pemasok.kota]);
    await bukti(page, "supplier");
    await konfirmasi(page).click();
    await expect(popup(page)).toHaveAccessibleName("Supplier tidak bisa dihapus");
    await expect(popup(page)).toContainText(pemasok.nama + " tidak bisa dihapus karena masih dipakai.");
    await expect(popup(page).getByText("Masih dipakai", { exact: true })).toHaveCount(0);
    await kaki(page).click();
    await klikAksiBilah(page, "Hapus");
    await konfirmasi(page).click();
    await expect(page.getByRole("status").filter({ hasText: pemasok.nama + " dihapus." })).toHaveCount(1);
    await expect(page.getByRole("row").filter({ hasText: pemasok.nama })).toHaveCount(0);
  });

  test("Bahan Baku ditolak dari detail dan Escape mengembalikan fokus tanpa membuang isian", async ({ page }) => {
    const respons = await server(page);
    respons.push({ status: 400, json: pesanDipakai([saldo]) });
    await page.goto("/central-kitchen/bahan-baku/");
    await tombol(page, "Ubah " + contoh.nama).click();
    const nama = page.getByLabel("Nama bahan", { exact: true });
    await nama.fill("Nama belum disimpan");
    await klikAksiBilah(page, "Hapus");
    await expect(kaki(page)).toBeFocused();
    await konfirmasi(page).click();
    await expect(popup(page)).toHaveAccessibleName("Bahan baku tidak bisa dihapus");
    await expect(kaki(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(popup(page)).toBeHidden();
    await expect(nama).toHaveValue("Nama belum disimpan");
    await expect(page.viewportSize()!.width < 640 ? lainnyaBilah(page) : tombolBilah(page).getByRole("button", { name: "Hapus", exact: true })).toBeFocused();
  });

  for (const [jalur, nama] of [["bahan-baku", contoh.nama], ["supplier", pemasok.nama]]) {
    test("Purchasing tidak punya Hapus di daftar dan detail " + jalur, async ({ page }) => {
      await server(page, "purchasing");
      await page.goto("/central-kitchen/" + jalur + "/");
      const ubah = tombol(page, "Ubah " + nama);
      await expect(ubah).toBeVisible();
      await expect(tombol(page, "Hapus " + nama)).toHaveCount(0);
      await ubah.click();
      await expect(tombolBilah(page)).toBeVisible();
      await expect(tombolBilah(page).locator('[data-aksi="hapus"]')).toHaveCount(0);
    });
  }

  for (const [jalur, tambah] of [["supplier", "Buat supplier"], ["bahan-baku", "Buat bahan baku"]]) {
    test("Form tambah " + jalur + " tidak punya Hapus", async ({ page }) => {
      await server(page);
      await page.goto("/central-kitchen/" + jalur + "/");
      await tombol(page, tambah).click();
      await expect(tombolBilah(page)).toBeVisible();
      await expect(tombolBilah(page).locator('[data-aksi="hapus"]')).toHaveCount(0);
    });
  }

  test("Galat jaringan dapat dicoba ulang dan bersih saat dibuka kembali", async ({ page }) => {
    const respons = await server(page);
    respons.push("jaringan", { status: 503, json: { message: "Gangguan uji" } });
    await page.goto("/central-kitchen/bahan-baku/");
    await tombol(page, "Hapus " + contoh.nama).click();
    await konfirmasi(page).click();
    await expect(popup(page).getByRole("alert")).toBeVisible();
    await konfirmasi(page).click();
    await expect.poll(() => respons.length).toBe(0);
    await expect(popup(page).getByRole("alert")).toBeVisible();
    await kaki(page).click();
    await expect(tombol(page, "Hapus " + contoh.nama)).toBeFocused();
    await tombol(page, "Hapus " + contoh.nama).click();
    await expect(popup(page).getByRole("alert")).toHaveCount(0);
    await konfirmasi(page).click();
    await expect(page.getByText(contoh.nama + " dihapus.", { exact: true })).toBeVisible();
  });

  async function bukti(page: Page, nama: string) {
    if (!process.env.BUG80_TAMBAHAN_GAMBAR) return;
    for (const [width, height] of [[360, 800], [1280, 720]]) {
      await page.setViewportSize({ width, height });
      await page.screenshot({ path: "docs/modul/ui/qa-screenshot/bug-80/" + nama + "-" + width + "x" + height + ".png", animations: "disabled" });
    }
  }

  for (const [jalur, nama] of [["bahan-baku", contoh.nama], ["supplier", pemasok.nama]]) {
    test("Manager melihat Hapus di detail " + jalur, async ({ page }) => {
      await server(page, "manager");
      await page.goto("/central-kitchen/" + jalur + "/");
      await tombol(page, "Ubah " + nama).click();
      await klikAksiBilah(page, "Hapus");
      await expect(konfirmasi(page)).toBeVisible();
    });
  }

  test("Finance tidak melihat Hapus maupun Ubah", async ({ page }) => {
    await server(page, "finance");
    await page.goto("/central-kitchen/bahan-baku/");
    await expect(page.getByRole("cell").filter({ has: page.getByText(contoh.nama, { exact: true }) })).toBeVisible();
    await expect(tombol(page, "Hapus " + contoh.nama)).toHaveCount(0);
    await expect(tombol(page, "Ubah " + contoh.nama)).toHaveCount(0);
  });

  test("klik ganda hanya mengirim sekali dan popup terkunci saat sibuk", async ({ page }) => {
    await server(page);
    let kirim = 0;
    const tahan = Promise.withResolvers<void>();
    await page.route("**/rpc/ck_hapus_bahan", async (route) => {
      kirim++;
      await tahan.promise;
      await route.fulfill({ status: 400, json: pesanDipakai([saldo]) });
    });
    try {
      await page.goto("/central-kitchen/bahan-baku/");
      await tombol(page, "Hapus " + contoh.nama).click();
      await konfirmasi(page).evaluate((el: HTMLButtonElement) => { el.click(); el.click(); });
      await expect.poll(() => kirim).toBe(1);
      await expect(popup(page).locator("[data-tutup-popup]")).toHaveCount(0);
      await expect(konfirmasi(page)).toBeDisabled();
      await page.keyboard.press("Escape");
      await expect(popup(page)).toBeVisible();
    } finally {
      tahan.resolve();
    }
    await expect(popup(page)).toHaveAccessibleName("Bahan baku tidak bisa dihapus");
    expect(kirim).toBe(1);
  });

  test("Pembeli ditolak dan deskripsi mencakup alasan serta jalan keluar", async ({ page }) => {
    await server(page);
    await page.goto("/central-kitchen/data-pembeli/");
    await tombol(page, "Hapus " + pembeli.nama).click();
    await konfirmasi(page).click();
    await expect(popup(page)).toHaveAccessibleName("Pembeli tidak bisa dihapus");
    await expect(popup(page)).toHaveAccessibleDescription("Masih dipakai Pembeli sudah dipakai di Penjualan. Nonaktifkan pembeli.");
    await expect(popup(page).locator('[aria-live="polite"]')).toContainText("Nonaktifkan pembeli.");
    await expect(kaki(page)).toHaveText("Tutup");
    await expect(konfirmasi(page)).toHaveCount(0);
    const warna = await popup(page).evaluate((el) => {
      const kotak = el.querySelector<HTMLElement>(".bg-muted")!;
      const jalan = Array.from(el.querySelectorAll<HTMLElement>("p")).find((p) => p.textContent === "Nonaktifkan pembeli.")!;
      return { judul: getComputedStyle(el.querySelector("h2")!).color, kotak: getComputedStyle(kotak).color,
        jalan: getComputedStyle(jalan).color, jarak: jalan.getBoundingClientRect().top - kotak.getBoundingClientRect().bottom };
    });
    expect(warna.kotak).toBe(warna.judul);
    expect(warna.jalan).not.toBe(warna.judul);
    expect(warna.jarak).toBe(12);
    await bukti(page, "pembeli-ditolak");
  });

  test("Acuan Packing memakai nama tersimpan, memulihkan fokus dan bisa dicoba lagi", async ({ page }) => {
    await server(page);
    let kirim = 0;
    await page.route("**/rpc/ck_hapus_acuan_packing", (route) => ++kirim === 1
      ? route.abort("failed") : route.fulfill({ json: null }));
    await page.goto("/central-kitchen/acuan-packing/");
    await tombol(page, "Ubah " + packing.nama).click();
    await page.getByLabel("Nama packing", { exact: true }).fill("Nama belum disimpan");
    await klikAksiBilah(page, "Hapus");
    await expect(popup(page).locator("dd")).toHaveText(packing.nama);
    await page.keyboard.press("Escape");
    await expect(popup(page)).toBeHidden();
    await expect(page.viewportSize()!.width < 640 ? lainnyaBilah(page) : tombolBilah(page).getByRole("button", { name: "Hapus", exact: true })).toBeFocused();
    await klikAksiBilah(page, "Hapus");
    await bukti(page, "acuan-packing");
    const hapus = popup(page).getByRole("button", { name: "Ya, hapus", exact: true });
    await hapus.click();
    await expect(popup(page).getByRole("alert")).toBeVisible();
    const jarakGalat = await popup(page).evaluate((el) => el.querySelector('[role="alert"]')!.getBoundingClientRect().top
      - el.querySelector('[aria-live="polite"]')!.getBoundingClientRect().bottom);
    expect(jarakGalat).toBe(12);
    await bukti(page, "acuan-packing-galat");
    await expect(popup(page)).toHaveAccessibleName("Hapus Acuan Packing?");
    await hapus.click();
    await expect(page.getByText("Acuan Packing berhasil dihapus.", { exact: true })).toBeVisible();
    expect(kirim).toBe(2);
  });

  test("Atur Rute · popup Hapus menampilkan hari", async ({ page }) => {
    await server(page);
    await page.goto("/head-office/atur-rute/");
    await tombol(page, "Hapus Senin").click();
    await expect(popup(page)).toHaveAccessibleName("Hapus jadwal reguler?");
    await expect(popup(page).locator("dd")).toHaveText("Senin");
    await bukti(page, "atur-rute");
    await kaki(page).click();
    await expect(tombol(page, "Hapus Senin")).toBeFocused();
  });

  for (const [jalur, jenis] of [["purchase-order", "Purchase Order"], ["faktur-pembelian", "Faktur Pembelian"]]) {
    test("menu Aksi mengembalikan fokus pada " + jenis, async ({ page }) => {
      await server(page);
      await page.goto("/central-kitchen/" + jalur + "/");
      const pemicu = tombol(page, "Aksi DRAF-UJI");
      await pemicu.click();
      await page.getByRole("menuitem", { name: "Hapus", exact: true }).click();
      await expect(popup(page)).toHaveAccessibleName("Hapus draf " + jenis + "?");
      await expect(popup(page).locator("dd")).toHaveText("DRAF-UJI");
      await bukti(page, jalur);
      await page.keyboard.press("Escape");
      await expect(popup(page)).toBeHidden();
      await expect(pemicu).toBeFocused();
    });
  }

  test("Acuan Produksi · popup Hapus produk", async ({ page }) => {
    await server(page);
    await page.goto("/central-kitchen/acuan-produksi/");
    await tombol(page, "Hapus Produk Contoh").click();
    await expect(popup(page)).toHaveAccessibleName("Hapus produk?");
    await expect(popup(page).locator("dd")).toHaveText(["Produk Contoh", "UJI-PROD"]);
    await bukti(page, "acuan-produksi-produk");
  });

  test("Atur Kategori Bahan · galat Hapus bisa dicoba lagi", async ({ page }) => {
    await server(page);
    let kirim = 0;
    await page.route("**/rpc/ck_kategori_hapus", (route) => ++kirim === 1
      ? route.abort("failed") : route.fulfill({ json: null }));
    await page.goto("/central-kitchen/bahan-baku/");
    await tombol(page, "Buat bahan baku").click();
    await page.getByRole("combobox", { name: "Kategori", exact: true }).click();
    await page.getByRole("option", { name: "Atur kategori…", exact: true }).click();
    await tombol(page, "Hapus Kategori Contoh").click();
    await expect(popup(page)).toHaveAccessibleName("Hapus kategori?");
    await bukti(page, "atur-kategori");
    await page.keyboard.press("Escape");
    await expect(popup(page)).toBeHidden();
    await expect(tombol(page, "Hapus Kategori Contoh")).toBeFocused();
    await tombol(page, "Hapus Kategori Contoh").click();
    const hapus = popup(page).getByRole("button", { name: "Hapus", exact: true });
    await hapus.click();
    await expect(popup(page).getByRole("alert")).toBeVisible();
    await hapus.click();
    await expect(popup(page)).toBeHidden();
    expect(kirim).toBe(2);
  });

  for (const [jalur, nama, kolom, opsi, jenis] of [
    ["acuan-produksi", "Produk Contoh", "Kategori", "Atur kategori…", "kategori"],
    ["acuan-packing", packing.nama, "Satuan kemasan", "Atur satuan…", "satuan"],
  ]) {
    test("popup Hapus " + jenis + " di " + jalur, async ({ page }) => {
      await server(page);
      await page.route("**/rpc/ck_acuan_produksi", (route) => route.fulfill({ json: [{
        id: "produk-uji", kode: "UJI-PROD", nama, jenis_produk: "Produk", status: "aktif",
        satuan_hasil: "g", versi: [{ id: "versi-uji", nomor: 1, status: "Draf", hasil_standar: 100 }],
      }] }));
      await page.goto("/central-kitchen/" + jalur + "/");
      await tombol(page, "Ubah " + nama).click();
      await page.getByRole("combobox", { name: kolom, exact: true }).click();
      await page.getByRole("option", { name: opsi, exact: true }).click();
      const nilai = jenis === "satuan" ? "Kotak" : "Kategori Contoh";
      await tombol(page, "Hapus " + nilai).click();
      await expect(popup(page)).toHaveAccessibleName("Hapus " + jenis + "?");
      await expect(popup(page).locator("dd")).toHaveText(nilai);
      await bukti(page, "atur-" + jenis + "-" + jalur);
    });
  }

  for (const [jalur, jenis] of [["stok-opname", "Stok Opname"], ["stok-terbuang", "Stok Terbuang"], ["penjualan-ke-outlet", "Nota Penjualan"]]) {
    test("popup draf " + jenis, async ({ page }) => {
      await server(page);
      await page.goto("/central-kitchen/" + jalur + "/");
      await tombol(page, "Aksi DRAF-UJI").click();
      await page.getByRole("menuitem", { name: "Hapus", exact: true }).click();
      await expect(popup(page)).toHaveAccessibleName("Hapus draf " + jenis + "?");
      await expect(popup(page).locator("dd")).toHaveText("DRAF-UJI");
      await bukti(page, jalur);
    });
  }

  test("Tanggal merah · popup Hapus memuat tanggal dan nama libur", async ({ page }) => {
    await server(page);
    await page.goto("/head-office/pengaturan-jadwal/");
    await page.getByRole("tab", { name: "Tanggal merah", exact: true }).click();
    await page.getByRole("row").filter({ hasText: "Libur Contoh" }).getByRole("button", { name: /^Hapus/ }).click();
    await expect(popup(page)).toHaveAccessibleName("Hapus tanggal merah?");
    await expect(popup(page).locator("dd").last()).toHaveText("Libur Contoh");
    await bukti(page, "tanggal-merah");
  });

  test("Cabut akses · popup menampilkan identitas yang disamarkan", async ({ page }) => {
    await server(page);
    await page.goto("/head-office/data-karyawan/");
    await tombol(page, "Aksi Akun Contoh").click();
    await page.getByRole("menuitem", { name: "Akses akun", exact: true }).click();
    await tombol(page, "Cabut akses").click();
    await expect(popup(page).locator("dd")).toHaveText("Aku•••");
    await bukti(page, "cabut-akses");
  });

  test("Acuan Produksi · popup Hapus draf resep", async ({ page }) => {
    await server(page);
    await page.route("**/rpc/ck_acuan_produksi", (route) => route.fulfill({ json: [{
      id: "produk-uji", kode: "UJI-PROD", nama: "Produk Contoh", jenis_produk: "Produk",
      status: "aktif", satuan_hasil: "g", versi: [{ id: "versi-uji", nomor: 1, status: "Draf", hasil_standar: 100 }],
    }] }));
    await page.goto("/central-kitchen/acuan-produksi/");
    await tombol(page, "Ubah Produk Contoh").click();
    await klikAksiBilah(page, "Hapus");
    await expect(popup(page)).toHaveAccessibleName("Hapus draf resep?");
    await expect(popup(page).locator("dd")).toHaveText(["Produk Contoh", "1"]);
    await bukti(page, "acuan-produksi-draf");
  });

  for (const [width, height, tema] of [[1280, 720, "light"], [360, 800, "dark"], [360, 520, "dark"], [1280, 720, "dark"], [360, 800, "light"]] as const) {
    test("ukuran popup " + width + "×" + height + " " + tema, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.addInitScript((nilai) => localStorage.setItem("ssn-theme", nilai), tema);
      const respons = await server(page);
      const jumlah = height === 520 ? 14 : 1;
      respons.push({ status: 400, json: pesanDipakai([
        saldo, ...Array.from({ length: jumlah }, (_, i) => ({ jenis: i % 2 ? "FP" : "PO", nomor: "UJI-" + (i + 1), id: "draf-uji-" + i })),
      ]) });
      await page.goto("/central-kitchen/bahan-baku/");
      await tombol(page, "Hapus " + contoh.nama).click();
      const simpanGambar = async (keadaan: string) => {
        if (!process.env.BUG80_GAMBAR) return;
        await page.screenshot({ path: "docs/modul/ui/qa-screenshot/bug-80/" + keadaan + "-" + width + "x" + height + "-" + (tema === "light" ? "terang" : "gelap") + ".png", animations: "disabled" });
      };
      await expect(kaki(page)).toBeFocused();
      await expect(popup(page).locator("dd")).toHaveText([contoh.nama, contoh.sku]);
      if (height !== 520) await simpanGambar("hapus");
      await konfirmasi(page).click();
      await expect(popup(page)).toHaveAccessibleName("Bahan baku tidak bisa dihapus");
      await expect(popup(page).getByText("Stok −1.003 ml")).toBeVisible();
      const ukuran = await popup(page).evaluate((el) => {
        const [kepala, isi, kaki] = Array.from(el.children);
        const silang = el.querySelector("[data-tutup-popup]")!;
        return { lebar: el.getBoundingClientRect().width, radius: getComputedStyle(el).borderRadius,
          garis: getComputedStyle(kepala).borderBottomWidth, isiBergulir: isi.scrollHeight > isi.clientHeight,
          kaki: kaki.getBoundingClientRect().bottom, judulKanan: kepala.firstElementChild!.getBoundingClientRect().right,
          silangKiri: silang.getBoundingClientRect().left,
        };
      });
      expect(ukuran.lebar).toBe(width === 360 ? 328 : 512);
      expect(ukuran.radius).toBe("8px");
      expect(ukuran.garis).toBe("1px");
      expect(ukuran.judulKanan).toBeLessThanOrEqual(ukuran.silangKiri);
      expect(ukuran.kaki).toBeLessThan(height);
      expect(ukuran.isiBergulir).toBe(height === 520);
      const warnaKotak = await popup(page).evaluate((el) => ({
        judul: getComputedStyle(el.querySelector("h2")!).color, kotak: getComputedStyle(el.querySelector(".bg-muted")!).color,
      }));
      expect(warnaKotak.kotak).toBe(warnaKotak.judul);
      await simpanGambar("ditolak");
    });
  }
});
