import { expect, test } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, lanjut) => lanjut(await storagePeran("owner")) });
const nama = "[C#1] Bahan untuk uji teks panjang";
const satuan = "Dus (1.000pcs)";

for (const tema of ["terang", "gelap"]) {
  test("Putaran C · isian PO, status, dan paging detail · " + tema, async ({ page }, info) => {
    const tanggal = "2026-11-27";
    const bahan = Array.from({ length: 11 }, (_, i) => ({
      id: "b" + i, nama: nama + " " + i, sku: "C1-" + i, status: "aktif",
    }));
    const data: Record<string, unknown> = {
      ck_purchase_order: [{ id: "po-uji", nomor: "PO-C1", status: "Draf", tanggal, dibuat_pada: tanggal, supplier_id: "s" }],
      ck_purchase_order_baris: bahan.map((b) => ({
        id: b.id, bahan_id: b.id, satuan, konversi: 1, qty: 1, harga_satuan: 100, subtotal: 100,
      })),
      ck_bahan: bahan,
      ck_bahan_satuan: bahan.map((b) => ({
        bahan_id: b.id, satuan, urutan: 1, konversi_ke_dasar: 1, status: "aktif",
      })),
      ck_supplier: [{ id: "s", nama: "[C#1] Supplier uji", status: "aktif" }],
    };
    await page.route("**/rest/v1/ck_*", (r) => {
      const view = new URL(r.request().url()).pathname.split("/").pop()!;
      return r.fulfill({ json: data[view] ?? [] });
    });
    await page.addInitScript(() => {
      Reflect.deleteProperty(AbortSignal, "any");
      Reflect.deleteProperty(AbortSignal, "timeout");
    });
    const acuan = await page.context().newPage();
    await acuan.goto(pathToFileURL("docs/modul/produksi-ck/referensi-owner-tinjauan-28nov/mockup-revisi-28nov.html").href);
    const tinggiAcuan = await acuan.locator(".in").last().evaluate((el) => getComputedStyle(el).height);
    await acuan.close();
    await page.goto("/central-kitchen/purchase-order/?id=po-uji");
    if (tema === "gelap") {
      await page.getByRole("button", { name: /Ganti tema/ }).click();
      await expect(page.locator("html")).toHaveClass(/dark/);
    }
    const tabel = page.getByRole("table", { name: "Barang Dipesan" });
    const baris = tabel.locator("tbody tr");
    const status = page.getByText("Draf", { exact: true }).filter({ has: page.locator("svg") });
    await expect(status.last()).toBeVisible();
    await expect(baris).toHaveCount(10);
    await expect(baris.first().getByText(satuan, { exact: true })).toHaveCSS("height", tinggiAcuan);
    await expect(baris.first().getByText(satuan, { exact: true })).toHaveCSS("white-space", "nowrap");
    await expect(baris.first().getByText(satuan, { exact: true })).toHaveAttribute("title", satuan);
    await expect(baris.first().getByText(nama + " 0")).toHaveAttribute("title", nama + " 0");
    const paging = page.getByRole("combobox", { name: "Baris per halaman" });
    await expect(paging.locator("[data-slot=select-value]")).toHaveText("10");
    await page.getByRole("button", { name: "Halaman berikutnya" }).click();
    await expect(baris).toHaveCount(1);
    await page.getByRole("button", { name: "Halaman pertama" }).click();
    await page.getByRole("button", { name: "Ubah", exact: true }).click();
    const namaForm = baris.first().getByRole("combobox", { name: "Bahan" }).locator("[data-slot=select-value]");
    await expect(namaForm).toHaveCSS("overflow-x", "hidden");
    await expect(namaForm).toHaveCSS("text-overflow", "ellipsis");
    const satuanForm = baris.first().getByRole("combobox", { name: "Satuan" });
    await expect(satuanForm).toHaveCSS("height", tinggiAcuan);
    await expect(baris.first().getByLabel("Jumlah", { exact: true })).toHaveCSS("height", tinggiAcuan);
    if (process.env.P3C_SCREENSHOTS && info.project.name.startsWith("chromium")) {
      await tabel.locator("..").evaluate((el) => el.scrollIntoView({ block: "center" }));
      if (info.project.name === "chromium-360") {
        await satuanForm.evaluate((el) => {
          const tabel = el.closest("table")!;
          const wadah = tabel.parentElement!;
          const tepiBeku = tabel.querySelector("th")!.getBoundingClientRect().right;
          wadah.scrollLeft += el.getBoundingClientRect().left - tepiBeku - 6;
        });
      }
      await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p3/" + info.project.name + "-putaran-c-" + tema + "-po.png" });
    }
    await baris.first().getByRole("button", { name: /^Hapus / }).press("Enter");
    await expect(paging).toHaveCount(0);
    await expect(baris).toHaveCount(10);
  });
}

test("Putaran C · Riwayat status Opname menampilkan jam WIB dan ikon", async ({ page }) => {
  await page.route("**/rest/v1/ck_stok_opname?*", (r) => r.fulfill({ json: [{
    id: "so-uji", nomor: "SO-C1", tanggal: "2026-11-27", status: "Tersimpan",
    dibuat_pada: "2026-11-27T02:12:00Z",
  }] }));
  await page.route("**/rest/v1/ck_riwayat_status?*", (r) => r.fulfill({ json: [
    { id: 1, status: "Draf", waktu: "2026-11-27T02:12:00Z" },
    { id: 2, status: "Tersimpan", waktu: "2026-11-27T03:05:00Z" },
  ] }));
  for (const view of ["ck_stok_opname_baris", "ck_kartu_stok"]) {
    await page.route("**/rest/v1/" + view + "?*", (r) => r.fulfill({ json: [] }));
  }
  await page.goto("/central-kitchen/stok-opname/?id=so-uji");
  const riwayat = page.locator("[data-slot=card]").filter({ has: page.getByRole("heading", { name: "Riwayat status" }) });
  await expect(riwayat.getByText("Draf")).toBeVisible();
  await expect(riwayat.locator("time").first()).toContainText("09.12");
  await expect(riwayat.locator("li svg")).toHaveCount(2);
});
