import { buktiP45 } from "./p45-bukti";
import { dataFotoNotaUji } from "./p14b-nota-fixture";
import { randomUUID } from "node:crypto";
import { expect, test, type Locator, type Page, type Route, type TestInfo } from "@playwright/test";
import { sesiUji, storagePeran } from "./local-auth.mjs";

const ujiInventory = test.extend({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

const ujiPurchasing = test.extend({ storageState: async ({}, pakai) => pakai(await storagePeran("purchasing")) });
const alamatCK = "/central-kitchen/";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const pilihan = (page: Page, name: string) => page.getByRole("combobox", { name, exact: true });

async function fixture() {
  const unik = randomUUID().slice(0, 8);
  const akun = await sesiUji("qa-p9t-b-" + unik, "purchasing", true);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  async function rpc<T>(nama: string, data: object): Promise<T> {
    const respons = await fetch(url + "/rest/v1/rpc/ck_" + nama, {
      method: "POST",
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: "Bearer " + akun.access_token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ data }),
    });
    if (!respons.ok) throw new Error("RPC " + nama + " gagal: " + (await respons.json()).message);
    return respons.json();
  }

  const supplier = "[C#1] Supplier " + unik;
  const supplier_id = await rpc<string>("simpan_supplier", { nama: supplier, telepon: "uji" });
  async function bahan(suffix: string) {
    const nama = "[C#1] Bahan " + unik + suffix;
    const bahan_id = await rpc<string>("simpan_bahan", {
      nama, sku: "P9TB-" + unik + suffix, satuan: [{ satuan: "g", konversi_ke_dasar: 1, harga_beli: 100 }],
    });
    return { nama, bahan_id, satuan: "g", qty: 10, harga_satuan: 100 };
  }
  const pertama = await bahan("A");
  async function dokumen(jenis: "po" | "faktur", draf: boolean, barang = pertama) {
    return rpc<{ id: string; nomor: string }>("simpan_" + jenis, {
      ...(jenis === "faktur" ? await dataFotoNotaUji(akun.access_token) : {}),
      tanggal: new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date()),
      supplier_id, draf, baris: [barang],
    });
  }
  return { supplier, pertama, bahan, dokumen };
}

async function gambar(page: Page, info: TestInfo, nama: string) {
  if (!process.env.P9TB_GAMBAR || !info.project.name.startsWith("chromium")) return;
  await page.screenshot({
    path: "docs/modul/produksi-ck/qa-screenshot/p9t/" + page.viewportSize()!.width + "-" + nama + ".png",
    animations: "disabled", scale: "css",
  });
}

// Bagian B. Bagian A menambahkan skenario menu lain di berkas ini saat integrasi.
const menu = [
  { jenis: "po", jalur: "purchase-order", judul: "Purchase Order", status: "Menunggu", baris: "ck_purchase_order_baris" },
  { jenis: "faktur", jalur: "faktur-pembelian", judul: "Faktur Pembelian", status: "Diterima", baris: "ck_faktur_baris" },
] as const;

for (const { jenis, jalur, judul, status, baris } of menu) {
  ujiPurchasing(judul + " · Hapus, Void, dan Final tetap di daftar", async ({ page }, info) => {
    const { supplier, dokumen } = await fixture();
    const [drafHapus, drafFinal, tersimpan] = await Promise.all([
      dokumen(jenis, true), dokumen(jenis, true), dokumen(jenis, false),
    ]);
    await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    await page.goto(alamatCK + jalur + "/");
    const urlDaftar = page.url();
    const cari = page.getByRole("textbox", { name: "Cari dokumen", exact: true });
    await cari.fill(supplier);
    const tabel = page.getByRole("table", { name: judul, exact: true, includeHidden: true });
    const row = (nomor: string) => tabel.getByRole("row").filter({ hasText: nomor });
    const posisi = () => tabel.evaluate((el) => ({
      x: el.closest("[data-slot=table-container]")?.scrollLeft ?? 0,
      y: el.closest("[data-slot=table-container]")?.scrollTop ?? 0,
      halaman: el.closest(".overflow-y-auto")?.scrollTop ?? 0,
    }));
    async function pilihAksi(nomor: string, aksi: string, dialog: string) {
      await tombol(page, "Aksi " + nomor).click();
      const sebelum = await posisi();
      await page.getByRole("menuitem", { name: aksi, exact: true }).click();
      const popup = page.getByRole(aksi === "Cetak" ? "dialog" : "alertdialog", { name: dialog, exact: true });
      await expect(popup).toBeVisible();
      await expect(page).toHaveURL(urlDaftar);
      await expect(tabel).toBeVisible();
      await expect(page.getByRole("heading", { name: "Informasi Dokumen", exact: true, includeHidden: true })).toHaveCount(0);
      expect(await posisi()).toEqual(sebelum);
      return popup;
    }
    async function batal(popup: Locator, nomor: string, statusAwal: string) {
      await popup.getByRole("button", { name: "Batal", exact: true }).click();
      await expect(popup).toBeHidden();
      await expect(page).toHaveURL(urlDaftar);
      await expect(row(nomor)).toContainText(statusAwal);
    }

    await expect(row(drafHapus.nomor)).toBeVisible();
    if (page.viewportSize()?.width === 360) {
      await tabel.evaluate((el) => {
        const wadah = el.closest("[data-slot=table-container]");
        if (wadah) wadah.scrollLeft = wadah.scrollWidth;
      });
      expect((await posisi()).x).toBeGreaterThan(0);
    }

    const bacaBaris: string[] = [];
    const pola = "**/rest/v1/" + baris + "?*";
    await page.route(pola, (route) => {
      bacaBaris.push(route.request().url());
      return route.continue();
    });
    const hapus = await pilihAksi(drafHapus.nomor, "Hapus", "Hapus draf " + judul + "?");
    await gambar(page, info, jalur + "-hapus");
    await batal(hapus, drafHapus.nomor, "Draf");
    await expect(page.getByRole("button", { name: "Aksi " + drafHapus.nomor, exact: true })).toBeFocused();
    await pilihAksi(drafHapus.nomor, "Hapus", "Hapus draf " + judul + "?");
    await hapus.getByRole("button", { name: "Ya, hapus", exact: true }).click();
    await expect(row(drafHapus.nomor)).toHaveCount(0);
    await expect(page.getByRole("status").filter({ hasText: drafHapus.nomor })).toContainText("dihapus.");
    await expect(page).toHaveURL(urlDaftar);

    const voidDialog = await pilihAksi(tersimpan.nomor, "Void", "Void " + judul + "?");
    await batal(voidDialog, tersimpan.nomor, status);
    await pilihAksi(tersimpan.nomor, "Void", "Void " + judul + "?");
    const konfirmasiVoid = voidDialog.getByRole("button", { name: "Void dokumen", exact: true });
    await expect(konfirmasiVoid).toBeDisabled();
    await voidDialog.getByLabel("Alasan Void").fill("Dibatalkan untuk uji daftar");
    await konfirmasiVoid.click();
    await expect(row(tersimpan.nomor)).toContainText("Void");
    const aksiVoid = row(tersimpan.nomor).getByRole("button", { name: "Aksi " + tersimpan.nomor, exact: true });
    await expect(row(tersimpan.nomor).getByRole("button")).toHaveCount(1);
    await aksiVoid.click();
    await expect(page.getByRole("menuitem")).toHaveText(jenis === "po"
      ? ["Lihat detail", "Cetak", "Kirim ke WA"] : ["Lihat detail", "Cetak"]);
    await buktiP45(page, jalur);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("status").filter({ hasText: "Dokumen berhasil di-Void." })).toBeVisible();
    await expect(page).toHaveURL(urlDaftar);
    expect(bacaBaris).toHaveLength(0);
    if (process.env.P10B_GAMBAR_VOID) {
      await aksiVoid.scrollIntoViewIfNeeded();
      await page.screenshot({
        path: "docs/modul/produksi-ck/qa-screenshot/p10b/void-" + jalur + "-" + page.viewportSize()!.width + ".png",
        animations: "disabled", scale: "css",
      });
    }

    const tahan = Promise.withResolvers<void>();
    await page.route(pola, async (route) => {
      await tahan.promise;
      await route.continue();
    });
    try {
      const final = await pilihAksi(drafFinal.nomor, "Simpan Final", "Simpan " + judul);
      const konfirmasi = final.getByRole("button", { name: "Ya, Simpan", exact: true });
      await expect(final.getByText("Memuat barang…", { exact: true })).toBeVisible();
      await expect(konfirmasi).toBeDisabled();
      await batal(final, drafFinal.nomor, "Draf");
      await pilihAksi(drafFinal.nomor, "Simpan Final", "Simpan " + judul);
      tahan.resolve();
      await expect(final.getByText(/1 baris barang/)).toBeVisible();
      await expect(konfirmasi).toBeEnabled();
      await konfirmasi.click();
      await expect(row(drafFinal.nomor)).toContainText(status);
      await expect(page.getByRole("status").filter({ hasText: drafFinal.nomor })).toContainText("tersimpan.");
      await expect(page).toHaveURL(urlDaftar);
      await expect(cari).toHaveValue(supplier);
    } finally {
      tahan.resolve();
    }

    if (jenis === "po") {
      await page.evaluate(() => {
        window.print = () => {
          document.body.dataset.cetakanUji = document.querySelector(".po-cetak")?.textContent ?? "";
          window.dispatchEvent(new Event("afterprint"));
        };
      });
      const cetak = await pilihAksi(drafFinal.nomor, "Cetak", "Cetak " + judul);
      await batal(cetak, drafFinal.nomor, status);
      await pilihAksi(drafFinal.nomor, "Cetak", "Cetak " + judul);
      await cetak.getByRole("button", { name: "Ya, Lanjutkan", exact: true }).click();
      await expect(page.locator("body")).toHaveAttribute("data-cetakan-uji", new RegExp(drafFinal.nomor));
      await expect(cetak).toBeHidden();
      await expect(page).toHaveURL(urlDaftar);
    }
  });
}

ujiInventory("Faktur · Dari PO memuat pilihan lebih awal dan mempertahankan kartu barang", async ({ page }, info) => {
  const { pertama, bahan, dokumen } = await fixture();
  const kedua = await bahan("B");
  const [poPertama, poKedua, drafManual] = await Promise.all([
    dokumen("po", false), dokumen("po", false, kedua), dokumen("faktur", true),
  ]);
  const tahanPilihan = Promise.withResolvers<void>();
  const tahanBarang = Promise.withResolvers<void>();
  let bacaPilihan = 0;
  const jalurPO = "/rest/v1/ck_purchase_order";
  await page.route("**" + jalurPO + "?*", async (route) => {
    bacaPilihan += 1;
    await tahanPilihan.promise;
    await route.continue();
  });
  const jalurBarang = "/rest/v1/ck_purchase_order_baris";
  const barangKedua = (url: URL) => url.pathname === jalurBarang && url.searchParams.get("po_id") === "eq." + poKedua.id;
  await page.route(barangKedua, async (route: Route) => {
    await tahanBarang.promise;
    await route.continue();
  });

  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  await page.goto(alamatCK + "faktur-pembelian/");
  const buat = tombol(page, "Buat dokumen");
  await expect(buat).toBeEnabled();
  expect(bacaPilihan).toBe(0);

  try {
    await buat.click();
    const sumber = pilihan(page, "Sumber");
    await expect(sumber).toBeEnabled();
    await expect.poll(() => bacaPilihan).toBe(1);
    const judulBarang = page.getByRole("heading", { name: "Barang Diterima", exact: true });
    const kartu = judulBarang.locator("xpath=../..");
    await expect(kartu).toBeVisible();
    await kartu.evaluate((el) => {
      const main = el.closest("main")!;
      const pantau = () => {
        if (!el.isConnected || !el.getClientRects().length || !el.querySelector("p, table")) {
          main.dataset.kartuKosong = "ya";
        }
        if ([...main.querySelectorAll("[role=status]")].some((e) =>
          e.textContent === "Memuat dokumen…" && e.getClientRects().length)) main.dataset.memuatPenuh = "ya";
      };
      new MutationObserver(pantau).observe(main, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] });
    });

    await sumber.click();
    await page.getByRole("option", { name: "Dari PO", exact: true }).click();
    const pilihPO = page.getByRole("button", { name: /^Purchase Order(?::|$)/ });
    await expect(pilihPO).toBeDisabled();
    await expect(pilihPO).toContainText("Memuat pilihan PO…");
    await expect(kartu.getByText("Belum ada barang.", { exact: true })).toBeVisible();
    tahanPilihan.resolve();
    await expect(pilihPO).toBeEnabled();
    await pilihPO.click();
    await page.getByRole("option", { name: poPertama.nomor, exact: true }).click();
    const tabel = page.getByRole("table", { name: "Penerimaan Faktur", exact: true });
    await expect(tabel.getByText(pertama.nama, { exact: true })).toBeVisible({ timeout: 20_000 });

    const letakKartu = () => kartu.evaluate((el: HTMLElement) => ({ atas: el.offsetTop, tinggi: el.offsetHeight }));
    const posisiSebelum = await letakKartu();
    await pilihPO.click();
    const menunggu = page.waitForRequest((r) => barangKedua(new URL(r.url())));
    await page.getByRole("option", { name: poKedua.nomor, exact: true }).click();
    await menunggu;
    await expect(kartu.getByText("Memuat barang PO…", { exact: true })).toBeVisible();
    await expect(tabel).toContainText(pertama.nama);
    await expect(tabel).not.toContainText(kedua.nama);
    expect(await letakKartu()).toEqual(posisiSebelum);
    tahanBarang.resolve();
    await expect(tabel).toContainText(kedua.nama);
    await expect(tabel).not.toContainText(pertama.nama);
    await expect(kartu.getByText("Memuat barang PO…", { exact: true })).toHaveCount(0);
    await expect(page.locator("main[data-kartu-kosong], main[data-memuat-penuh]")).toHaveCount(0);
    if (process.env.P9TB_GAMBAR && page.viewportSize()?.width === 360) {
      await kartu.evaluate((el) => el.scrollIntoView({ block: "center" }));
    }
    await gambar(page, info, "faktur-dari-po");

    await page.getByRole("link", { name: "Kembali ke Faktur Pembelian", exact: true }).click();
    await buat.click();
    await sumber.click();
    await page.getByRole("option", { name: "Dari PO", exact: true }).click();
    await pilihPO.click();
    await expect(page.getByRole("option", { name: poKedua.nomor, exact: true })).toBeVisible();
    expect(bacaPilihan).toBe(1);
    await page.keyboard.press("Escape");
    await page.getByRole("link", { name: "Kembali ke Faktur Pembelian", exact: true }).click();
    await page.getByRole("textbox", { name: "Cari dokumen", exact: true }).fill(drafManual.nomor);
    await tombol(page, "Aksi " + drafManual.nomor).click();
    await page.getByRole("menuitem", { name: "Ubah", exact: true }).click();
    await sumber.click();
    await page.getByRole("option", { name: "Dari PO", exact: true }).click();
    await pilihPO.click();
    await expect(page.getByRole("option", { name: poPertama.nomor, exact: true })).toBeVisible();
    expect(bacaPilihan).toBe(1);
  } finally {
    tahanPilihan.resolve();
    tahanBarang.resolve();
  }
});
