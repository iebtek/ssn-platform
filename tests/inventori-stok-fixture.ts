import { expect, type Locator, type Page } from "@playwright/test";

export async function cariBarangStok(page: Page, nama: string) {
  const tabel = page.getByRole("table", { name: "Inventori Stok", exact: true });
  await expect(tabel).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Memuat dokumen…" })).toHaveCount(0);
  await cariBarang(page.getByRole("textbox", { name: "Cari barang", exact: true }), nama);
  await expect(tabel.getByRole("row").filter({ hasText: nama })).toBeVisible();
}

export async function cariBarang(isian: Locator, nama: string) {
  // Ketikan asli memperbarui state input terkontrol WebKit, termasuk saat fokus dipulihkan dari dialog.
  await isian.pressSequentially(nama);
  await expect(isian).toHaveValue(nama);
}

export async function bukaDokumenStok(
  page: Page, tautan: Locator,
  jenis: "faktur" | "opname" | "terbuang", id: string, nomor: string,
) {
  const view = jenis === "faktur" ? "ck_faktur_baris" : "ck_stok_" + jenis + "_baris";
  const [baris] = await Promise.all([
    page.waitForResponse((respons) => {
      const url = new URL(respons.url());
      return url.pathname === "/rest/v1/" + view && url.searchParams.get(jenis + "_id") === "eq." + id;
    }),
    tautan.click(),
  ]);
  expect(baris.ok()).toBe(true);
  if (jenis === "faktur") {
    // Baris Faktur sudah tiba; detail juga menunggu informasi bahan dan pemasok.
    await expect(page.locator("[data-kepala-detail]")).toContainText(nomor, { timeout: 20_000 });
  }
  await expect(page.getByLabel("Nomor dokumen")).toHaveValue(nomor);
}

export async function bukaDetailStok(page: Page, pemicu: Locator, id: string) {
  const tujuan = "/central-kitchen/inventori-stok/?stok=" + id;
  const [kartu] = await Promise.all([
    page.waitForResponse((respons) => {
      const url = new URL(respons.url());
      return url.pathname === "/rest/v1/ck_kartu_stok" && url.searchParams.get("item_id") === "eq." + id;
    }),
    pemicu.click(),
  ]);
  expect(kartu.ok()).toBe(true);
  await expect(page).toHaveURL(tujuan);
  await expect(page.getByRole("heading", { name: "Detail Stok", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pergerakan Stok", exact: true })).toBeVisible();
}

export async function kembaliKeDetailStok(page: Page, id: string) {
  const kembali = page.getByRole("link", { name: "Kembali ke Detail Stok", exact: true });
  await expect(kembali).toHaveAttribute("href", "/central-kitchen/inventori-stok/?stok=" + id);
  await bukaDetailStok(page, kembali, id);
}
