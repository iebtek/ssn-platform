import { mkdir } from "node:fs/promises";
import { expect, test, type Locator } from "@playwright/test";
import { hariProduksi as tanggal } from "./fixture-produksi-db";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

const layar = [
  {
    rute: "faktur-pembelian", judul: "PO belum difakturkan", pembungkus: "Ringkasan Faktur",
    tabel: "Faktur Pembelian", rpc: "ck_po_belum_difaktur",
    isi: { tanggal, lebih_lama: 0, baris: [{
      id: "po-uji", nomor: "PO-UJI-001", tanggal, supplier: "Supplier Contoh", status: "Menunggu",
      umur: 0, barang_total: 3, barang_diterima: 0, draf_faktur_id: null,
    }] },
    kosong: { tanggal, lebih_lama: 0, baris: [] },
  },
  {
    rute: "stok-opname", judul: "Opname hari ini", pembungkus: "Opname hari ini",
    tabel: "Nomor, Tanggal, Barang, Total barang, Status, Aksi", rpc: "ck_opname_hari_ini",
    isi: { tanggal, draf: null, baris: [{
      item_id: "bahan-uji", jenis_item: "bahan", nama: "Bawang Uji", kategori: "Bahan Kering",
      jadwal: { setiap: 1, periode: "hari", hari: [], urutan: "pertama", tanggal: 1, bulanan: "tanggal", mulai: tanggal },
      terakhir: null, draf_nomor: null,
    }] },
    kosong: { tanggal, draf: null, baris: [] },
  },
];

async function ukuran(kartu: Locator, tabel: Locator) {
  const [kotak, daftar] = await Promise.all([kartu.boundingBox(), tabel.boundingBox()]);
  expect(kotak).not.toBeNull();
  expect(daftar).not.toBeNull();
  return { kiri: kotak!.x, atas: kotak!.y, tinggi: kotak!.height, daftar: daftar!.y };
}

function periksaStabil(sebelum: Awaited<ReturnType<typeof ukuran>>, sesudah: Awaited<ReturnType<typeof ukuran>>) {
  for (const kunci of Object.keys(sebelum) as (keyof typeof sebelum)[]) {
    expect(Math.abs(sebelum[kunci] - sesudah[kunci]), JSON.stringify({ sebelum, sesudah, kunci })).toBeLessThanOrEqual(1);
  }
}

for (const menu of layar) {
  const keadaanUji = menu.rute === "faktur-pembelian" ? ["isi", "kosong", "po-lama"] as const : ["isi", "kosong", "selesai"] as const;
  for (const keadaan of keadaanUji) {
    test(`BUG-11 · ${menu.judul} memuat → ${keadaan}`, async ({ page, browserName, viewport }) => {
      await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
      await page.route("**/rest/v1/ck_faktur?*", (r) => r.fulfill({ json: [] }));
      await page.route("**/rest/v1/ck_stok_opname?*", (r) => r.fulfill({ json: [] }));
      const tahan = Promise.withResolvers<void>();
      await page.route("**/rest/v1/rpc/" + menu.rpc, async (route) => {
        await tahan.promise;
        const hasil = keadaan === "po-lama" ? { ...menu.kosong, lebih_lama: 2 }
          : keadaan === "selesai" ? { ...menu.isi, baris: menu.isi.baris.map((baris) => ({ ...baris, terakhir: tanggal })) }
          : menu[keadaan];
        await route.fulfill({ json: hasil });
      });
      try {
        await page.goto("/central-kitchen/" + menu.rute + "/");
        const kartu = page.getByRole("region", { name: menu.judul, exact: true });
        const pembungkus = page.getByRole("region", { name: menu.pembungkus, exact: true });
        const tabel = page.getByRole("table", { name: menu.tabel, exact: true });
        await expect(kartu).toHaveAttribute("aria-busy", "true");
        await expect(tabel).toBeVisible();
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        const banding = browserName === "chromium" ? process.env.BUG11_GAMBAR : undefined;
        async function gambar(tahap: string) {
          if (!banding) return;
          await mkdir(banding, { recursive: true });
          await pembungkus.screenshot({ path: `${banding}/${menu.rute}-${viewport!.width}-${tahap}.png`, animations: "disabled" });
          await page.evaluate(() => window.scrollTo(0, 0));
        }
        const sebelum = await ukuran(pembungkus, tabel);
        const aksi = kartu.locator(":scope > div > .row-start-4");
        const tanpaAksi = menu.rute === "stok-opname" && keadaan !== "isi" ? await aksi.evaluate((slot) => {
          const posisi = slot.style.display;
          slot.style.display = "none";
          const tinggi = slot.closest("[role=region]")!.getBoundingClientRect().height;
          slot.style.display = posisi;
          return tinggi;
        }) : undefined;
        if (keadaan === "isi") await gambar("memuat");
        tahan.resolve();
        await expect(kartu).not.toHaveAttribute("aria-busy", "true");
        await expect(kartu.getByRole("img")).toBeVisible();
        const sesudah = await ukuran(pembungkus, tabel);
        if (keadaan !== "kosong") await gambar(keadaan === "isi" ? "berisi" : keadaan);
        if (keadaan === "kosong" || keadaan === "po-lama") {
          await expect(kartu.getByRole("button", { name: "Buka atau tutup " + menu.judul })).toHaveCount(0);
          await expect(kartu.getByRole("button", { name: /Opname sekarang/ })).toHaveCount(0);
        }
        if (keadaan === "po-lama") {
          await expect(kartu.getByText(/PO lebih dari 10 hari/)).toBeVisible();
          await expect(kartu.getByRole("link", { name: "Lihat", exact: true })).toHaveAttribute("href", /purchase-order/);
        }
        if (tanpaAksi !== undefined) {
          // Main tidak merender baris aksi jika tidak ada pekerjaan yang bisa dimulai.
          await expect(aksi).toHaveCount(0);
          expect(Math.abs(sesudah.tinggi - tanpaAksi), JSON.stringify({ tanpaAksi, sesudah })).toBeLessThanOrEqual(1);
          expect(sesudah.atas).toBe(sebelum.atas);
          expect(Math.abs((sebelum.daftar - sesudah.daftar) - (sebelum.tinggi - sesudah.tinggi))).toBeLessThanOrEqual(1);
          if (keadaan === "selesai") {
            await expect(kartu.getByText("100%", { exact: true })).toBeVisible();
            const panah = kartu.getByRole("button", { name: "Buka atau tutup Opname hari ini" });
            await panah.click();
            await expect(kartu.getByRole(viewport!.width === 360 ? "listitem" : "row").filter({ hasText: "Bawang Uji" })).toBeVisible();
          }
        } else {
          periksaStabil(sebelum, sesudah);
        }
      } finally {
        tahan.resolve();
      }
    });
  }
}

for (const isi of [false, true]) {
  test(`BUG-11 · Data Karyawan menyediakan ruang saat ${isi ? "berisi" : "kosong"}`, async ({ page, browserName, viewport }) => {
    const tahan = Promise.withResolvers<void>();
    await page.route("**/rest/v1/rpc/hrd_ringkasan_onboarding", async (r) => {
      await tahan.promise;
      await r.fulfill({ json: { kelompok_tanpa_sop: [], berjalan: isi ? [{
        id: "UJI-01", nama: "Karyawan Contoh", outlet_id: "HO", outlet: "Head Office",
        kelompok: "head_office", mulai: tanggal + "T00:00:00Z", jumlah: 3, yang_ditunggu: "menunggu_hrd",
      }] : [] } });
    });
    await page.route("**/rest/v1/rpc/hrd_perlu_pengganti", (r) => r.fulfill({ json: isi ? [{
      id: "UJI-02", nama: "Karyawan Contoh Lain", outlet_id: "HO", outlet_nama: "Head Office",
      tanggal_keluar: tanggal, status: "Segera keluar",
    }] : [] }));
    await page.route("**/rest/v1/rpc/hrd_daftar_karyawan", (r) => r.fulfill({ json: { karyawan: [], pengajuan: [], pengelola: [] } }));
    try {
      await page.goto("/head-office/data-karyawan/");
      // Uji kondisi pembungkusan yang bergantung pada metrik huruf di runner.
      if (viewport!.width === 360) {
        await page.addStyleTag({ content: '[aria-label="Ringkasan karyawan"] { letter-spacing: 0.2px; }' });
      }
      const bertab = page.getByRole("region", { name: "Ringkasan karyawan", exact: true });
      const tabel = page.getByRole("table", { name: "Data Karyawan", exact: true });
      const menu = [
        { nama: /Onboarding/, judul: "Onboarding berjalan" },
        { nama: /Pengganti/i, judul: "Perlu pengganti" },
      ];
      for (const { nama } of menu) {
        const tab = bertab.getByRole("tab", { name: nama });
        await expect(tab).toHaveAttribute("aria-busy", "true");
        await expect(tab.locator("[data-kerangka-jumlah]")).toBeVisible();
        await expect(tab).not.toContainText("0");
      }
      await expect(tabel).toBeVisible();
      // Daftar memakai RPC sendiri. Ukur perubahan kartu setelah daftar siap.
      await expect(tabel).not.toHaveAttribute("aria-busy", "true");
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      async function gambarTab(tahap: string) {
        const folder = browserName === "chromium" && isi ? process.env.BUG11_GAMBAR : undefined;
        if (!folder) return;
        await mkdir(folder, { recursive: true });
        await bertab.screenshot({ path: `${folder}/data-karyawan-${viewport!.width}-tab-${tahap}.png`, animations: "disabled" });
      }
      const ukuranAwal = [];
      for (const { nama, judul } of menu) {
        await bertab.getByRole("tab", { name: nama }).click();
        await expect(page.getByRole("region", { name: judul, exact: true })).toHaveAttribute("aria-busy", "true");
        ukuranAwal.push(await ukuran(bertab, tabel));
      }
      await gambarTab("memuat");
      tahan.resolve();
      const posisiBilah: number[] = [];
      for (const [i, { nama, judul }] of menu.entries()) {
        const tab = bertab.getByRole("tab", { name: nama });
        await expect(tab).not.toHaveAttribute("aria-busy", "true");
        await expect(tab.getByText(isi ? "1" : "0", { exact: true })).toBeVisible();
        await expect(tab.locator("[data-kerangka-jumlah]")).toHaveCount(0);
        await tab.click();
        const kartu = page.getByRole("region", { name: judul, exact: true });
        const bilah = kartu.getByRole("img");
        await expect(bilah).toBeVisible();
        const sesudah = await ukuran(bertab, tabel);
        posisiBilah.push((await bilah.boundingBox())!.y - sesudah.atas);
        if (judul === "Perlu pengganti" && isi) {
          // Legenda outlet berasal dari data. Ukur tambahan tingginya tanpa mengubah tampilan P22c.
          const legenda = kartu.getByText("Head Office 1", { exact: true });
          await expect(legenda).toBeVisible();
          const tinggiLegenda = await legenda.evaluate((el) => {
            const kartu = el.closest("[role=region]")!;
            const tinggi = kartu.getBoundingClientRect().height;
            const semula = el.style.display;
            el.style.display = "none";
            const tanpaLegenda = kartu.getBoundingClientRect().height;
            el.style.display = semula;
            return tinggi - tanpaLegenda;
          });
          periksaStabil(ukuranAwal[i], { ...sesudah, tinggi: sesudah.tinggi - tinggiLegenda, daftar: sesudah.daftar - tinggiLegenda });
        } else {
          periksaStabil(ukuranAwal[i], sesudah);
        }
      }
      expect(Math.abs(posisiBilah[0] - posisiBilah[1])).toBeLessThanOrEqual(1);
      await gambarTab("berisi");
    } finally {
      tahan.resolve();
    }
  });

  test(`BUG-11 · Pembayaran Supplier menyediakan ruang saat ${isi ? "berisi" : "kosong"}`, async ({ page }) => {
    const tahan = Promise.withResolvers<void>();
    await page.route("**/rest/v1/rpc/fin_ringkasan_wallet", (r) => r.fulfill({ status: 503 }));
    await page.route("**/rest/v1/ck_faktur?*", async (r) => {
      await tahan.promise;
      await r.fulfill({ json: isi ? [{
        id: "faktur-uji", nomor: "FP-UJI-001", tanggal, dibuat_pada: tanggal + "T00:00:00Z",
        status: "Diterima", status_bayar: "siap_bayar", jatuh_tempo: tanggal, total: 1250000,
      }] : [] });
    });
    try {
      await page.goto("/head-office/pembayaran-supplier/");
      const kartu = page.getByRole("region", { name: "Jatuh tempo", exact: true });
      // Daftar pembayaran memakai kartu di HP dan tabel di laptop, dengan bilah filter yang sama.
      const daftar = page.getByRole("textbox", { name: "Cari supplier atau nomor" });
      await expect(kartu).toHaveAttribute("aria-busy", "true");
      await expect(daftar).toBeVisible();
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const sebelum = await ukuran(kartu, daftar);
      tahan.resolve();
      await expect(kartu.getByText(isi ? "Rp1.250.000 1 Faktur" : "Rp0 0 Faktur", { exact: true })).toBeVisible();
      const sesudah = await ukuran(kartu, daftar);
      periksaStabil(sebelum, sesudah);
      await expect(kartu.getByRole("button")).toHaveCount(0);
    } finally {
      tahan.resolve();
    }
  });
}

for (const jumlahLuar of [0, 12]) {
  test(`BUG-11 · Log Produksi tidak bergeser dengan ${jumlahLuar} log di luar rencana`, async ({ page, browserName, viewport }) => {
    const tahan = Promise.withResolvers<void>();
    await page.route("**/rest/v1/rpc/ck_beranda", async (r) => {
      await tahan.promise;
      await r.fulfill({ json: { hari: tanggal, produksi: { belumDikemas: [] } } });
    });
    await page.route("**/rest/v1/rpc/ck_rencana", (r) => r.fulfill({ json: [] }));
    await page.route("**/rest/v1/rpc/ck_log_produksi", (r) => r.fulfill({ json: Array.from({ length: jumlahLuar }, (_, i) => ({
      id: "log-uji-" + i, nomor: "LP-UJI-" + i, tanggal, produk_id: "produk-uji", batch: 1,
      hasil_real: 100, status: "Dimasak", versi_id: "versi-uji", sisa_belum_dikemas: 100, packing: [],
    })) }));
    await page.route("**/rest/v1/rpc/ck_data_produksi", (r) => r.fulfill({ json: { barang: [], versi: [] } }));
    try {
      await page.goto("/central-kitchen/log-produksi/");
      if (page.viewportSize()!.width === 360) {
        await page.addStyleTag({ content: '[data-kartu-produksi] { letter-spacing: 0.2px; }' });
      }
      const kartu = page.getByRole("region", { name: "Produksi hari ini", exact: true });
      const tabel = page.getByRole("table", { name: "Log Produksi", exact: true });
      await expect(kartu).toHaveAttribute("aria-busy", "true");
      await expect(tabel).toBeVisible();
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const sebelum = await ukuran(kartu, tabel);
      async function gambar(tahap: string) {
        const folder = browserName === "chromium" && jumlahLuar === 12 ? process.env.BUG11_CI_GAMBAR : undefined;
        if (!folder) return;
        await mkdir(folder, { recursive: true });
        await kartu.screenshot({ path: `${folder}/log-produksi-${viewport!.width}-${tahap}.png`, animations: "disabled" });
      }
      await gambar("memuat");
      tahan.resolve();
      await expect(kartu.getByText("belum ada rencana", { exact: true })).toBeVisible();
      const panah = kartu.getByRole("button", { name: "Buka atau tutup Produksi hari ini" });
      await expect(panah).toHaveCount(jumlahLuar ? 1 : 0);
      if (jumlahLuar && page.viewportSize()!.width === 360) await expect(kartu.getByText("+12 di luar rencana")).toBeVisible();
      const sesudah = await ukuran(kartu, tabel);
      periksaStabil(sebelum, sesudah);
      await gambar("berisi");
    } finally {
      tahan.resolve();
    }
  });
}

test("BUG-11 · tab Perlu cek harga punya kerangka sebelum Faktur tiba", async ({ page }) => {
  const tahan = Promise.withResolvers<void>();
  await page.route("**/rest/v1/rpc/ck_po_belum_difaktur", (r) => r.fulfill({ json: { tanggal, lebih_lama: 0, baris: [] } }));
  await page.route("**/rest/v1/ck_faktur?*", async (r) => {
    await tahan.promise;
    await r.fulfill({ json: [{
      id: "faktur-uji", nomor: "FP-UJI-002", tanggal, dibuat_pada: tanggal + "T00:00:00Z",
      status: "Diterima", status_bayar: "perlu_cek", total: 9000,
    }] });
  });
  try {
    await page.goto("/central-kitchen/faktur-pembelian/");
    await page.getByRole("tab", { name: /Cek harga/i }).click();
    const kartu = page.getByRole("region", { name: "Perlu cek harga", exact: true });
    const luar = page.getByRole("region", { name: "Ringkasan Faktur", exact: true });
    const tabel = page.getByRole("table", { name: "Faktur Pembelian", exact: true });
    await expect(kartu).toHaveAttribute("aria-busy", "true");
    await expect(tabel).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const sebelum = await ukuran(luar, tabel);
    tahan.resolve();
    await expect(kartu.getByRole("img")).toBeVisible();
    periksaStabil(sebelum, await ukuran(luar, tabel));
  } finally {
    tahan.resolve();
  }
});

test("BUG-11 · Laporan Pembayaran menahan ruang kartu Dibayar", async ({ page }) => {
  const tahan = Promise.withResolvers<void>();
  await page.route("**/rest/v1/rpc/fin_laporan_pembayaran", async (r) => {
    await tahan.promise;
    await r.fulfill({ json: [{
      id: "bayar-uji", nomor: "BYR-UJI-01", tanggal, supplier: "Supplier Contoh", faktur: ["FP-UJI-002"],
      akun: "Kasir", metode: "tunai", total: 9000, status_wallet: "tercatat",
    }] });
  });
  try {
    await page.goto("/head-office/laporan-pembayaran/");
    const kartu = page.getByRole("region", { name: "Dibayar", exact: true });
    const tabel = page.getByRole("table", { name: "Laporan Pembayaran", exact: true });
    await expect(kartu).toHaveAttribute("aria-busy", "true");
    await expect(tabel).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const sebelum = await ukuran(kartu, tabel);
    tahan.resolve();
    await expect(kartu.getByText("Rp9.000 1 pembayaran", { exact: true })).toBeVisible();
    periksaStabil(sebelum, await ukuran(kartu, tabel));
  } finally {
    tahan.resolve();
  }
});
