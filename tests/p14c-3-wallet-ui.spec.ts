import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran } from "./local-auth.mjs";
import { sqlP40 } from "./p40-wallet-db";

const laporan = "/head-office/laporan-pembayaran/";
const bayar = "/head-office/pembayaran-supplier/";
const wallet = "/head-office/pengaturan-wallet/";
const tidakPasti = "Hasil kiriman belum pasti, cek di Wallet sebelum Coba lagi";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

async function gambar(page: Page, info: TestInfo, layar: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  if (!process.env.P14C3_GAMBAR || !info.project.name.startsWith("chromium")) return;
  const folder = "docs/modul/finance/qa-screenshot/p14c-3";
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: `${folder}/${layar}-${page.viewportSize()!.width}.png`, animations: "disabled", scale: "css" });
}

for (const peran of ["owner", "manager", "purchasing"] as const) {
  test.describe(peran, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran)) });
    test("Laporan menampilkan hasil kiriman dan Coba lagi sesuai peran", async ({ page }, info) => {
      let status = "gagal";
      const id = randomUUID();
      await page.route("**/rpc/fin_laporan_pembayaran", (route) => route.fulfill({ json: [{
        id, nomor: "BYR-UJI-1", tanggal: "2026-01-04", supplier: "Supplier contoh", faktur: ["FP-UJI"],
        akun: "Kasir", peran: "manager", metode: "tunai", total: 155000, bukti: "bukti.pdf",
        status_wallet: status, pesan_wallet: status === "gagal" ? tidakPasti : null,
      }] }));
      let antre = 0;
      await page.route("**/rpc/fin_wallet_p44_tindakan", async (route) => {
        expect(route.request().postDataJSON()).toEqual({ data: { id, jenis: "supplier", aksi: "ulang" } });
        status = "belum_tercatat";
        antre++;
        await route.fulfill({ status: 204 });
      });
      await page.goto(laporan + "?nomor=BYR-UJI-1");
      const baris = page.getByRole("row").filter({ hasText: "BYR-UJI-1" });
      await expect(baris).toContainText(tidakPasti);
      const menu = baris.getByRole("button", { name: "Aksi BYR-UJI-1" });
      if (peran === "purchasing") {
        await expect(menu).toHaveCount(0);
        await expect(baris.getByRole("button", { name: "Lihat bukti BYR-UJI-1" })).toBeVisible();
        await expect(baris.getByRole("button", { name: /^Coba lagi/ })).toHaveCount(0);
        expect(antre).toBe(0);
        return;
      }
      await menu.click();
      const ulang = page.getByRole("menuitem", { name: "Coba lagi", exact: true });
      await expect(ulang).toBeEnabled();
      await ulang.scrollIntoViewIfNeeded();
      if (peran === "owner") {
        await page.keyboard.press("Escape");
        if (page.viewportSize()!.width === 360) await menu.evaluate((elemen) => {
          const sel = elemen.closest("td");
          const pertama = sel?.parentElement?.firstElementChild;
          const pembungkus = sel?.closest("[data-slot=table-container]");
          if (sel && pertama && pembungkus) {
            pembungkus.scrollLeft += sel.getBoundingClientRect().left - pertama.getBoundingClientRect().right;
          }
        });
        await gambar(page, info, "11-laporan");
        await menu.click();
      }
      await ulang.click();
      await page.getByRole("dialog", { name: /^Coba lagi/ }).getByRole("button", { name: "Kirim ulang", exact: true }).click();
      await expect(page.getByText("Pembayaran masuk antrean Wallet.", { exact: true })).toBeVisible();
      await expect(baris).toContainText("Menunggu Wallet");
      expect(antre).toBe(1);
    });
  });
}

for (const langsung of [false, true]) {
  test("Pengaturan Wallet menggulir ke Sambungan " + (langsung ? "dari URL langsung" : "dari Pembayaran Supplier"), async ({ page }, info) => {
    // Kartu tunggal muat pada laptop 720 px. Gunakan jendela pendek untuk benar-benar menguji gulir.
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 520 });
    let lepasMuat!: () => void;
    const tahanMuat = new Promise<void>((resolve) => { lepasMuat = resolve; });
    let menunggu = 1;
    const sejak = "2026-12-07T00:00:00Z";
    await page.route("**/rpc/fin_ringkasan_wallet", (route) => route.fulfill({ json: {
      tersambung: false, terputus_pada: sejak, menunggu,
    } }));
    await page.route("**/rpc/hrd_m2_wallet_pengaturan", (route) => route.fulfill({ json: [] }));
    await page.route("**/rpc/fin_pengaturan_wallet", async (route) => {
      await tahanMuat;
      await route.fulfill({ json: { status: "terputus", ada_token: true, terputus_pada: sejak,
        akun: [{ id: "contoh-kasir", nama: "Kasir", diizinkan: true }],
      } });
    });
    await page.clock.install();
    if (langsung) {
      await page.goto(wallet + "#sambungan");
    } else {
      await page.goto(bayar);
      await expect(page.getByRole("status").filter({ hasText: "Sambungan Wallet terputus sejak" })).toBeVisible();
      await gambar(page, info, "pembayaran-supplier");
      await page.getByRole("button", { name: "Cara menyambungkan" }).click();
      await page.getByRole("link", { name: "Buka Pengaturan Wallet" }).click();
    }
    const sambungan = page.locator("#sambungan");
    let posisiAwal: number;
    try {
      await expect(page).toHaveURL(new RegExp(wallet + "#sambungan$"));
      await expect(sambungan).toHaveCount(0);
      posisiAwal = await page.getByRole("heading", { name: "Pengaturan Wallet", exact: true })
        .evaluate((judul) => judul.closest(".overflow-y-auto")!.scrollTop);
    } finally {
      lepasMuat();
    }
    await expect(page.getByRole("status").filter({ hasText: "Sambungan Wallet terputus sejak" })).toBeVisible();
    await expect(page.getByLabel("Token Wallet", { exact: true })).toHaveValue("");
    await expect.poll(() => sambungan.evaluate((kartu, awal) => {
      const gulir = kartu.closest(".overflow-y-auto")!;
      const jarak = kartu.getBoundingClientRect().top - gulir.getBoundingClientRect().top;
      const tujuan = Math.min(gulir.scrollHeight - gulir.clientHeight, gulir.scrollTop + jarak);
      return {
        bisaDigulir: gulir.scrollHeight > gulir.clientHeight,
        berpindah: gulir.scrollTop > awal + 4,
        sampaiTujuan: Math.abs(gulir.scrollTop - tujuan) < 4,
      };
    }, posisiAwal)).toEqual({ bisaDigulir: true, berpindah: true, sampaiTujuan: true });
    if (!langsung) await gambar(page, info, "13-pengaturan");
    await sambungan.evaluate((kartu) => { kartu.closest(".overflow-y-auto")!.scrollTop = 0; });
    menunggu = 2;
    await page.clock.fastForward(15_000);
    await expect(page.getByText("2 kiriman tertahan.", { exact: true })).toBeVisible();
    expect(await sambungan.evaluate((kartu) => kartu.closest(".overflow-y-auto")!.scrollTop)).toBe(0);
  });
}

test("Detail Faktur Lunas mengikuti status kiriman Wallet", async ({ page }, info) => {
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p14c3-" + kode, "owner", true);
  const api = aksesProduksi(sesi.access_token);
  const supplier = await api.rpc<string>("ck_simpan_supplier", { nama: "Supplier Wallet " + kode, telepon: "uji" });
  const bahan = await api.rpc<string>("ck_simpan_bahan", { nama: "Bahan " + kode, sku: "W-" + kode,
    satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }] });
  const fp = await api.rpc<{ id: string }>("ck_simpan_faktur", {
    supplier_id: supplier, tanggal: hariProduksi, baris: [{ bahan_id: bahan, satuan: "kg", qty: 1, harga_satuan: 1000 }],
  });
  await page.route((url) => url.pathname.endsWith("/ck_faktur")
    && url.searchParams.get("select")?.split(",").includes("tanggal") === true, async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    if (!response.ok()) return route.fulfill({ response });
    const lunas = (r: { id: string }) => r.id === fp.id ? { ...r, status_bayar: "lunas" } : r;
    return route.fulfill({ response, json: Array.isArray(data) ? data.map(lunas) : lunas(data) });
  });
  let status = "belum_tercatat";
  await page.route("**/rpc/fin_info_bayar", (route) => route.fulfill({ json: {
    nomor: "BYR-UJI", tanggal: hariProduksi, metode: "tunai", pelaku: "Owner", total: 1000,
    jumlah: 1, status_wallet: status, bukti: "bukti-uji.pdf",
  } }));
  await page.route("**/storage/v1/object/sign/fin-bukti-bayar/**", (route) =>
    route.fulfill({ json: { signedURL: "/object/sign/fin-bukti-bayar/bukti-uji.pdf" } }));
  await page.clock.install();
  await page.goto("/central-kitchen/faktur-pembelian/?id=" + fp.id);
  const kartu = page.getByRole("region", { name: "Informasi pembayaran" });
  await expect(kartu.getByText("Menunggu Wallet", { exact: true })).toBeVisible();
  status = "tercatat";
  await page.clock.runFor(10_100);
  await expect(kartu.getByText("Tercatat", { exact: true })).toBeVisible();
  await kartu.scrollIntoViewIfNeeded();
  await gambar(page, info, "06-faktur-lunas");
  if (page.viewportSize()!.width === 360) {
    status = "hapus_manual";
    await page.reload();
    const label = kartu.getByText("Hapus manual di Wallet", { exact: true });
    await expect(label).toBeVisible();
    expect(await label.evaluate((elemen) => {
      const label = elemen.getBoundingClientRect();
      const sel = elemen.closest("dd")!.getBoundingClientRect();
      return label.left >= sel.left && label.right <= sel.right && label.right <= innerWidth;
    })).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  }
  await page.unrouteAll({ behavior: "wait" });
});


test("Supplier memilih kategori tersinkron dari Wallet", async ({ page }, info) => {
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p14c3-supplier-" + kode, "owner", true);
  const api = aksesProduksi(sesi.access_token);
  const nama = "Supplier kategori " + kode;
  const idKategori = "p44-kategori-" + kode;
  const namaKategori = "Bumbu contoh " + kode;
  await api.rpc<string>("ck_simpan_supplier", { nama, telepon: "uji" });
  sqlP40(`insert into fin.wallet_kategori(id,nama) values ('${idKategori}','${namaKategori}')`);
  await page.goto("/central-kitchen/supplier/");
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill(nama);
  await page.getByRole("row").filter({ hasText: nama }).getByRole("button", { name: /Ubah/ }).click();
  const kategori = page.getByRole("combobox", { name: "Kategori Wallet" });
  await expect(kategori.locator("[data-slot=select-value]")).toHaveText("Bahan Pasar dan Bahan");
  await kategori.click();
  await expect(page.getByRole("option", { name: namaKategori, exact: true })).toBeVisible();
  await gambar(page, info, "12-kategori-supplier");
  await page.getByRole("option", { name: namaKategori, exact: true }).click();
  const tersimpan = page.waitForResponse((r) => r.url().endsWith("/rpc/ck_simpan_supplier") && r.ok());
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  expect((await tersimpan).request().postDataJSON().data.kategori_wallet_id).toBe(idKategori);
  await expect(page.getByText("Supplier tersimpan.", { exact: true })).toBeVisible();
});
