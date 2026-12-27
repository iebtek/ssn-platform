import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { tanpaPengecualianSnara } from "./audit-aksesibilitas";
import { test, expect, type Page } from "@playwright/test";
import { cariDataInduk } from "./data-induk-fixture";
import { storagePeran } from "./local-auth.mjs";

const excel = createRequire(process.cwd() + "/apps/web/package.json")("xlsx");
test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(10000);
});
const base = "/central-kitchen/";
const btn = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const row = (page: Page, nama: string) =>
  page.getByRole("row").filter({ has: page.getByRole("cell").filter({ has: page.getByText(nama, { exact: true }) }) });
async function simpanSupplier(page: Page, nama: string, kota?: string) {
  const daftar = page.waitForResponse(async (respons) => {
    if (respons.request().method() !== "GET" || !respons.ok() ||
      new URL(respons.url()).pathname !== "/rest/v1/ck_supplier") return false;
    const rows: { nama: string; kota?: string }[] = await respons.json();
    return rows.some((r) => r.nama === nama && (kota === undefined || r.kota === kota));
  });
  await Promise.all([daftar, btn(page, "Simpan").click()]);
  await expect(page.getByRole("status").filter({ hasText: "Supplier tersimpan." })).toBeVisible();
}
async function aksi(page: Page, nama: string, pilihan: string) {
  await btn(page, pilihan + " " + nama).click();
}
async function filter(page: Page, nama: string, pilihan: string) {
  await btn(page, "Filter " + nama).click();
  await page.getByRole("option", { name: pilihan, exact: true }).click();
  await page.keyboard.press("Escape");
}
async function cek(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  // Tunggu warna tombol stabil setelah data selesai dimuat.
  await page.evaluate(async () => {
    const transitions = document.getAnimations().filter((animation) => animation instanceof CSSTransition);
    await Promise.allSettled(transitions.map((animation) => animation.finished));
  });
  const violations = await new AxeBuilder({ page }).analyze();
  expect((await tanpaPengecualianSnara(page, violations.violations)).map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])])).toEqual(
    [],
  );

}
test.describe("Owner", () => {
    test.use({ storageState: async ({}, lanjut) => lanjut(await storagePeran("owner")) });
    test("P3 · daftar, buat, ubah dan hapus", async ({ page }) => {
      const kode = "P3-" + randomUUID().slice(0, 8),
        nama = "Tepung " + kode,
        supplier = "Supplier " + kode;
      await page.goto(base + "supplier/");

      await btn(page, "Buat supplier").click();
      await page.getByLabel("Nama supplier").fill(supplier);
      await btn(page, "Simpan").click();
      await expect(page.locator("section").getByRole("alert")).toContainText("Isi telepon");
      await page.getByLabel("Telepon", { exact: true }).fill("UJI");
      await cek(page);
      await simpanSupplier(page, supplier);
      await cariDataInduk(page, "Supplier", supplier);
      await btn(page, "Buat supplier").click();
      await page.getByLabel("Nama supplier").fill(" " + supplier.toUpperCase() + " ");
      await page.getByLabel("Telepon", { exact: true }).fill("UJI");
      await btn(page, "Simpan").click();
      await expect(page.locator("section").getByRole("alert")).toContainText("sudah dipakai");
      await btn(page, "Batal").click();
      await cariDataInduk(page, "Supplier", supplier);
      await aksi(page, supplier, "Ubah");
      await page.getByRole("link", { name: "Kembali ke Supplier" }).click();
      await expect(page.getByText("Supplier tersimpan.")).toHaveCount(0);
      await cariDataInduk(page, "Supplier", supplier);
      await aksi(page, supplier, "Ubah");
      await page.getByLabel("Kota").fill("Kota Uji");
      await page.getByLabel("Keterangan *").fill("Catatan fiktif");
      await simpanSupplier(page, supplier, "Kota Uji");
      await cariDataInduk(page, "Supplier", supplier);
      await cek(page);
      await aksi(page, supplier, "Hapus");
      await btn(page, "Ya, hapus").click();
      await expect(page.getByRole("status").filter({ hasText: "dihapus" })).toBeVisible();
      await page.goto(base + "bahan-baku/");
      await expect(btn(page, "Import data awal")).toBeVisible();
      await expect(btn(page, "Buat bahan baku")).toBeEnabled({ timeout: 20_000 });
      await btn(page, "Buat bahan baku").click();
      await page.getByLabel("Nama bahan").fill(nama);
      await page.getByLabel("SKU bahan").fill(kode);
      const kategori = page.getByRole("combobox", { name: "Kategori", exact: true });
      await kategori.click();
      await page.getByRole("option", { name: "Atur kategori…", exact: true }).click();
      const atur = page.getByRole("dialog", { name: "Atur Kategori" });
      await atur.getByRole("textbox", { name: "Nama kategori baru" }).fill("Kategori " + kode);
      await atur.getByRole("button", { name: "Tambah", exact: true }).click();
      await expect(atur.getByText("Kategori " + kode, { exact: true })).toBeVisible();
      await atur.getByRole("button", { name: "Selesai", exact: true }).click();
      await expect(atur).toBeHidden();
      await kategori.click();
      await page.getByRole("option", { name: "Kategori " + kode, exact: true }).click();
      await page.getByLabel("Nama satuan").fill("g");
      await page.getByLabel("Nama bahan").fill("X".repeat(31));
      await expect(page.getByText("31/30 · Nama lebih dari 30 karakter")).toBeVisible();
      await btn(page, "Simpan").click();
      await expect(page.locator("section").getByRole("alert")).toContainText("Nama lebih dari 30 karakter");
      await page.getByLabel("Nama bahan").fill(nama);
      await page.getByLabel("SKU bahan").fill("");
      await btn(page, "Simpan").click();
      await expect(page.locator("section").getByRole("alert")).toContainText("SKU bahan wajib");
      await page.getByLabel("SKU bahan").fill(kode);
      await page.getByLabel("SKU satuan").fill(kode);
      await btn(page, "Simpan").click();
      await expect(page.locator("section").getByRole("alert")).toContainText(nama);
      await page.getByLabel("SKU satuan").fill("");
      await page.getByLabel("Harga beli").pressSequentially("111213");
      await expect(page.getByLabel("Harga beli")).toHaveValue("Rp111.213");
      await btn(page, "Tambah satuan").click();
      const pak = page.getByRole("row", { name: "Satuan 2" });
      await pak.getByLabel("Nama satuan").fill("pak");
      await pak.getByLabel("Konversi ke g").fill("1250,5");
      await expect(pak.getByLabel("Konversi ke g")).toHaveValue("1.250,5");
      await pak.getByLabel("SKU satuan").fill(kode + "-PAK");
      await page.getByRole("switch", { name: "Monitor" }).click();
      await page.getByLabel("Stok minimum (g)").fill("10000");
      await btn(page, "Atur frekuensi").click();
      await btn(page, "Terapkan").click();
      await cek(page);
      await btn(page, "Simpan").click();
      await expect(page.getByRole("status").filter({ hasText: "Bahan baku tersimpan." })).toBeVisible();
      await cariDataInduk(page, "Bahan Baku", nama);
      await aksi(page, nama, "Ubah");
      // Form Ubah memuat harga dan satuan secara asinkron.
      await page.getByRole("table", { name: "Satuan bahan", exact: true }).waitFor();
      await expect(page.getByLabel("SKU satuan").first()).toHaveValue("");
      await expect(page.getByLabel("Nama satuan").first()).toBeDisabled();
      await expect(page.getByLabel("Stok minimum (g)")).toHaveValue("10.000");
      await expect(page.getByLabel("Harga beli").first()).toHaveValue("Rp111.213");
      await expect(page.getByText("Setiap 1 minggu pada Senin.")).toBeVisible();
      await page.getByRole("switch", { name: "Status", exact: true }).click();
      await btn(page, "Simpan").click();
      await expect(page.getByRole("searchbox")).toBeVisible();
      await filter(page, "Status", "Nonaktif");
      await filter(page, "Kategori", "Kategori " + kode);
      await expect(row(page, nama)).toBeVisible();
      await cek(page);
      await aksi(page, nama, "Hapus");
      await btn(page, "Ya, hapus").click();
      await expect(page.getByRole("status").filter({ hasText: "dihapus" })).toBeVisible();
    });

    test("P3 · laporan impor, ulang dan pemakaian PO", async ({ page }) => {
      const unik = randomUUID().slice(0, 8);
      const sumber = JSON.parse(await readFile("packages/domain/fixtures/impor/contoh.json", "utf8"));
      sumber.bahan[2][1] = "U-" + unik;
      sumber.bahan[2][2] = "Butir " + unik;
      sumber.bahan[4][2] = "BUTIR " + unik;
      sumber.bahan[3][2] = "Serbuk " + unik;
      for (const r of sumber.produk.slice(2))
        if (r[2])
          r[2] = r[2].replace("Pangan Uji", "Pangan " + unik).replace("Tanpa Awalan", "Barang " + unik);
      const volume = test.info().project.name === "chromium-1280";
      const tambahanSupplier: string[] = [];
      if (volume) {
        const bahan = Array.from({ length: 120 }, (_, i) => [
          "Kering Uji",
          i < 73 ? unik + "-" + i : "",
          "Gandum " + unik + " " + i,
          "g",
          i < 118 ? 3 : "",
        ]);
        sumber.bahan.splice(6, 0, ...bahan);
        for (let i = 0; i < 49; i++) {
          const produk = [...sumber.produk[3]];
          produk[2] = "Olahan " + unik + " " + i;
          sumber.produk.push(produk);
        }
        for (let i = 0; i < 27; i++) tambahanSupplier.push("Mitra " + unik + " " + i + ",Contoh");
      }
      const jumlah = volume ? 202 : 6;
      const wb = excel.utils.book_new();
      for (const [tab, rows] of [
        ["Stock Master-CK", sumber.bahan],
        ["HPP Database", sumber.produk],
      ])
        excel.utils.book_append_sheet(wb, excel.utils.aoa_to_sheet(rows), tab);
      const xlsx = {
        name: "fiktif.xlsx",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        buffer: excel.write(wb, { type: "buffer", bookType: "xlsx" }),
      };
      const nama = "Toko " + unik,
        csv = {
          name: "fiktif.csv",
          mimeType: "text/csv",
          buffer: Buffer.from("Nama,Keterangan\n" + nama + ",Contoh\n" + tambahanSupplier.join("\n")),
        };
      await page.goto(base + "bahan-baku/");

      for (const ulang of [false, true]) {
        await btn(page, "Import data awal").click();
        const dialog = page.getByRole("dialog");
        await expect(dialog.getByText("Belum ada berkas", { exact: true })).toHaveCount(2);
        for (const [label, file] of [
          ["Berkas stok (.xlsx)", xlsx],
          ["Berkas supplier (.csv)", csv],
        ] as const) {
          const memilih = page.waitForEvent("filechooser");
          await dialog.getByRole("button", { name: "Pilih berkas " + label, exact: true }).press("Enter");
          await (await memilih).setFiles(file);
          await expect(dialog.getByText(file.name, { exact: true })).toBeVisible();
        }
        const periksa = btn(page, "Periksa berkas");
        const pemeriksaan = periksa.click();
        await pemeriksaan;
        await expect(dialog.getByRole("status")).toHaveText(
          volume ? "122 bahan · 52 produk · 28 supplier" : "2 bahan · 3 produk · 1 supplier",
        );
        await dialog.locator("summary").click();
        await expect(dialog.getByText(/Nama kembar/).first()).toBeVisible();
        if (!ulang) await cek(page);
        await btn(page, "Konfirmasi import").click();
        await expect(dialog.getByRole("status")).toContainText(
          ulang
            ? "Dibuat 0 · Diperbarui 0 · Dilewati " + jumlah
            : "Dibuat " + jumlah + " · Diperbarui 0 · Dilewati 0",
        );
        await page.keyboard.press("Escape");
      }
      if (volume) {
        await page.getByRole("searchbox").fill("Gandum " + unik);
        await expect(page.getByRole("table", { name: "Bahan Baku" })).not.toHaveAttribute("aria-busy", "true", { timeout: 30_000 });
        await expect(page.getByText("1 dari 5")).toBeVisible();
        await btn(page, "Halaman berikutnya").click();
        await expect(page.getByText("2 dari 5")).toBeVisible();
      }
      // Siapkan satu PO draf melalui API lokal dengan sesi browser yang sama.
      const lokal = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!);
      expect(lokal.hostname).toBe("127.0.0.1");
      await page.route(
        "**/rest/v1/ck_supplier?**",
        async (route) => {
          const hasil = await route.fetch();
          const supplier = new URL("/rest/v1/ck_supplier", lokal.origin);
          supplier.searchParams.set("select", "id");
          supplier.searchParams.set("nama", "eq." + nama);
          const pencarian = await route.fetch({ url: supplier.href });
          expect(pencarian.ok()).toBe(true);
          const [s] = await pencarian.json();
          expect(s?.id).toBeTruthy();
          const bahan = await route.fetch({
            url: lokal.origin + "/rest/v1/ck_bahan?select=id&sku=eq.U-" + unik,
          });
          const id = (await bahan.json())[0].id;
          const draft = await route.fetch({
            url: lokal.origin + "/rest/v1/rpc/ck_simpan_po",
            method: "POST",
            postData: {
              data: {
                supplier_id: s.id,
                tanggal: "2026-11-27",
                draf: true,
                baris: [{ bahan_id: id, satuan: "g", qty: 1, harga_satuan: 2 }],
              },
            },
          });
          expect(draft.ok()).toBe(true);
          await route.fulfill({ response: hasil });
        },
        { times: 1 },
      );
      await page.goto(base + "supplier/");
      await page.getByLabel("Cari", { exact: true }).fill(nama);
      await aksi(page, nama, "Ubah");
      await btn(page, "Simpan").click();
      await expect(page.locator("section").getByRole("alert")).toContainText("Isi telepon");
      await btn(page, "Batal").click();
      await page.getByLabel("Cari", { exact: true }).fill(nama);
      await aksi(page, nama, "Hapus");
      await btn(page, "Ya, hapus").click();
      await expect(page.getByRole("alertdialog").getByRole("link", { name: "Buka" })).toHaveAttribute(
        "href",
        /purchase-order/,
      );
      await page.goto(base + "bahan-baku/");
      const bahan = await cariDataInduk(page, "Bahan Baku", "Butir " + unik);
      await bahan.getByRole("button", { name: "Hapus Butir " + unik, exact: true }).click();
      await btn(page, "Ya, hapus").click();
      await expect(page.getByRole("alertdialog").getByRole("link", { name: "Buka" })).toHaveAttribute(
        "href",
        /purchase-order/,
      );
    });
});

test.describe("Inventory dengan izin harga ditolak", () => {
    test.use({ storageState: async ({}, lanjut) => lanjut(await storagePeran("inventory")) });
    test("P3 · permintaan data dan isian mengikuti izin harga", async ({ page }) => {
      await page.goto(base + "bahan-baku/");
      // Periksa isi respons ketika izin harga dinonaktifkan pada sesi CK.
      await page.route("**/rpc/boleh_lihat_harga", (route) =>
        route.fulfill({ contentType: "application/json", body: "false" }),
      );
      const jawaban = ["ck_bahan", "ck_bahan_satuan"].map((v) =>
        page.waitForResponse((r) => r.url().includes("/" + v + "?")),
      );
      await page.reload();
      for (const r of await Promise.all(jawaban)) {
        expect(await r.text()).not.toMatch(/"harga_(beli|modal|modal_awal)"/);
        expect(new URL(r.url()).searchParams.get("select")).not.toMatch(/harga|\*/);
      }
      await btn(page, "Buat bahan baku").click();
      await expect(page.getByLabel("Harga beli")).toHaveCount(0);
      await page.getByRole("button", { name: /Cari menu/ }).click();
      await page.getByPlaceholder("Cari menu…").fill("Contoh");
      await expect(page.getByText("Menu tidak ditemukan.")).toBeVisible();
    });
  });

test.describe("batas nama pada impor dan form", () => {
  test.use({ storageState: async ({}, lanjut) => lanjut(await storagePeran("owner")) });

  test("P3 · laporan impor lanjutan menautkan nama panjang ke baris sumber", async ({ page }) => {
      const sumber = JSON.parse(await readFile("packages/domain/fixtures/impor/contoh.json", "utf8"));
      const bahanPanjang = "Bahan fiktif " + "A".repeat(20);
      const produkPanjang = "Produk fiktif " + "P".repeat(20);
      sumber.bahan[2][2] = bahanPanjang;
      sumber.produk.push(sumber.produk[3].map((nilai: unknown, i: number) => i === 2 ? produkPanjang : nilai));
      const wb = excel.utils.book_new();
      excel.utils.book_append_sheet(wb, excel.utils.aoa_to_sheet(sumber.bahan), "Stock Master-CK");
      excel.utils.book_append_sheet(wb, excel.utils.aoa_to_sheet(sumber.produk), "HPP Database");
      // Impor awal boleh menerima nama lama yang panjang. Tetapkan respons impor lanjutan
      // supaya laporan UI tidak bergantung pada apakah tes lain sudah mengisi stok dan produk.
      await page.route("**/rest/v1/rpc/ck_periksa_nama_impor", async (route) => {
        const { data } = route.request().postDataJSON();
        expect(data.bahan).toEqual(expect.arrayContaining([expect.objectContaining({ nama: bahanPanjang })]));
        expect(data.produk).toEqual(expect.arrayContaining([expect.objectContaining({ nama: produkPanjang })]));
        await route.fulfill({ json: { bahan: [bahanPanjang], produk: [produkPanjang] } });
      });
      await page.goto(base + "bahan-baku/");

      await btn(page, "Import data awal").click();
      const dialog = page.getByRole("dialog");
      await dialog.locator('input[type="file"][aria-label="Berkas stok (.xlsx)"]').setInputFiles({
        name: "nama-panjang.xlsx",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        buffer: excel.write(wb, { type: "buffer", bookType: "xlsx" }),
      });
      await dialog.locator('input[type="file"][aria-label="Berkas supplier (.csv)"]').setInputFiles({
        name: "fiktif.csv",
        mimeType: "text/csv",
        buffer: Buffer.from("Nama,Keterangan\n"),
      });
      await btn(page, "Periksa berkas").click();
      await expect(dialog.getByRole("alert")).toContainText("Nama lebih dari 30 karakter");
      await expect(dialog.getByText("bahan · baris 3 · " + bahanPanjang + " · Nama lebih dari 30 karakter")).toBeVisible();
      await expect(dialog.getByText("produk · baris " + sumber.produk.length + " · " + produkPanjang + " · Nama lebih dari 30 karakter")).toBeVisible();
      await expect(btn(page, "Konfirmasi import")).toBeDisabled();
      await cek(page);
    });

  test("P3 · nama lama 36 karakter bisa disimpan tanpa diubah", async ({ page }) => {
    const nama = "L".repeat(36);
    const id = "bahan-nama-lama";
    await page.route("**/rest/v1/ck_*", (route) => {
      const view = new URL(route.request().url()).pathname.split("/").pop();
      const rows = {
        ck_bahan: [{ id, nama, sku: "CK-LAMA", status: "aktif", min_stok: 0 }],
        ck_bahan_satuan: [{ bahan_id: id, satuan: "gram", konversi_ke_dasar: 1, urutan: 1, status: "aktif" }],
      };
      return route.fulfill({ json: rows[view as keyof typeof rows] ?? [] });
    });
    await page.route("**/rpc/ck_simpan_bahan", (route) => {
      expect(route.request().postDataJSON().data.nama).toBe(nama);
      return route.fulfill({ json: id });
    });
    await page.goto(base + "bahan-baku/");
    const selNama = row(page, nama).getByRole("cell").getByText(nama, { exact: true });
    await expect(selNama).toHaveCSS("text-overflow", "ellipsis");
    expect(await selNama.evaluate((el) => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)))
      .toBe(1);
    await expect(selNama).toHaveAttribute("title", nama);
    const sku = row(page, nama).getByRole("cell").first().getByText("CK-LAMA", { exact: true });
    await expect(sku).toBeVisible();
    expect((await sku.boundingBox())!.y).toBeGreaterThan((await selNama.boundingBox())!.y);
    const tabel = page.getByRole("table", { name: "Bahan Baku", exact: true });
    await expect(tabel.getByRole("columnheader", { name: "SKU", exact: true })).toHaveCount(0);
    if (page.viewportSize()?.width === 360) {
      const satuan = tabel.getByRole("columnheader", { name: "Satuan dasar", exact: true });
      const muat = await satuan.evaluate((el) => {
        const teks = document.createRange();
        teks.selectNodeContents(el);
        const aksi = el.parentElement!.lastElementChild!;
        const wadah = el.closest("[data-slot=table-container]")!;
        return teks.getBoundingClientRect().right <= Math.min(aksi.getBoundingClientRect().left, wadah.getBoundingClientRect().right);
      });
      expect(muat).toBe(true);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
    await aksi(page, nama, "Ubah");
    await expect(page.getByText("36/30")).toBeVisible();
    await expect(page.getByLabel("Nama bahan")).toHaveAttribute("aria-invalid", "false");
    await btn(page, "Simpan").click();
    await expect(page.getByRole("status").filter({ hasText: "Bahan baku tersimpan." })).toBeVisible();
  });
});
