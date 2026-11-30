import { fixtureStatusLog } from "./fixture-produksi-db";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { auditAksesibilitas } from "./audit-aksesibilitas";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

async function bukti(page: Page, info: TestInfo, nama: string) {
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  const popup = page.getByRole("dialog", { name: "Status", exact: true });
  const kotak = (await popup.boundingBox())!;
  expect(kotak.x).toBeGreaterThanOrEqual(0);
  expect(kotak.x + kotak.width).toBeLessThanOrEqual(lebar);
  if (process.env.P8G1_GAMBAR && info.project.name.startsWith("chromium")) {
    await page.screenshot({ path: `docs/modul/produksi-ck/qa-screenshot/p8g1/${nama}-${lebar}.png`,
      animations: "disabled", scale: "css" });
  }
}

test("Purchase Order · lencana, jumlah per status dan hapus filter", async ({ page }, info) => {
  const status = [["Draf", 2], ["Menunggu", 5], ["Diproses", 2], ["Diterima", 14], ["Void", 1]] as const;
  const daftar = status.flatMap(([nilai, jumlah], grup) => Array.from({ length: jumlah }, (_, i) => ({
    id: `contoh-${grup}-${i}`, nomor: `[C#1] PO-${grup}-${i}`, status: nilai, tanggal: "2026-11-29",
    dibuat_pada: "2026-11-29T05:00:00Z", supplier_id: "supplier-contoh", total: 0,
  })));
  const sumber = {
    ck_purchase_order: daftar,
    ck_supplier: [{ id: "supplier-contoh", nama: "[C#1] Supplier Contoh", status: "aktif" }],
    ck_bahan: [],
    ck_kategori: [],
    ck_bahan_satuan: [],
  };
  await page.route(/\/rest\/v1\/ck_(purchase_order|supplier|bahan|kategori|bahan_satuan)\?/, (route) => {
    const nama = new URL(route.request().url()).pathname.split("/").at(-1) as keyof typeof sumber;
    return route.fulfill({ json: sumber[nama] });
  });
  await page.goto("/central-kitchen/purchase-order/");
  const tabel = page.getByRole("table", { name: "Purchase Order" });
  await expect(tabel.getByRole("row")).toHaveCount(25);
  await page.getByRole("button", { name: "Filter Status", exact: true }).click();
  const popup = page.getByRole("dialog", { name: "Status", exact: true });
  const opsi = (name: string) => popup.getByRole("option", { name, exact: true });
  await expect(opsi("Hapus filter")).toHaveCount(0);
  for (const [nilai, jumlah] of status) {
    const item = opsi(nilai);
    await expect(item).toHaveAttribute("aria-checked", "false");
    await expect(item.locator("[data-status-count]")).toHaveText(String(jumlah));
    const lencana = item.locator("span.rounded-full");
    await expect(lencana.locator("svg")).toHaveCount(1);
    const kelasTabel = await tabel.getByText(nilai, { exact: true }).first().getAttribute("class");
    await expect(lencana).toHaveAttribute("class", kelasTabel!);
  }
  await opsi("Draf").click();
  await expect(page.getByRole("button", { name: "Filter Status 1 dipilih", exact: true })).toBeVisible();
  await opsi("Menunggu").click();
  await expect(opsi("Draf")).toHaveAttribute("aria-checked", "true");
  await expect(opsi("Menunggu")).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("button", { name: "Filter Status 2 dipilih", exact: true })).toContainText("2 dipilih");
  await expect(tabel.getByRole("row")).toHaveCount(8);
  await expect(opsi("Diterima").locator("[data-status-count]")).toHaveText("14");
  await opsi("Draf").hover();
  await bukti(page, info, "purchase-order");
  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();
  const { violations } = await auditAksesibilitas(page);
  expect(violations.filter(({ id }) => id === "label-content-name-mismatch")).toEqual([]);
  await page.getByRole("button", { name: "Filter Status 2 dipilih", exact: true }).click();
  await opsi("Hapus filter").click();
  await expect(tabel.getByRole("row")).toHaveCount(25);
  await expect(opsi("Draf")).toHaveAttribute("aria-checked", "false");
  await expect(opsi("Hapus filter")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();
});

test("Log Produksi · status tahap memakai ikon yang sama dengan tabel", async ({ page }, info) => {
  const uji = await fixtureStatusLog();
  await page.goto("/central-kitchen/log-produksi/");
  await page.getByRole("textbox", { name: "Cari nomor atau produk" }).fill(uji.namaSub);
  const tabel = page.getByRole("table", { name: "Log Produksi" });
  const baris = tabel.locator("tbody").getByRole("row");
  const barisSelesai = baris.filter({ has: page.getByRole("cell", { name: uji.nomorSelesai, exact: true }) });
  const barisVoid = baris.filter({ has: page.getByRole("cell", { name: uji.nomorVoid, exact: true }) });
  await expect(barisSelesai.getByText("Selesai", { exact: true })).toBeVisible();
  await expect(barisVoid.getByText("Void", { exact: true })).toBeVisible();
  await expect(baris).toHaveCount(2);
  await page.getByRole("button", { name: "Filter Status", exact: true }).click();
  const popup = page.getByRole("dialog", { name: "Status", exact: true });
  for (const nilai of ["Belum dicatat", "Dimasak", "Dipacking", "Selesai", "Void"]) {
    await expect(popup.getByRole("option", { name: nilai, exact: true }).locator("span.rounded-full svg")).toHaveCount(1);
  }
  const ikonSelesai = barisSelesai.getByText("Selesai", { exact: true }).locator("svg.lucide-circle-check");
  await expect(ikonSelesai).toHaveCount(1);
  await expect(popup.getByRole("option", { name: "Selesai", exact: true }).locator("svg.lucide-circle-check")).toHaveCount(1);
  await popup.getByRole("option", { name: "Selesai", exact: true }).click();
  await expect(barisSelesai.getByText("Selesai", { exact: true })).toBeVisible();
  await expect(barisVoid).toHaveCount(0);
  await expect(baris).toHaveCount(1);
  await bukti(page, info, "log-produksi");
});

test("Inventori Stok · nama tombol memuat lencana status tunggal", async ({ page }) => {
  const bahan = { id: "contoh", nama: "[C#1] Bahan Contoh", sku: "CONTOH", status: "aktif", monitor: true, min_stok: 10 };
  const sumber = {
    ck_bahan: [bahan],
    ck_bahan_satuan: [{ bahan_id: bahan.id, satuan: "g", urutan: 1, konversi_ke_dasar: 1, status: "aktif" }],
    ck_produk: [],
    ck_kategori: [],
    ck_daftar_stok: [{ item_id: bahan.id, saldo: 0 }],
  };
  await page.route(/\/rest\/v1\/ck_(bahan|bahan_satuan|produk|kategori|daftar_stok)\?/, (route) => {
    const nama = new URL(route.request().url()).pathname.split("/").at(-1) as keyof typeof sumber;
    return route.fulfill({ json: sumber[nama] });
  });
  await page.route("**/rest/v1/rpc/ck_rekap_stok", (route) => route.fulfill({ json: [] }));
  await page.goto("/central-kitchen/inventori-stok/");
  await expect(page.getByRole("row").filter({ hasText: bahan.nama })).toContainText("Menipis");
  await page.getByRole("button", { name: "Filter Status", exact: true }).click();
  await page.getByRole("option", { name: "Menipis", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Filter Status Menipis", exact: true })).toBeVisible();
  const { violations } = await auditAksesibilitas(page);
  expect(violations.filter(({ id }) => id === "label-content-name-mismatch")).toEqual([]);
});
