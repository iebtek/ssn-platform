import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("P44 · pengaturan Wallet menampilkan satu tabel dan menyimpan ID kategori", async ({ page }, info) => {
  const simpan: unknown[] = [];
  let status = "tersambung";
  async function gambar(nama: string) {
    if (!process.env.P44_GAMBAR || !info.project.name.startsWith("chromium")) return;
    await page.screenshot({ path: `${process.env.P44_GAMBAR}/${nama}-${page.viewportSize()?.width}.png`, animations: "disabled" });
  }
  await page.route("**/rpc/fin_pengaturan_wallet", (route) => route.fulfill({ json: {
    status, ada_token: true, terputus_pada: status === "terputus" ? "2026-12-11T01:00:00Z" : null,
    akun: [{ id: "akun-supplier", nama: "Akun Supplier Uji", diizinkan: true }],
  } }));
  await page.route("**/rpc/fin_ringkasan_wallet", (route) => route.fulfill({ json: { menunggu: 3 } }));
  await page.route("**/rpc/hrd_m2_wallet_pengaturan", (route) => route.fulfill({ json: [
    { outlet: "00", nama: "Central Kitchen", akun: null }, { outlet: "HO", nama: "Head Office", akun: null },
  ] }));
  await page.route("**/rpc/fin_kategori_wallet_pengaturan", (route) => route.fulfill({ json: {
    pilihan: [{ id: "kat-uji", nama: "Kategori Uji" }],
    supplier: [{ id: "supplier-uji", nama: "Supplier Uji", kategori_id: "kategori-hilang", kategori_nama: "Kategori Lama" }],
    transfer: [{ jenis: "kompensasi", kategori_id: null, kategori_nama: "Beban Karyawan" }],
  } }));
  await page.route("**/rpc/fin_simpan_kategori_wallet", (route) => {
    simpan.push(route.request().postDataJSON().data);
    return route.fulfill({ status: 204 });
  });
  await page.goto("/head-office/pengaturan-wallet/");
  await expect(page.getByRole("switch", { name: "Akun Supplier Uji" })).toBeChecked();
  await gambar("wallet-sambungan");
  await page.getByRole("button", { name: "Putuskan", exact: true }).click();
  const dialog = page.getByRole("alertdialog", { name: "Putuskan sambungan Wallet?" });
  await expect(dialog).toBeVisible();
  await gambar("wallet-putuskan");
  await dialog.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(page.getByRole("table")).toHaveCount(1);
  await expect(page.getByText("Tidak ada di Wallet", { exact: true })).toBeVisible();
  await page.getByRole("table", { name: "Kategori per supplier" }).scrollIntoViewIfNeeded();
  await gambar("wallet-kategori-supplier");
  await page.getByRole("button", { name: /^Filter Kategori/ }).click();
  await page.getByRole("option", { name: "Tidak ada di Wallet", exact: true }).click();
  await gambar("wallet-saring");
  await page.keyboard.press("Escape");
  await page.getByRole("combobox", { name: "Kategori Wallet Supplier Uji", exact: true }).click();
  await page.getByRole("option", { name: "Kategori Uji", exact: true }).click();
  await page.getByRole("button", { name: "Simpan", exact: true }).last().click();
  await expect(page.getByText("Pengaturan Wallet tersimpan.", { exact: true })).toBeVisible();
  expect(simpan).toEqual([{ tab: "supplier", perubahan: { "supplier-uji": "kat-uji" } }]);
  await page.getByRole("tab", { name: "Akun transfer karyawan", exact: true }).click();
  await expect(page.getByRole("searchbox", { name: "Cari supplier" })).toHaveCount(0);
  await expect(page.getByRole("table")).toHaveCount(1);
  await expect(page.getByRole("cell", { name: "00 · Central Kitchen" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "HO · Head Office" })).toBeVisible();
  await gambar("wallet-akun-transfer");
  await page.getByRole("tab", { name: "Kategori transfer karyawan", exact: true }).click();
  await expect(page.getByRole("cell", { name: "Biaya admin" })).toBeVisible();
  await gambar("wallet-kategori-transfer");
  status = "terputus";
  await page.reload();
  await expect(page.getByText("3 kiriman tertahan.", { exact: true })).toBeVisible();
  await gambar("wallet-putus");
});
