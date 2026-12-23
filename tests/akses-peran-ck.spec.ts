import { dataFotoNotaUji } from "./p14b-nota-fixture";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { sesiUji, storageUji } from "./local-auth.mjs";

const kelompok = {
  "Data Utama": ["Bahan Baku", "Supplier"],
  Pembelian: ["Purchase Order", "Faktur Pembelian"],
  Stok: ["Inventori Stok", "Stok Opname", "Stok Terbuang"],
};
const menuCK = Object.values(kelompok).flat();
const kelompokMenu = {
  ...kelompok,
  "Data Utama": [...kelompok["Data Utama"], "Pembeli"],
  Penjualan: ["Harga Produk", "Penjualan"],
};
const rute = (menu: string) => "/central-kitchen/" + (
  menu === "Pembeli" ? "data-pembeli" :
  menu === "Penjualan" ? "penjualan-ke-outlet" : menu.toLowerCase().replaceAll(" ", "-")
) + "/";
const peranCK = ["owner", "manager", "inventory", "purchasing", "hrd", "logistik"] as const;
type Peran = typeof peranCK[number];
type Klien = Awaited<ReturnType<typeof klien>>;
const waktu = "2026-11-27";
const kodeUji = () => randomUUID().slice(0, 8);

async function klien(peran: Peran, kode: string) {
  const sesi = await sesiUji("qa-c1-" + kode + "-" + peran, peran, true);
  const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!);
  if (url.hostname !== "127.0.0.1") throw new Error("Tes C#1 memerlukan Supabase lokal.");
  async function panggil(path: string, payload?: object) {
    const respons = await fetch(new URL("/rest/v1/" + path, url), {
      method: payload ? "POST" : "GET",
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: "Bearer " + sesi.access_token,
        "Content-Type": "application/json",
      },
      body: payload && JSON.stringify(payload),
    });
    const teks = await respons.text();
    return { status: respons.status, isi: teks ? JSON.parse(teks) : null };
  }
  return {
    sesi,
    panggil,
    async rpc(nama: string, data: object) {
      const hasil = await panggil("rpc/" + nama, { data });
      expect(hasil.status, nama).toBeLessThan(300);
      return hasil.isi;
    },
  };
}

async function induk(api: Klien, kode: string) {
  const nama = "[C#1] Tepung " + kode;
  const pemasok = "[C#1] Supplier " + kode;
  const satuan = [
    { satuan: "g", sku: kode + "-G", konversi_ke_dasar: 1, harga_beli: 37 },
    { satuan: "pak", sku: kode + "-P", konversi_ke_dasar: 25, harga_beli: 925 },
  ];
  const bahan = await api.rpc("ck_simpan_bahan", { nama, sku: kode, satuan });
  const supplier = await api.rpc("ck_simpan_supplier", { nama: pemasok, telepon: "Fiktif" });
  const payload = {
    tanggal: waktu, supplier_id: supplier,
    baris: [{ bahan_id: bahan, satuan: "g", qty: 5, qty_diterima: 5, harga_satuan: 37 }],
  };
  return { bahan, supplier, nama, pemasok, satuan, payload };
}

for (const peran of peranCK) {
  test("CK · akses " + peran + " dari menu, halaman, dan respons server", async ({ browser, baseURL }) => {
    const kode = kodeUji();
    const owner = await klien("owner", kode);
    const akun = peran === "owner" ? owner : await klien(peran, kode);
    const uji = await induk(owner, kode);
    const po = await owner.rpc("ck_simpan_po", { ...uji.payload, draf: true });
    const faktur = await owner.rpc("ck_simpan_faktur", { ...uji.payload, draf: false, ...await dataFotoNotaUji(owner.sesi.access_token) });
    const diizinkan = !["hrd", "logistik"].includes(peran);
    const bolehHapus = ["owner", "manager"].includes(peran);
    const context = await browser.newContext({
      baseURL, viewport: { width: 1280, height: 900 }, storageState: storageUji(akun.sesi),
    });
    try {
      const page = await context.newPage();
      const baca = [
        ["ck_bahan_satuan?select=harga_beli&bahan_id=eq." + uji.bahan, "harga_beli", 37],
        ["ck_stok_saldo?select=harga_modal&item_id=eq." + uji.bahan, "harga_modal", 37],
        ["ck_purchase_order?select=total&id=eq." + po.id, "total", 185],
        ["ck_faktur?select=total&id=eq." + faktur.id, "total", 185],
      ] as const;
      const izin = await akun.panggil("rpc/boleh_lihat_harga", {});
      expect(izin).toEqual({ status: 200, isi: diizinkan });
      for (const [path, kolom, jumlah] of baca) {
        const hasil = await akun.panggil(path);
        expect(hasil.status).toBe(200);
        if (diizinkan) expect(hasil.isi).toContainEqual({ [kolom]: jumlah });
        else expect(hasil.isi).toEqual([]);
      }
      if (!diizinkan) {
        const rekap = await akun.panggil("rpc/ck_rekap_stok", { mulai: waktu, akhir: waktu });
        expect(rekap.status).toBe(403);
        expect(rekap.isi.message).toBe("AKSES_DITOLAK");
        const bacaCK: string[] = [];
        page.on("response", (r) => {
          if (/\/rest\/v1\/(rpc\/)?ck_/.test(new URL(r.url()).pathname)) bacaCK.push(new URL(r.url()).pathname);
        });
        for (const menu of Object.values(kelompokMenu).flat()) {
          await page.goto(rute(menu));
          await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
          await expect(page.getByRole("navigation", { name: "Menu Central Kitchen" })).toHaveCount(0);
        }
        expect(bacaCK).toEqual([]);
        return;
      }

      await page.goto("/central-kitchen/");
      await page.getByRole("button", { name: "Buka atau tutup menu", exact: true }).click();
      const nav = page.getByRole("navigation", { name: "Menu Central Kitchen" });
      await expect(nav.getByRole("link", { name: "Beranda Central Kitchen" })).toBeVisible();
      for (const [grup, menus] of Object.entries({
        ...kelompokMenu, Produksi: ["Acuan Produksi", "Acuan Packing", "Rencana Produksi", "Log Produksi"],
      })) {
        const tombol = nav.getByRole("button", { name: grup, exact: true });
        if (await tombol.getAttribute("aria-expanded") !== "true") await tombol.click();
        for (const menu of menus) await expect(nav.getByRole("link", { name: menu, exact: true })).toBeVisible();
      }
      await expect(nav.getByText("Contoh gaya", { exact: true })).toHaveCount(0);
      for (const [grup, menus] of Object.entries(kelompokMenu)) {
        await page.goto(rute(menus[0]));
        const jejak = page.getByRole("navigation", { name: "Jejak halaman" });
        await jejak.getByRole("button", { name: grup, exact: true }).click();
        await expect(page.getByRole("menu").getByRole("menuitem")).toHaveText(menus);
        await page.keyboard.press("Escape");
        for (const menu of menus) {
          await page.goto(rute(menu));
          await expect(page.getByRole("heading", { name: menu, exact: true })).toBeVisible();
        }
      }
      for (const [menu, nama] of [["Bahan Baku", uji.nama], ["Supplier", uji.pemasok]]) {
        await page.goto(rute(menu));
        await page.getByRole("searchbox", { name: "Cari" }).fill(nama);
        await expect(page.getByRole("button", { name: "Ubah " + nama, exact: true })).toBeVisible({ timeout: 20_000 });
        await expect(page.getByRole("button", { name: "Hapus " + nama, exact: true })).toHaveCount(Number(bolehHapus));
      }
      await page.goto(rute("Bahan Baku"));
      await expect(page.getByRole("button", { name: "Import data awal", exact: true }))
        .toHaveCount(Number(peran === "owner"));
      await page.getByRole("button", { name: "Buat bahan baku", exact: true }).click();
      await expect(page.getByLabel("Harga beli")).toHaveCount(Number(peran !== "inventory"));
      if (peran === "inventory" || peran === "purchasing") {
        for (const [nama, id] of [["bahan", uji.bahan], ["supplier", uji.supplier]]) {
          const hapus = await akun.panggil("rpc/ck_hapus_" + nama, { data: { id } });
          expect(hapus.status).toBe(403);
          expect(hapus.isi.message).toBe("AKSES_DITOLAK");
        }
        await page.goto(rute("Purchase Order") + "?id=" + po.id);
        await expect(page.locator("[data-kepala-detail]")).toContainText(po.nomor);
        await expect(page.locator('[data-tombol-bilah] button[data-aksi="hapus"]')).toHaveCount(Number(peran === "purchasing"));
        await page.goto(rute("Faktur Pembelian") + "?id=" + faktur.id);
        await expect(page.locator("[data-kepala-detail]")).toContainText(faktur.nomor);
        await expect(page.locator('[data-tombol-bilah] button[data-aksi="void"]')).toHaveCount(Number(peran === "purchasing"));
        for (const [rpc, data] of [
          ["ck_hapus_po_draf", { id: po.id }],
          ["ck_void_faktur", { id: faktur.id, alasan_void: "Koreksi uji C1" }],
        ] as const) {
          if (peran === "purchasing") await akun.rpc(rpc, data);
          else {
            const ditolak = await akun.panggil("rpc/" + rpc, { data });
            expect(ditolak.status).toBe(403);
            expect(ditolak.isi).toMatchObject({ code: "42501", message: expect.stringContaining("Purchasing") });
          }
        }
        const sesudah = await akun.panggil("ck_faktur?select=status&id=eq." + faktur.id);
        expect(sesudah.isi).toEqual([{ status: peran === "purchasing" ? "Void" : "Diterima" }]);
      }
    } finally {
      await context.close();
    }
  });
}

test("CK · SKU bahan dan satuan berada dalam satu daftar unik", async ({ browser, baseURL }) => {
  const kode = kodeUji();
  const akun = await klien("owner", kode);
  const uji = await induk(akun, kode);
  for (const [sku, satuan] of [[kode + "-P", "baru"], ["BARU-" + kode, kode], ["BARU-" + kode, kode + "-G"]]) {
    const hasil = await akun.panggil("rpc/ck_simpan_bahan", { data: {
      nama: "[C#1] Bahan kedua", sku, satuan: [{ satuan: "g", sku: satuan, konversi_ke_dasar: 1 }],
    } });
    expect(hasil.isi.message).toBe("SKU_KEMBAR");
    expect(JSON.parse(hasil.isi.details).bahan).toBe(uji.nama);
  }
  const duplikat = await akun.panggil("rpc/ck_simpan_supplier", { data: { nama: " " + uji.pemasok.toUpperCase() + " ", telepon: "Fiktif" } });
  expect(duplikat.isi.message).toBe("SUPPLIER_KEMBAR");
  const po = await akun.rpc("ck_simpan_po", { ...uji.payload, draf: true });
  const ubah = await akun.panggil("rpc/ck_simpan_bahan", { data: {
    id: uji.bahan, nama: uji.nama, sku: kode,
    satuan: uji.satuan.map((s, i) => i ? s : { ...s, satuan: "kg" }),
  } });
  expect(ubah.isi.message).toBe("SATUAN_DASAR_TERKUNCI");
  for (const [nama, id] of [["bahan", uji.bahan], ["supplier", uji.supplier]]) {
    const hapus = await akun.panggil("rpc/ck_hapus_" + nama, { data: { id } });
    expect(hapus.isi.message).toBe("MASIH_DIPAKAI");
    expect(hapus.isi.details).toContain(po.nomor);
  }
  const context = await browser.newContext({ baseURL, storageState: storageUji(akun.sesi) });
  try {
    const page = await context.newPage();
    await page.goto(rute("Bahan Baku"));
    await page.getByRole("button", { name: "Buat bahan baku" }).click({ timeout: 20_000 });
    await page.getByLabel("Nama bahan").fill("[C#1] Konflik " + kode);
    await page.getByLabel("SKU bahan").fill(kode + "-P");
    await page.getByLabel("Nama satuan").fill("g");
    await page.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: uji.nama })).toContainText("Pemakai: " + uji.nama);
  } finally {
    await context.close();
  }
});

const poContoh = "00000000-0000-4000-8000-000000000041";
const fakturContoh = "00000000-0000-4000-8000-000000000042";
const isiContoh: Record<string, object[]> = {
  ck_bahan: [{ id: "bahan-c1", nama: "[C#1] Bahan uji", sku: "C1-BHN", status: "aktif" }],
  ck_bahan_satuan: [{ bahan_id: "bahan-c1", satuan: "g", status: "aktif", urutan: 1, konversi_ke_dasar: 1 }],
  ck_supplier: [{ id: "supplier-c1", nama: "[C#1] Supplier uji", status: "aktif" }],
  ck_purchase_order: [{ id: poContoh, nomor: "PO-C1", tanggal: waktu, dibuat_pada: waktu, status: "Draf", supplier_id: "supplier-c1" }],
  ck_faktur: [{ id: fakturContoh, nomor: "FP-C1", tanggal: waktu, dibuat_pada: waktu, status: "Draf", supplier_id: "supplier-c1" }],
  ck_stok_opname: [{ id: "so-c1", nomor: "SO-C1", tanggal: waktu, dibuat_pada: waktu, status: "Draf" }],
  ck_stok_terbuang: [{ id: "st-c1", nomor: "ST-C1", tanggal: waktu, dibuat_pada: waktu, status: "Draf" }],
};

async function halamanUji(page: Page) {
  await page.route("**/rest/v1/ck_*", (r) => {
    const view = new URL(r.request().url()).pathname.split("/").pop()!;
    return r.fulfill({ json: isiContoh[view] ?? [] });
  });
}

for (const lebar of [360, 768, 1280]) {
  test("CK · ukuran daftar, detail dan form di " + lebar + " px", async ({ browser, baseURL }) => {
    const akun = await klien("owner", kodeUji());
    const context = await browser.newContext({ baseURL, viewport: { width: lebar, height: 900 }, storageState: storageUji(akun.sesi) });
    try {
      const page = await context.newPage();
      await halamanUji(page);
      const luapan = () => page.evaluate(() => document.documentElement.scrollWidth);
      for (const menu of menuCK) {
        await page.goto(rute(menu));
        await expect(page.getByRole("heading", { name: menu, exact: true })).toBeVisible();
        const p3 = ["Bahan Baku", "Supplier"].includes(menu);
        const buat = page.getByRole("button", { name: /^Buat (dokumen|bahan baku|supplier)$/i });
        if (menu !== "Inventori Stok") {
          await expect(buat).toBeEnabled({ timeout: 20_000 });
          if (lebar === 360) {
            const tinggi = (await buat.boundingBox())!.height;
            expect(tinggi, menu).toBeGreaterThanOrEqual(44);
          }
        }
        expect(await luapan(), menu + " daftar").toBe(lebar);
        if (p3) {

          await buat.click();
          const simpan = page.getByRole("button", { name: "Simpan", exact: true });
          await expect(simpan).toBeVisible();
          if (lebar === 360) expect((await simpan.boundingBox())!.height, menu).toBeGreaterThanOrEqual(44);
          expect(await luapan(), menu + " form").toBe(lebar);
        } else if (menu !== "Inventori Stok") {

          await buat.click();
          const namaAksi = menu === "Stok Terbuang" ? "Ajukan" : "Simpan Final";
          const aksiUtama = page.getByRole("button", { name: namaAksi, exact: true });
          await expect(aksiUtama).toBeVisible();
          if (lebar === 360) {
            expect((await aksiUtama.boundingBox())!.height, namaAksi + " baru " + menu).toBeGreaterThanOrEqual(44);
          }
          expect(await luapan(), menu + " form baru").toBe(lebar);
          const id = ({ "Purchase Order": poContoh, "Faktur Pembelian": fakturContoh,
            "Stok Opname": "so-c1", "Stok Terbuang": "st-c1" } as Record<string, string>)[menu];
          await page.goto(rute(menu) + "?id=" + id);
          await expect(page.locator("[data-kepala-detail] svg").last()).toBeVisible({ timeout: 20_000 });
          await expect(page.getByRole("button", { name: "Ubah", exact: true })).toBeVisible();
          expect(await luapan(), menu + " detail").toBe(lebar);
          await page.getByRole("button", { name: "Ubah", exact: true }).click();
          await expect(page.getByRole("button", { name: "Simpan Draf", exact: true })).toBeVisible();
          await expect(aksiUtama).toBeVisible();
          if (lebar === 360) {
            const tinggi = (await aksiUtama.boundingBox())!.height;
            expect(tinggi, namaAksi + " " + menu).toBeGreaterThanOrEqual(44);
          }
          expect(await luapan(), menu + " form").toBe(lebar);
        } else {
          await page.goto(rute(menu) + "?stok=bahan-c1");
          await expect(page.getByRole("heading", { name: "Detail Stok", exact: true })).toBeVisible();
          expect(await luapan(), "Detail Stok").toBe(lebar);
        }
      }
    } finally {
      await context.close();
    }
  });
}

async function aktifKembali(page: Page) {
  await page.evaluate(() => {
    const sekarang = Date.now;
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    Date.now = () => sekarang() - 61_000;
    document.dispatchEvent(new Event("visibilitychange"));
    Date.now = sekarang;
    Reflect.deleteProperty(document, "hidden");
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

for (const kasus of [
  { nama: "Data Utama", menu: "Supplier", daftar: "ck_supplier", detail: "ck_supplier", id: "" },
  { nama: "Pembelian", menu: "Purchase Order", daftar: "ck_purchase_order", detail: "ck_purchase_order_baris", id: poContoh },
  { nama: "Stok", menu: "Stok Opname", daftar: "ck_stok_opname", detail: "ck_stok_opname_baris", id: "so-c1" },
]) {
  test("CK · pulih dari galat di daftar dan detail " + kasus.nama, async ({ browser, baseURL }) => {
    const akun = await klien("owner", kodeUji());
    const context = await browser.newContext({ baseURL, storageState: storageUji(akun.sesi) });
    try {
      const page = await context.newPage();
      await halamanUji(page);
      let putus = true;
      const halaman = rute(kasus.menu);
      const galat = page.getByRole("alert").filter({ hasText: "Data belum berhasil dimuat" });
      const tanggapi = (view: string) => page.route("**/rest/v1/" + view + "?*", (r) => putus
        ? r.abort("internetdisconnected") : r.fulfill({ json: isiContoh[view] ?? [] }));
      await tanggapi(kasus.daftar);
      await page.goto(halaman);
      await expect(galat).toBeVisible();
      putus = false;
      await galat.getByRole("button", { name: "Coba lagi" }).click();
      const teksDaftar = kasus.nama === "Data Utama" ? "[C#1] Supplier uji" : kasus.nama === "Pembelian" ? "PO-C1" : "SO-C1";
      await expect(page.getByRole("cell", { name: teksDaftar, exact: true })).toBeVisible();
      await expect(galat).toHaveCount(0);
      if (!kasus.id) {
        await page.getByRole("searchbox", { name: "Cari" }).fill("[C#1] Supplier uji");
        await page.getByRole("button", { name: "Ubah [C#1] Supplier uji", exact: true }).click();
        const nama = page.getByLabel("Nama supplier");
        await nama.fill("[C#1] Isian belum disimpan");
        putus = true;
        await aktifKembali(page);
        await expect(galat).toBeVisible();
        await expect(nama).toHaveValue("[C#1] Isian belum disimpan");
        putus = false;
        const pulih = page.waitForResponse((r) => r.url().includes("/ck_supplier?") && r.ok());
        await galat.getByRole("button", { name: "Coba lagi" }).click();
        await pulih;
        await expect(nama).toHaveValue("[C#1] Isian belum disimpan");
      } else {
        await page.unroute("**/rest/v1/" + kasus.daftar + "?*");
        putus = true;
        await tanggapi(kasus.detail);
        await page.goto(halaman + "?id=" + kasus.id);
        await expect(galat).toBeVisible();
        putus = false;
        await galat.getByRole("button", { name: "Coba lagi" }).click();
        const ubah = page.getByRole("button", { name: "Ubah", exact: true });
        await expect(ubah).toBeEnabled();
        await expect(galat).toHaveCount(0);
        await ubah.click();
        const catatan = page.getByRole("textbox", { name: "Catatan", exact: true });
        await catatan.fill("Catatan C#1 belum disimpan");
        await tanggapi(kasus.daftar);
        putus = true;
        await aktifKembali(page);
        await expect(galat).toBeVisible();
        putus = false;
        await galat.getByRole("button", { name: "Coba lagi" }).click();
        await expect(galat).toHaveCount(0);
        await expect(catatan).toHaveValue("Catatan C#1 belum disimpan");
      }
    } finally {
      await context.close();
    }
  });
}
