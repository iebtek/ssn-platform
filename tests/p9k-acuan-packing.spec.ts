import { klikAksiBilah } from "./bilah-aksi";
import { acuanContohUntukTes } from "./p11c-contoh-fixture";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const alamat = "/central-kitchen/acuan-packing/";
const namaAwal = "[Contoh] Botol 150 ml";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function bukti(page: Page, info: TestInfo, layar: string) {
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (process.env.P9K_GAMBAR && info.project.name.startsWith("chromium")) {
    await page.screenshot({
      path: `docs/modul/produksi-ck/qa-screenshot/p9k/${layar}-${lebar}.png`,
      animations: "disabled", scale: "css",
    });
  }
}

async function isiPacking(page: Page, nama: string, satuan: string) {
  await page.getByLabel("Nama packing", { exact: true }).fill(nama);
  await page.getByRole("combobox", { name: "Satuan kemasan" }).click();
  await page.getByRole("option", { name: satuan, exact: true }).click();
  await tombol(page, "Atur Bahan").click();
  const dialog = page.getByRole("dialog", { name: "Atur Bahan" });
  await dialog.getByRole("searchbox", { name: "Cari barang" }).fill("Segel Botol");
  await dialog.getByRole("checkbox", { name: "[Contoh] Segel Botol", exact: true }).check();
  await tombol(page, "Terapkan").click();
  await tombol(page, "Simpan").click();
  await expect(page.getByText("Acuan Packing berhasil disimpan.", { exact: true })).toBeVisible();
}

test.describe("Inventory", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

  test("membuat dan mengubah packing serta satuan dengan Hapus acuan tersembunyi", async ({ page }, info) => {
    await acuanContohUntukTes(page);
    await page.goto(alamat);
    await expect(tombol(page, "Ubah " + namaAwal)).toBeVisible();
    await bukti(page, info, "inventory-daftar");
    await tombol(page, "Tambah Acuan Packing").click();
    const satuan = page.getByRole("combobox", { name: "Satuan kemasan" });
    await satuan.click();
    await page.getByRole("option", { name: "Atur satuan…", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Atur Satuan" });
    await dialog.getByLabel("Nama satuan baru").fill("kotak uji");
    await dialog.getByRole("button", { name: "Tambah", exact: true }).click();
    await dialog.getByRole("button", { name: "Ubah kotak uji", exact: true }).click();
    await dialog.getByLabel("Nama satuan", { exact: true }).fill("wadah uji");
    await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(dialog.getByRole("cell", { name: "wadah uji", exact: true })).toBeVisible();
    await tombol(page, "Selesai").click();
    await isiPacking(page, "[Contoh] Packing Inventory", "wadah uji");

    await tombol(page, "Ubah [Contoh] Packing Inventory").click();
    const aksi = page.getByLabel("Aksi acuan");
    await expect(aksi.locator("button[data-aksi]")).toHaveText(["Batal", "Simpan"]);
    await expect(page.getByRole("switch", { name: "Produk atau packing aktif" })).toHaveCount(0);
    await bukti(page, info, "inventory-ubah");
    await page.getByLabel("Nama packing", { exact: true }).fill("[Contoh] Packing Diubah");
    await page.getByLabel("Jumlah [Contoh] Segel Botol", { exact: true }).fill("2");
    await tombol(page, "Simpan").click();
    await expect(page.getByText("Acuan Packing berhasil disimpan.", { exact: true })).toBeVisible();
    await tombol(page, "Lihat [Contoh] Packing Diubah").click();
    await expect(aksi.locator("button[data-aksi]")).toHaveText(["Cetak", "Ubah"]);
    await expect(page.getByRole("table", { name: "Komposisi" }).getByRole("cell", { name: "2", exact: true })).toBeVisible();
    await bukti(page, info, "inventory-lihat");
  });
});

for (const peran of ["owner", "manager"] as const) {
  test.describe(peran === "owner" ? "Owner" : "Manager", () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran)) });

    test("membuat, membuka cetakan, dan menghapus packing yang belum dipakai dari mode Ubah", async ({ page }) => {
      const nama = "[Contoh] Packing Belum Dipakai";
      await acuanContohUntukTes(page);
      await page.goto(alamat);
      await tombol(page, "Tambah Acuan Packing").click();
      await isiPacking(page, nama, "pack");
      await tombol(page, "Lihat " + nama).click();
      const aksi = page.getByLabel("Aksi acuan");
      await expect(aksi.locator("button[data-aksi]")).toHaveText(["Hapus", "Cetak", "Ubah"]);
      await tombol(page, "Cetak").click();
      await expect(page.getByRole("heading", { name: "Acuan Packing · " + nama, exact: true })).toBeVisible();
      await page.getByRole("link", { name: "Kembali ke Acuan Packing", exact: true }).click();
      await tombol(page, "Ubah").click();
      await expect(aksi.locator("button[data-aksi]")).toHaveText(["Hapus", "Batal", "Simpan"]);
      await klikAksiBilah(page, "Hapus");
      await tombol(page, "Hapus Acuan Packing").click();
      await expect(page.getByText("Acuan Packing berhasil dihapus.", { exact: true })).toBeVisible();
      await expect(tombol(page, "Lihat " + nama)).toHaveCount(0);
    });
  });
}
