import { expect, test, type Locator } from "@playwright/test";
import type { DataProdukMuat } from "../apps/web/app/outlet/_bersama/data-produk";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const outlets = (["Buka", "Tutup", "Belum lengkap"] as const).map((status, i) => ({
  id: String(i + 1), nama: "Outlet Uji " + (i + 1), status,
}));
const penerbitan = ["aktif", "terjadwal", "nonaktif"] as const;
const jual = { jual_semua: true, outlet_ids: [] };
const resep = { master: [], bahan: [] };
const menu = {
  ...jual, sku: "UJI", deskripsi: "", foto_path: null, kategori_id: null, kategori_nama: "",
  harga: { kasir: 10000, grabfood: null, gofood: null, shopeefood: null, qpon: null, tiktok: null },
  favorit: false,
};

function item<V>(keadaan: typeof penerbitan[number], berlaku: V) {
  return { id: keadaan, berlaku, draf: null, riwayat: [], jadwal: keadaan === "terjadwal"
    ? { waktu: "2027-01-01T10:00", versi: berlaku, gagal: null } : null };
}

const produk: DataProdukMuat = {
  terhubung_bahan: true, sekarang_wib: "2026-12-27T09:00",
  outlets: outlets.flatMap((o) => o.status === "Tutup" ? [] : [{ ...o, status: o.status }]),
  bahan: [], kategori: [], satuan: [],
  master_resep: penerbitan.map((keadaan) => ({
    ...item(keadaan, { kode: "MR-" + keadaan, nama: "Resep " + keadaan, hasil_jumlah: 1, satuan_id: null, satuan_nama: "Porsi", resep }),
    status: keadaan === "aktif" ? "aktif" : "nonaktif",
  })),
  ekstra: penerbitan.map((keadaan) => ({
    ...item(keadaan, { ...jual, nama: "Ekstra " + keadaan, wajib: false, beberapa: false, pilihan: [] }),
    status: keadaan === "aktif" ? "aktif" : "nonaktif",
  })),
  utama: penerbitan.map((keadaan) => ({
    ...item(keadaan, {
      ...menu, nama: "Utama " + keadaan, satuan_id: null, satuan_nama: "Porsi",
      ekstra_ids: keadaan === "aktif" ? ["aktif"] : [], resep,
    }),
    tampil: keadaan === "aktif", terjual: false,
  })),
  paket: penerbitan.map((keadaan) => ({
    ...item(keadaan, { ...menu, nama: "Paket " + keadaan, isi: [] }),
    tampil: keadaan === "aktif", terjual: false,
  })),
};

async function warna(label: Locator) {
  await expect(label).toBeVisible();
  return label.evaluate((el) => {
    const { backgroundColor, color } = getComputedStyle(el);
    return { backgroundColor, color };
  });
}

const statusProduk = ["Tampil", "Terjadwal", "Tidak tampil"];
const layar = [
  ["daftar-outlet", "Daftar Outlet", outlets.map(({ status }) => status)],
  ["master-resep", "Master Resep", ["Diterapkan", "Terjadwal", "Belum diterapkan"]],
  ["produk-utama", "Produk Utama", statusProduk],
  ["produk-ekstra", "Produk Ekstra", statusProduk],
  ["produk-paket", "Produk Paket", statusProduk],
] as const;

for (const tema of ["light", "dark"] as const) {
  test("P169 · warna Status sesuai baris tabel · " + tema, async ({ page }) => {
    await page.addInitScript((nilai) => localStorage.setItem("ssn-theme", nilai), tema);
    for (const [nama, json] of Object.entries({
      outlet_produk_muat: produk,
      outlet_pilihan: { mode: "semua", outlet_id: null, pilihan: outlets },
      outlet_daftar: outlets.map(({ id, ...outlet }) => ({
        ...outlet, kode: id, aktif: outlet.status !== "Tutup", kota: "Kota Uji", alamat: "", lokasi_terisi: false,
      })),
    })) await page.route("**/rpc/" + nama, (route) => route.fulfill({ json }));

    for (const [rute, judul, pilihan] of layar) {
      await test.step(judul, async () => {
        await page.goto("/outlet/" + rute + "/");
        const tabel = page.getByRole("table", { name: judul, exact: true });
        const warnaTabel = await Promise.all(pilihan.map((nilai) =>
          warna(tabel.locator("tbody").getByText(nilai, { exact: true }))));
        expect(new Set(warnaTabel.map(({ backgroundColor }) => backgroundColor)).size)
          .toBe(rute === "daftar-outlet" ? 3 : 2);
        await page.getByRole("button", { name: "Filter Status", exact: true }).click();
        const panel = page.locator('[data-slot="faceted-content"]:visible');
        await expect(panel).toBeVisible();
        const warnaPilihan = await Promise.all(pilihan.map((nilai) =>
          warna(panel.getByRole("option", { name: nilai, exact: true }).getByText(nilai, { exact: true }))));
        expect(warnaPilihan).toEqual(warnaTabel);
      });
    }
  });
}
