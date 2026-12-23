import { dataFotoNotaUji } from "./p14b-nota-fixture";
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { aksesProduksi } from "./fixture-produksi-db";
import { ajukanTerbuangDenganFoto, unggahFotoUji } from "./p5-foto-fixture.mjs";
import { sesiUji, storageUji } from "./local-auth.mjs";

const ck = "/central-kitchen/";
const faktur = ck + "faktur-pembelian/";
const terbuang = ck + "stok-terbuang/";
const opname = ck + "stok-opname/";
const stok = ck + "inventori-stok/";
const polaPreview = "**/rest/v1/rpc/ck_pratinjau_telat_input";
const tanggalInput = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", day: "2-digit", month: "2-digit", year: "numeric",
});

test("Telat Input · popup final, kronologi stok dan jumlah dokumen aktif", async ({ browser }, info) => {
  const kode = randomUUID().slice(0, 8);
  const akun = await sesiUji("qa-p7t-" + kode, "inventory", true);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  async function api(path: string, body?: unknown) {
    const respons = await fetch(url + "/rest/v1/" + path, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: "Bearer " + akun.access_token,
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!respons.ok) throw new Error(path.split("?")[0] + ": " + (await respons.json()).message);
    return respons.json();
  }
  const rpc = (nama: string, data: unknown) => api("rpc/ck_" + nama, { data });
  const nama = "[C#1] Tepung " + kode;
  const bahan = await rpc("simpan_bahan", {
    nama, sku: kode, satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
  });
  const supplier = await rpc("simpan_supplier", { nama: "[C#1] Supplier " + kode, telepon: "Uji" });
  const hitung = (tanggal: string, g: number) => rpc("simpan_opname", {
    tanggal, baris: [{ item_id: bahan, rincian_satuan: { g } }],
  });
  const buatFaktur = async (tanggal: string, qty: number) => rpc("simpan_faktur", {
    tanggal, supplier_id: supplier, draf: true, ...await dataFotoNotaUji(akun.access_token),
    baris: [{ bahan_id: bahan, satuan: "g", qty, harga_satuan: 10 }],
  });

  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(akun) });
  try {
    const page = await context.newPage();
    const tombol = (name: string) => page.getByRole("button", { name, exact: true });
    const dialog = page.getByRole("alertdialog");
    const lanjut = dialog.getByRole("button", { name: /^Ya, simpan$/i });
    const pesan = dialog.getByText(/Selisihnya dicatat sebagai Telat Input/);
    const siap = expect.configure({ timeout: 25_000 });
    async function final(alamat: string, id: string) {
      await page.goto(alamat + "?id=" + id);
      await siap(tombol("Simpan Final")).toBeEnabled();
      const permintaan = page.waitForRequest(polaPreview);
      await tombol("Simpan Final").click();
      expect((await permintaan).postDataJSON().data.barang).toEqual([bahan]);
      await siap(lanjut).toBeEnabled();
    }
    async function bukti(area: typeof dialog, file: string) {
      const pilihan = process.env.P7T_SCREENSHOTS;
      if ((pilihan === "1" || pilihan === file) && info.project.name === "chromium-360") {
        await area.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p7t/" + file + ".png", animations: "disabled" });
      }
    }

    await hitung("2026-11-19", 100);
    const awal = await buatFaktur("2026-11-19", 10);
    await final(faktur, awal.id);
    await expect(pesan).toHaveCount(0);
    await dialog.getByRole("button", { name: "Batal", exact: true }).click();

    const fisik = await hitung("2026-11-21", 90);
    const terlambat = await buatFaktur("2026-11-21", 20);
    await final(faktur, terlambat.id);
    await expect(pesan).toHaveText("Tanggal dokumen sama dengan atau sebelum opname 21/11/2026 untuk 1 barang. Stok sesudah opname tidak berubah. Selisihnya dicatat sebagai Telat Input.");
    await bukti(dialog, "faktur-popup");
    await lanjut.click();
    await siap(page.getByText(/tersimpan\./)).toBeVisible();

    const buang = await ajukanTerbuangDenganFoto(
      Object.assign(api, { foto: (path: string) => unggahFotoUji(url, akun, path) }), {
      tanggal: "2026-11-20",
      baris: [{ item_id: bahan, satuan: "g", qty: 5, alasan: "Lainnya", catatan: "Uji telat input" }],
    });
    const pembeli = await sesiUji("qa-p7t-cek-" + kode, "purchasing", true);
    const cek = await browser.newContext({ ...info.project.use, storageState: storageUji(pembeli) });
    try {
      const tab = await cek.newPage();
      await tab.goto(terbuang + "?id=" + buang.id);
      const permintaan = tab.waitForRequest(polaPreview);
      await tab.getByRole("button", { name: "Setujui", exact: true }).click();
      expect((await permintaan).postDataJSON().data.barang).toEqual([bahan]);
      const popup = tab.getByRole("alertdialog", { name: "Setujui dokumen?" });
      await expect(popup.getByText(/opname 21\/11\/2026 untuk 1 barang/)).toBeVisible();
      await bukti(popup, "terbuang-popup");
      await popup.getByRole("button", { name: "Batal", exact: true }).click();
      await expect(popup).toBeHidden();
    } finally {
      await cek.close();
    }

    await page.goto(opname + "?id=" + fisik.id);
    const baris = page.locator("[data-opname-barang]").filter({ hasText: nama });
    await siap(baris.getByText("Telat input · 1 dokumen", { exact: true }).filter({ visible: true })).toBeVisible();
    await expect(baris.getByText("−10 g", { exact: true }).filter({ visible: true })).toBeVisible();
    await expect(baris.getByText("−20 g", { exact: true }).filter({ visible: true })).toBeVisible();
    await expect(baris.getByText("−30 g", { exact: true }).filter({ visible: true })).toBeVisible();
    await bukti(page.getByRole("heading", { name: "Detail barang", exact: false }).locator(".."), "detail-opname");

    await page.goto(stok + "?stok=" + bahan);
    const gerak = page.getByRole("row").filter({ hasText: "Penyesuaian telat input" });
    const finalBaris = gerak.filter({ hasNotText: "Void" });
    const [dataFinal] = await api("ck_kartu_stok?dokumen_id=eq." + terlambat.id + "&kolom_daftar=eq.Faktur");
    async function cekTanggal(barisGerak: typeof gerak, input: string) {
      const caption = [
        barisGerak.getByText("Dok. 21/11/2026", { exact: true }),
        barisGerak.getByText("Input " + tanggalInput.format(new Date(input)), { exact: true }),
      ];
      for (const bagian of caption) {
        await siap(bagian).toBeVisible();
        await expect(bagian).toHaveCSS("white-space", "nowrap");
        if (info.project.name.endsWith("-360")) {
          expect(await bagian.evaluate((el) => {
            const teks = document.createRange();
            teks.selectNodeContents(el);
            const wadah = el.closest("[data-slot=table-container]")!.getBoundingClientRect();
            const batas = teks.getBoundingClientRect();
            return batas.left >= wadah.left - 1 && batas.right <= wadah.right + 1;
          })).toBe(true);
        }
      }
      if (info.project.name.endsWith("-360")) {
        expect((await caption[1].boundingBox())!.y).toBeGreaterThan((await caption[0].boundingBox())!.y);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
    }
    await cekTanggal(finalBaris, dataFinal.dibuat_pada);
    await expect(finalBaris.getByRole("link", { name: "Buka " + terlambat.nomor }))
      .toHaveAttribute("href", faktur + "?id=" + terlambat.id + "&stok=" + bahan);
    await bukti(page.getByRole("heading", { name: "Pergerakan Stok" }).locator(".."), "pergerakan-stok");

    const purchasing = await sesiUji("qa-p7t-" + kode + "-purchasing", "purchasing", true);
    await aksesProduksi(purchasing.access_token).rpc("ck_void_faktur", { id: terlambat.id, alasan_void: "Koreksi uji P7t" });
    await page.reload();
    const voidBaris = gerak.filter({ hasText: "Void" });
    const [dataVoid] = await api("ck_kartu_stok?dokumen_id=eq." + terlambat.id + "&kolom_daftar=eq.Faktur&jenis_mutasi=eq.void");
    await cekTanggal(voidBaris, dataVoid.dibuat_pada);
    await expect(voidBaris.getByRole("link", { name: "Buka " + terlambat.nomor })).toBeVisible();
    await page.goto(opname + "?id=" + fisik.id);
    await siap(baris.getByText("Telat input · 0 dokumen", { exact: true }).filter({ visible: true })).toBeVisible();
    await expect(baris.locator(".opname-telat, .opname-telat-hp").filter({ visible: true })).toHaveText("0 g");
  } finally {
    await context.close();
  }
});
