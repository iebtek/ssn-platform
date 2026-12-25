import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran } from "./local-auth.mjs";

const alamat = "/head-office/laporan-pembayaran/";
const [tahun, bulan] = hariProduksi.split("-").map(Number);
const bulanLalu = new Date(Date.UTC(tahun, bulan - 1, 0)).toISOString().slice(0, 10);
const tabel = (page: Page) => page.getByRole("table", { name: "Laporan Pembayaran" });
const navigasi = (page: Page) => page.getByRole("navigation", { name: "Pagination tabel" });
const cari = (page: Page) => page.getByRole("searchbox", { name: "Cari nomor, supplier, atau Faktur" });
type Faktur = { id: string; nomor: string };

function pembayaran(i: number, faktur: Faktur[], tambahan = {}) {
  return { id: "P103-" + i, nomor: "BYR-UJI-" + i, tanggal: bulanLalu, supplier: "Supplier Uji",
    faktur: faktur.map((f) => f.nomor), faktur_rincian: faktur, metode: "tunai", akun: "Kasir Uji",
    total: 42000, status_wallet: "tercatat", bukti: "bukti-uji.pdf", ...tambahan };
}

async function siapkanLayar(page: Page) {
  const lebar = page.viewportSize()!.width;
  await page.setViewportSize({ width: lebar, height: 720 });
}

async function foto(page: Page, info: TestInfo, nama: string) {
  if (!process.env.P103_GAMBAR || !info.project.name.startsWith("chromium")) return;
  const folder = "docs/modul/finance/qa-screenshot/p103";
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + ".png", animations: "disabled" });
}

async function fakturUji(jumlah: number) {
  const kode = randomUUID().slice(0, 8);
  const { access_token: token } = await sesiUji("qa-p103-" + kode, "owner", true);
  const { rpc } = aksesProduksi(token);
  const supplier = await rpc<string>("ck_simpan_supplier", { nama: "Supplier Uji " + kode, telepon: "uji", kota: "Semarang" });
  const bahan = await rpc<string>("ck_simpan_bahan", { nama: "Bahan " + kode, sku: "P103-" + kode,
    satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }] });
  const faktur: Faktur[] = [];
  for (let i = 0; i < jumlah; i++) {
    faktur.push(await rpc<Faktur>("ck_simpan_faktur", { tanggal: hariProduksi, supplier_id: supplier, draf: true,
      baris: [{ bahan_id: bahan, satuan: "kg", qty: 2, harga_satuan: 1000 }] }));
  }
  return faktur;
}

// Filter berlencana warna (Wallet) menulis "1 dipilih" pada tombolnya.
const tombolTerpilih = (page: Page, nama: string) =>
  page.getByRole("button", { name: "Filter " + nama + (nama === "Wallet" ? " 1 dipilih" : " 1"), exact: true });

async function pilihFilter(page: Page, nama: string, pilihan: string) {
  await page.getByRole("button", { name: "Filter " + nama, exact: true }).click();
  await page.getByRole("option", { name: pilihan, exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(tombolTerpilih(page, nama)).toBeVisible();
}

async function kosongkanPeriode(page: Page) {
  await page.getByRole("button", { name: /^Filter Tanggal/ }).click();
  await page.getByRole("button", { name: "Hapus filter", exact: true }).click();
}

test.describe("Purchasing", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("purchasing")) });

  test("P103 · Purchasing bisa mencari dan membuka satu Faktur", async ({ page }) => {
    const [faktur] = await fakturUji(1);
    await siapkanLayar(page);
    await page.route("**/rpc/fin_laporan_pembayaran", (route) => route.fulfill({ json: [
      pembayaran(1, [faktur], { status_wallet: "gagal", tanggal: hariProduksi }),
      pembayaran(2, [{ id: "2", nomor: "FP-LAIN" }], { tanggal: hariProduksi }),
    ] }));
    await page.goto(alamat);
    await cari(page).fill(faktur.nomor);
    const tautan = tabel(page).getByRole("link", { name: faktur.nomor, exact: true });
    await expect(tautan).toBeVisible();
    await expect(tabel(page).getByText("BYR-UJI-2", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Coba lagi semua yang gagal" })).toHaveCount(0);
    await tautan.click();
    await expect(page.getByRole("heading", { name: "Faktur Pembelian" })).toBeVisible();
    await expect(page.locator("[data-kepala-detail]").getByText(faktur.nomor, { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Kembali ke Laporan Pembayaran" })).toBeVisible();
  });
});

test.describe("Finance", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("finance")) });

  test("P103 · Finance membuka beberapa Faktur dan Kembali memulihkan laporan", async ({ page }, info) => {
    const faktur = await fakturUji(3);
    await siapkanLayar(page);
    const daftar = Array.from({ length: 26 }, (_, i) => pembayaran(i + 1, i === 25 ? faktur : [
      { id: String(i), nomor: "FP-UJI-" + i },
    ]));
    await page.route("**/rpc/fin_laporan_pembayaran", (route) => route.fulfill({ json: [
      pembayaran(101, [], { supplier: "Supplier Lain" }),
      pembayaran(102, [], { metode: "transfer" }),
      pembayaran(103, [], { status_wallet: "gagal" }),
      pembayaran(104, [], { tanggal: hariProduksi }),
      pembayaran(105, [], { nomor: "BYR-LAIN-105" }),
      ...daftar,
    ] }));
    await page.goto(alamat);
    await cari(page).fill("BYR-UJI");
    const tanggal = page.getByRole("button", { name: /^Filter Tanggal/ });
    await tanggal.click();
    await page.getByRole("button", { name: "Bulan Lalu", exact: true }).click();
    await page.getByRole("button", { name: "Terapkan", exact: true }).click();
    await expect(tanggal).toHaveAttribute("aria-label", new RegExp(new Intl.DateTimeFormat("id-ID", {
      month: "short", timeZone: "UTC",
    }).format(new Date(bulanLalu + "T00:00:00Z"))));
    const labelTanggal = await tanggal.getAttribute("aria-label");
    await pilihFilter(page, "Supplier", "Supplier Uji");
    await pilihFilter(page, "Metode", "Tunai");
    await pilihFilter(page, "Wallet", "Tercatat");
    await navigasi(page).getByRole("button", { name: "Halaman terakhir" }).click();
    await expect(navigasi(page).getByText("2 dari 2", { exact: true })).toBeVisible();
    const baris = tabel(page).getByRole("row").filter({ hasText: "BYR-UJI-26" });
    const pemicu = baris.getByRole("button", { name: "3 Faktur", exact: true });
    await expect(pemicu).toBeVisible();
    // Sediakan ruang di antara dua sel beku saat tabel HP digeser.
    await pemicu.evaluate((el) => el.scrollIntoView({ block: "nearest", inline: "center" }));
    await pemicu.focus();
    await page.keyboard.press("Enter");
    const daftarFaktur = page.getByRole("dialog", { name: "Faktur BYR-UJI-26" });
    for (const f of faktur) await expect(daftarFaktur.getByRole("link", { name: f.nomor })).toBeVisible();
    await expect(daftarFaktur.getByRole("link").first()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(daftarFaktur).toBeHidden();
    await expect(pemicu).toBeFocused();
    await pemicu.click();
    await daftarFaktur.getByRole("link", { name: faktur[1].nomor }).click();
    await expect(page.locator("[data-kepala-detail]").getByText(faktur[1].nomor, { exact: true })).toBeVisible();
    await foto(page, info, "faktur-dari-laporan");
    await page.getByRole("link", { name: "Kembali ke Laporan Pembayaran" }).click();
    await expect(cari(page)).toHaveValue("BYR-UJI");
    await expect(tanggal).toHaveAttribute("aria-label", labelTanggal!);
    for (const nama of ["Supplier", "Metode", "Wallet"]) {
      await expect(tombolTerpilih(page, nama)).toBeVisible();
    }
    await expect(navigasi(page).getByText("2 dari 2", { exact: true })).toBeVisible();
    await expect(tabel(page).getByRole("row")).toHaveCount(2);
    await expect(baris).toBeVisible();
  });

  for (const jumlah of [25, 26, 117]) {
    test("P103 · Pagination " + jumlah + " pembayaran dan popover di baris terakhir", async ({ page }, info) => {
      await siapkanLayar(page);
      const nomor = "BYR-UJI-" + jumlah;
      const daftar = Array.from({ length: jumlah }, (_, i) => pembayaran(i + 1,
        (i + 1 === jumlah ? ["1", "2", "3"] : ["1"]).map((n) => ({ id: i + "-" + n, nomor: "FP-UJI-" + i + "-" + n })),
        jumlah === 26 && i === 0 ? { status_wallet: "gagal" } : {},
      ));
      await page.route("**/rpc/fin_laporan_pembayaran", (route) => route.fulfill({ json: daftar }));
      await page.goto(alamat);
      await kosongkanPeriode(page);
      const nav = navigasi(page);
      if (jumlah === 25) {
        await expect(tabel(page).getByRole("row")).toHaveCount(26);
        await expect(nav).toHaveCount(0);
      } else {
        const akhir = nav.getByRole("button", { name: "Halaman terakhir" });
        await akhir.click();
        const totalHalaman = Math.ceil(jumlah / 25);
        await expect(nav.getByText(totalHalaman + " dari " + totalHalaman, { exact: true })).toBeInViewport();
        for (const elemen of await nav.getByRole("button").all()) await expect(elemen).toBeInViewport({ ratio: 0.99 });
        await expect(nav.getByRole("combobox", { name: "Baris per halaman" })).toBeInViewport({ ratio: 0.99 });
      }
      await foto(page, info, "daftar-" + jumlah);
      const pemicu = tabel(page).getByRole("row").filter({ hasText: nomor }).getByRole("button", { name: "3 Faktur" });
      await expect(pemicu).toBeVisible();
      await pemicu.evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
      await pemicu.click();
      const popover = page.getByRole("dialog", { name: "Faktur " + nomor });
      await expect(popover).toBeInViewport({ ratio: 0.99 });
      for (const tautan of await popover.getByRole("link").all()) await expect(tautan).toBeInViewport({ ratio: 0.99 });
      await expect(popover.getByRole("link")).toHaveCount(3);
      // Klik sungguhan memeriksa bahwa sel beku dan pembungkus gulir tidak menutupi tautan.
      await popover.getByRole("link").last().click({ trial: true });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
      await foto(page, info, "popover-" + jumlah);
    });
  }
});
