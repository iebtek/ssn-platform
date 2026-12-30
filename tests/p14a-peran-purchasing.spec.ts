import { periksaAksiBilah } from "./bilah-aksi";
import { lampirkanNotaUji } from "./p14b-nota-fixture";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { alamatUji, hapusAkunSkenario, sesiUji, storagePeran, storageUji } from "./local-auth.mjs";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";

const PO = "/central-kitchen/purchase-order/";
const FAKTUR = "/central-kitchen/faktur-pembelian/";
const BAHAN = "/central-kitchen/bahan-baku/";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const dokumen = (data: { id: string }) => "?id=" + data.id;

async function tangkapan(page: Page, proyek: string, nama: string) {
  if (!process.env.P14A_GAMBAR || !proyek.startsWith("chromium")) return;
  await page.screenshot({
    path: "docs/modul/finance/qa-screenshot/p14a/" + page.viewportSize()!.width + "-" + nama + ".png",
    animations: "disabled",
    scale: "css",
  });
}

test.beforeEach(async ({ page }) => {
  if (process.env.P14A_GAMBAR) await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
});

async function contoh() {
  const kode = randomUUID().slice(0, 6);
  const sesi = await sesiUji("qa-p14a-manager", "manager", true);
  const { rpc, permintaan } = aksesProduksi(sesi.access_token);
  const namaBahan = "Tepung P14a " + kode;
  const namaSupplier = "Pemasok P14a " + kode;
  const [bahan, supplier] = await Promise.all([
    rpc<string>("ck_simpan_bahan", { nama: namaBahan, sku: "P14A-" + kode, satuan: [
      { satuan: "g", konversi_ke_dasar: 1, harga_beli: 12 },
      { satuan: "pak", konversi_ke_dasar: 10, harga_beli: 110 },
    ] }),
    rpc<string>("ck_simpan_supplier", { nama: namaSupplier, telepon: "uji" }),
  ]);
  async function buatPO(draf: boolean) {
    return rpc<{ id: string; nomor: string }>("ck_simpan_po", {
      tanggal: hariProduksi, supplier_id: supplier, draf,
      baris: [{ bahan_id: bahan, satuan: "g", qty: 10, harga_satuan: 12 }],
    });
  }
  return { bahan, namaBahan, supplier, namaSupplier, buatPO, rpc, permintaan };
}

test.describe("Purchasing", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("purchasing")) });

  test("Purchasing membuat, mengubah, menyimpan Final, dan membuka Kirim ke WA PO", async ({ page }, info) => {
    const { namaBahan, namaSupplier, permintaan } = await contoh();
    await page.goto(PO);
    await tombol(page, "Buat dokumen").click();
    await page.getByRole("combobox", { name: "Supplier", exact: true }).click();
    await page.getByRole("option", { name: namaSupplier, exact: true }).click();
    await tombol(page, "Atur Barang").click();
    const pilih = page.getByRole("dialog", { name: "Atur Barang" });
    const cari = pilih.getByLabel("Cari barang");
    await cari.pressSequentially(namaBahan);
    await pilih.getByRole("checkbox", { name: new RegExp(namaBahan) }).check();
    await pilih.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
    await page.getByLabel("Jumlah", { exact: true }).fill("5");
    await tombol(page, "Simpan Draf").click();
    await expect(tombol(page, "Ubah")).toBeVisible();
    await tombol(page, "Ubah").click();
    await page.getByLabel("Jumlah", { exact: true }).fill("10");
    const akhir = page.waitForResponse((r) => r.url().endsWith("/rpc/ck_simpan_po") && r.ok());
    await tombol(page, "Simpan Final").click();
    await tombol(page, "Ya, Simpan").click();
    const hasil = await (await akhir).json() as { id: string; nomor: string };
    await periksaAksiBilah(page, "Void", (item) => expect(item).toBeVisible());
    await expect(tombol(page, "Cetak")).toBeVisible();
    const rekam = await permintaan("ck_purchase_order?select=status,peran_pembuat&id=eq." + hasil.id);
    expect(await rekam.json()).toEqual([{ status: "Menunggu", peran_pembuat: "purchasing" }]);
    await tangkapan(page, info.project.name, "po-purchasing");
    const izin = page.waitForResponse((r) => r.url().endsWith("/rpc/ck_izin_kirim_po") && r.ok());
    await tombol(page, "Kirim ke WA").click();
    await izin;
    await expect(page.getByRole("dialog", { name: "Kirim " + hasil.nomor + " ke WhatsApp" })).toBeVisible();
  });
});

test.describe("Inventory", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

  test("Inventory membaca PO dan harga, serta menyimpan Faktur dari PO tanpa Void", async ({ page }, info) => {
    const { namaBahan, buatPO } = await contoh();
    const draf = await buatPO(true);
    const po = await buatPO(false);
    await page.goto(PO);
    const tabel = page.getByRole("table", { name: "Purchase Order" });
    await tabel.and(page.locator("table:not([aria-busy='true'])")).waitFor();
    await expect(tombol(page, "Buat dokumen")).toHaveCount(0);
    await page.getByRole("textbox", { name: "Cari dokumen" }).pressSequentially(draf.nomor);
    const baris = tabel.getByRole("row").filter({ has: page.getByRole("cell", { name: draf.nomor, exact: true }) });
    await expect(baris).toBeVisible();
    const menu = baris.getByRole("button", { name: "Aksi " + draf.nomor });
    if (await menu.count()) {
      await menu.click();
      await expect(page.getByRole("menuitem")).toHaveText(["Lihat detail"]);
      await page.getByRole("menuitem", { name: "Lihat detail" }).click();
    } else await baris.getByRole("button", { name: "Lihat detail " + draf.nomor }).click();
    await expect(page.locator("[data-kepala-detail]")).toContainText("Draf");
    for (const aksi of ["Ubah", "Simpan Final", "Hapus", "Void", "Kirim ke WA"])
      await expect(tombol(page, aksi)).toHaveCount(0);

    await page.goto(PO + dokumen(po));
    await expect(page.locator("[data-kepala-detail]")).toContainText(po.nomor, { timeout: 20_000 });
    await expect(tombol(page, "Cetak")).toBeVisible();
    await expect(tombol(page, "Void")).toHaveCount(0);
    await expect(tombol(page, "Kirim ke WA")).toHaveCount(0);
    await tangkapan(page, info.project.name, "po-inventory");
    await page.evaluate(() => {
      window.print = () => { document.documentElement.dataset.cetak = "ya"; };
    });
    await tombol(page, "Cetak").click();
    await tombol(page, "Ya, Lanjutkan").click();
    await expect(page.locator("html")).toHaveAttribute("data-cetak", "ya");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".po-cetak")).toContainText(po.nomor);
    await page.emulateMedia({ media: "screen" });
    await tombol(page, "Buat Faktur Pembelian").click();
    await expect(page).toHaveURL((url) => url.pathname === FAKTUR && url.searchParams.get("po") === po.id);
    await expect(page.getByRole("table", { name: "Penerimaan Faktur" }).getByText(namaBahan, { exact: true })).toBeVisible();
    await page.getByLabel("Diterima", { exact: true }).fill("3");
    await expect(page.getByLabel("Harga Beli", { exact: true })).toBeDisabled();
    await expect(page.getByLabel("Harga Beli", { exact: true })).toHaveValue("Rp12");
    await lampirkanNotaUji(page);
    await tombol(page, "Simpan Final").click();
    await tombol(page, "Ya, Simpan").click();
    await expect(page.getByText(/tersimpan\./)).toBeVisible();
    await expect(tombol(page, "Void")).toHaveCount(0);
    await tangkapan(page, info.project.name, "faktur-inventory");
  });

  test("Inventory mengubah data bahan sambil melihat harga beli baca saja", async ({ page }, info) => {
    const { namaBahan, bahan, permintaan } = await contoh();
    await page.goto(BAHAN);
    const tabel = page.getByRole("table", { name: "Bahan Baku" });
    await tabel.and(page.locator("table:not([aria-busy='true'])")).waitFor();
    await page.getByRole("searchbox", { name: "Cari", exact: true }).pressSequentially(namaBahan);
    await tabel.getByRole("row").filter({ hasText: namaBahan }).getByRole("button", { name: "Ubah " + namaBahan }).click();
    await expect(page.getByLabel("Nama bahan")).toHaveValue(namaBahan, { timeout: 20_000 });
    const satuan = page.getByRole("row", { name: "Satuan 2", exact: true });
    await expect(satuan).toContainText("Rp110");
    await expect(page.getByRole("textbox", { name: "Harga beli", exact: true })).toHaveCount(0);
    await expect(satuan.getByRole("button", { name: "Hapus satuan 2" })).toHaveCount(0);
    if (process.env.P14A_GAMBAR) {
      await satuan.getByText("Rp110", { exact: true }).evaluate((el) => {
        el.scrollIntoView({ block: "center", inline: "nearest" });
        const tabel = el.closest<HTMLElement>('[data-slot="table-container"]');
        const sel = el.closest("td");
        const kolomBeku = el.closest("tr")?.cells[0];
        if (tabel && sel && kolomBeku && tabel.scrollWidth > tabel.clientWidth) {
          tabel.scrollLeft += sel.getBoundingClientRect().left - kolomBeku.getBoundingClientRect().right;
        }
      });
    }
    await tangkapan(page, info.project.name, "harga-beli-inventory");
    await page.getByLabel("Nama bahan").fill(namaBahan + " Uji");
    await tombol(page, "Simpan").click();
    await expect(page.getByText("Bahan baku tersimpan.", { exact: true })).toBeVisible();
    const hasil = await permintaan("ck_bahan_satuan?select=harga_beli&bahan_id=eq." + bahan + "&satuan=eq.pak");
    expect(await hasil.json()).toEqual([{ harga_beli: 110 }]);
  });
});

test.describe("Owner", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("Owner bisa mengundang Purchasing dan akun itu dapat membuka CK", async ({ page, browser }, info) => {
    const alias = "qa-" + randomUUID().slice(0, 8);
    const alamat = alamatUji(alias);
    try {
      await page.goto("/head-office/pengguna/");
      await expect(page).toHaveURL(/\/head-office\/data-karyawan\/$/);
      await tombol(page, "Undang pengelola").click();
      const dialog = page.getByRole("dialog");
      await dialog.getByLabel("Alamat akun Google").fill(alamat);
      await dialog.getByRole("combobox", { name: "Peran" }).click();
      await page.getByRole("option", { name: "Purchasing", exact: true }).click();
      await dialog.getByRole("button", { name: "Undang pengelola", exact: true }).click();
      await page.getByRole("textbox", { name: "Cari nama atau ID" }).fill(alamat);
      const tabel = page.getByRole("table", { name: "Data Karyawan", exact: true });
      const akunBaru = tabel.getByRole("row").filter({ hasText: "Akun pengelola" });
      await expect(akunBaru).toHaveCount(1);
      await expect(akunBaru).toContainText("Purchasing");
      await expect(akunBaru.getByText(alamat, { exact: true })).toBeVisible();
      await expect(akunBaru.getByRole("button", { name: "Aksi " + alamat, exact: true })).toBeVisible();
      const akun = await sesiUji(alias, "purchasing");
      const context = await browser.newContext({ ...info.project.use, storageState: storageUji(akun) });
      try {
        const pengguna = await context.newPage();
        await pengguna.goto(PO);
        await expect(tombol(pengguna, "Buat dokumen")).toBeEnabled();
        await pengguna.goto("/head-office/pengguna/");
        await expect(pengguna.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
      } finally {
        await context.close();
      }
    } finally {
      hapusAkunSkenario(alias);
    }
  });
});
