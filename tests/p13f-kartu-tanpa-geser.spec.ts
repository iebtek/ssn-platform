import { mkdir, writeFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { tanpaPengecualianSnara } from "./audit-aksesibilitas";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { hariProduksi as hari } from "./fixture-produksi-db";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

test.afterEach(async ({ page }) => {
  // Setiap tes melepas respons yang ditahan di finally. Tunggu callback itu tuntas.
  await page.unrouteAll({ behavior: "wait" });
});

const contoh = ["Bawang putih", "Cabai merah", "Daging ayam", "Garam", "Kencur", "Tepung"];
const pemasok = "Supplier uji";
const harian = { setiap: 1, periode: "hari", hari: [], urutan: "pertama", tanggal: 1, bulanan: "tanggal", mulai: hari };
const jadwal = contoh.map((nama, i) => ({
  item_id: "bahan-" + i, jenis_item: "bahan", nama, kategori: "Bahan kering", jadwal: harian,
  terakhir: null, draf_nomor: null,
}));
const rencana = contoh.map((_, i) => ({
  id: "rp-" + i, batch: 2, produk_id: "produk-" + i, versi_id: "versi-" + i, pic: "Tim CK", packing: [],
}));

const halaman = [
  {
    rute: "stok-opname", judul: "Opname hari ini", kunci: "opname-hari-ini",
    tabel: "Nomor, Tanggal, Barang, Total barang, Status, Aksi", rpc: "ck_opname_hari_ini",
    data: { tanggal: hari, baris: jadwal, draf: null },
  },
  {
    rute: "log-produksi", judul: "Produksi hari ini", kunci: "produksi",
    tabel: "Log Produksi", rpc: "ck_beranda",
    data: { hari, waktu: new Date().toISOString(), produksi: { belumDikemas: [] } },
  },
  {
    rute: "faktur-pembelian", judul: "PO belum difakturkan", kunci: "po-belum-difakturkan",
    tabel: "Faktur Pembelian", rpc: "ck_po_belum_difaktur",
    data: { tanggal: hari, lebih_lama: 0, baris: contoh.map((_, i) => ({
      id: "po-" + i, nomor: "PO-UJI-" + i, tanggal: hari, supplier: pemasok, status: "Menunggu",
      umur: i, barang_total: 2, barang_diterima: 0, draf_faktur_id: null,
    })) },
  },
] as const;

const pola = (rpc: string) => "**/rest/v1/rpc/" + rpc;

async function siapkanProduksi(page: Page, tahanRencanaDaftar?: Promise<void>) {
  let bacaKatalog = 0;
  await page.route(pola("ck_rencana"), async (route) => {
    if (!route.request().postDataJSON().data.tanggal) await tahanRencanaDaftar;
    await route.fulfill({ json: [{ id: "rp-uji", tanggal: hari, nomor: "RP-UJI", status: "Aktif", baris: rencana }] });
  });
  await page.route(pola("ck_log_produksi"), (route) => route.fulfill({ json: [] }));
  await page.route(pola("ck_data_produksi"), (route) => {
    bacaKatalog++;
    return route.fulfill({ json: {
      barang: contoh.map((nama, i) => ({ id: "produk-" + i, nama, satuan: "g", saldo: 100, harga: 1 })),
      versi: contoh.map((nama, i) => ({
        id: "versi-" + i, produk_id: "produk-" + i, nama, satuan: "g", jenis: "Produk",
        aktif: true, hasil_standar: 100, toleransi: 5, biaya: 0, bahan: [], kemasan: [],
      })),
    } });
  });
  return () => bacaKatalog;
}

function atas(tabel: Locator) {
  return tabel.evaluate((el) => el.getBoundingClientRect().top);
}

async function banding(page: Page, awal: Buffer, akhir: Buffer, nama: string) {
  const png = await page.evaluate(async (data) => {
    const [a, b] = await Promise.all(data.map(async (isi) => {
      const img = new Image();
      img.src = "data:image/png;base64," + isi;
      await img.decode();
      return img;
    }));
    const canvas = document.createElement("canvas");
    canvas.width = a.width + b.width + 12;
    canvas.height = Math.max(a.height, b.height) + 28;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#f0f0f0";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#171717";
    ctx.font = "14px sans-serif";
    ctx.fillText("Sedang memuat", 8, 19);
    ctx.fillText("Data tersedia", a.width + 20, 19);
    ctx.drawImage(a, 0, 28);
    ctx.drawImage(b, a.width + 12, 28);
    return canvas.toDataURL().split(",")[1];
  }, [awal.toString("base64"), akhir.toString("base64")]);
  const dir = "docs/modul/produksi-ck/qa-screenshot/p13f";
  await mkdir(dir, { recursive: true });
  await writeFile(dir + "/banding-" + nama + ".png", Buffer.from(png, "base64"));
}

for (const layar of halaman) {
  for (const terbuka of [false, true]) {
    test(layar.judul + (terbuka ? " · pilihan lama terbuka" : " · pilihan lama tertutup") + " mulai tertutup tanpa menggeser tabel", async ({ page, browserName }) => {
      await page.addInitScript(({ kunci, terbuka }) => {
        localStorage.setItem("ssn:kartu-ringkas:" + kunci, terbuka ? "1" : "0");
        localStorage.setItem("ssn-theme", "light");
      }, { kunci: layar.kunci, terbuka });
      const jumlahBacaKatalog = layar.rute === "log-produksi" ? await siapkanProduksi(page) : undefined;

      let lepas!: () => void;
      const tahan = new Promise<void>((selesai) => { lepas = selesai; });
      await page.route(pola(layar.rpc), async (route) => {
        await tahan;
        await route.fulfill({ json: layar.data });
      });
      let lepasDaftar: (() => void) | undefined;
      if (layar.rute === "stok-opname") {
        const tahanDaftar = new Promise<void>((selesai) => { lepasDaftar = selesai; });
        await page.route("**/rest/v1/ck_stok_opname?*", async (route) => {
          await tahanDaftar;
          await route.continue();
        });
      }
      try {
        await page.goto("/central-kitchen/" + layar.rute + "/");
        const kartu = page.getByRole("region", { name: layar.judul, exact: true });
        const tabel = page.getByRole("table", { name: layar.tabel, exact: true });
        await expect(kartu).toHaveAttribute("aria-busy", "true");
        await expect(kartu.getByText(layar.judul, { exact: true })).toBeVisible();
        await expect(kartu.locator("button[aria-expanded]")).toHaveAttribute("aria-expanded", "false");
        lepasDaftar?.();
        await expect(tabel).toBeVisible();
        await expect(kartu).toHaveAttribute("aria-busy", "true");
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        const ambil = !terbuka && browserName === "chromium" && process.env.P13F_GAMBAR === "1";
        const awal = ambil ? await kartu.screenshot({ animations: "disabled" }) : undefined;
        const sebelum = await atas(tabel);
        lepas();
        await expect(kartu).not.toHaveAttribute("aria-busy", "true");
        await expect(kartu.getByRole("img")).toBeVisible();
        if (jumlahBacaKatalog) expect(jumlahBacaKatalog()).toBe(1);
        const setelah = await atas(tabel);
        expect(Math.abs(setelah - sebelum), JSON.stringify({ sebelum, setelah })).toBeLessThanOrEqual(2);
        if (awal) await banding(page, awal, await kartu.screenshot({ animations: "disabled" }),
          layar.rute + "-" + page.viewportSize()!.width);
        if (terbuka) {
          const lipat = kartu.getByRole("button", { name: "Buka atau tutup " + layar.judul });
          await lipat.click();
          await expect(kartu.getByRole("table").locator("tbody tr")).toHaveCount(contoh.length);
          await page.reload();
          await expect(lipat).toHaveAttribute("aria-expanded", "false");
          await expect(kartu.getByRole("table")).toHaveCount(0);
        }
        if (!terbuka) {
          const audit = await new AxeBuilder({ page }).include('[aria-label="' + layar.judul + '"][role="region"]').withRules(["color-contrast"]).analyze();
          expect(await tanpaPengecualianSnara(page, audit.violations)).toEqual([]);
        }
      } finally {
        lepasDaftar?.();
        lepas();
      }
    });
  }
}

test("Daftar Log tetap menunggu Rencana meski ringkasan kartu sudah siap", async ({ page }) => {
  const layar = halaman[1];
  let lepas!: () => void;
  const tahan = new Promise<void>((selesai) => { lepas = selesai; });
  await siapkanProduksi(page, tahan);
  await page.route(pola(layar.rpc), (route) => route.fulfill({ json: layar.data }));
  try {
    await page.goto("/central-kitchen/" + layar.rute + "/");
    const tabel = page.getByRole("table", { name: layar.tabel, exact: true });
    await expect(page.getByRole("region", { name: layar.judul, exact: true }).getByRole("img")).toBeVisible();
    await expect(tabel).toHaveAttribute("aria-busy", "true");
    await expect(tabel.getByText(/^Belum ada/)).toHaveCount(0);
    lepas();
    await expect(tabel).not.toHaveAttribute("aria-busy", "true");
    await expect(tabel.getByRole("row").filter({ hasText: contoh[0] })).toContainText("Belum dicatat");
  } finally {
    lepas();
  }
});

for (const cara of ["Segarkan", "kembali dari formulir"] as const) {
  test("Produksi hari ini mempertahankan isi saat " + cara + " menunggu respons", async ({ page }) => {
    const layar = halaman[1];
    await siapkanProduksi(page);
    let jumlah = 0;
    let lepas!: () => void;
    const tahan = new Promise<void>((selesai) => { lepas = selesai; });
    await page.route(pola(layar.rpc), async (route) => {
      if (++jumlah > 1) await tahan;
      await route.fulfill({ json: layar.data });
    });
    try {
      await page.goto("/central-kitchen/" + layar.rute + "/");
      const kartu = page.getByRole("region", { name: layar.judul, exact: true });
      const gambar = kartu.getByRole("img");
      const segarkan = kartu.getByRole("button", { name: "Segarkan", exact: true });
      await expect(gambar).toBeVisible();
      if (cara === "Segarkan") {
        await segarkan.click();
      } else {
        await page.getByRole("button", { name: "Di luar rencana" }).click();
        await expect(kartu).toHaveCount(0);
        await page.evaluate(() => window.dispatchEvent(new Event("ssn:mutasi-ck")));
        await page.getByRole("link", { name: "Kembali ke Log Produksi" }).click();
      }
      await expect(segarkan).toBeDisabled();
      await expect(gambar).toBeVisible();
      await expect(kartu).not.toHaveAttribute("aria-busy", "true");
      lepas();
      await expect(segarkan).toBeEnabled();
    } finally {
      lepas();
    }
  });
}
