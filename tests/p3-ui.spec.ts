import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, lanjut) => lanjut(await storagePeran("owner")) });

test("P3 · paging daftar dan posisi label Aktif", async ({ page, context }) => {
  let jumlah = 25;
  const data = Array.from({ length: 26 }, (_, i) => ({
    id: String(i + 1),
    nama: i ? "Z Bahan cadangan " + i : "Bahan contoh",
    sku: "CK-" + i,
    status: i === 0 ? "nonaktif" : "aktif",
    monitor: false,
    min_stok: 0,
  }));
  await context.route("**/rest/v1/ck_*", (route) => {
    const view = new URL(route.request().url()).pathname.split("/").pop();
    const rows =
      view === "ck_bahan"
        ? data
        : view === "ck_supplier"
          ? data.map((d, i) => ({
              ...d,
              nama: i ? "Z Supplier cadangan " + i : "Supplier contoh",
              telepon: "Uji",
            }))
          : view === "ck_bahan_satuan"
            ? data.map((d) => ({
                bahan_id: d.id,
                satuan: "gram",
                sku: d.sku + "-G",
                konversi_ke_dasar: 1,
                status: "aktif",
                urutan: 1,
              }))
            : [];
    return route.fulfill({ json: rows.slice(0, jumlah) });
  });
  for (const [slug, judul, nama] of [
    ["supplier", "Supplier", "Supplier contoh"],
    ["bahan-baku", "Bahan Baku", "Bahan contoh"],
  ]) {
    jumlah = 25;
    const path = "/central-kitchen/" + slug + "/";
    const selNama = page.getByRole("cell").filter({ has: page.getByText(nama, { exact: true }) });
    await page.goto(path);
    await expect(selNama).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Pagination tabel" })).toHaveCount(0);
    jumlah = 26;
    await page.reload();
    await expect(selNama).toBeVisible();
    await expect(page.getByText("Nonaktif", { exact: true }).locator("svg")).toHaveCount(1);
    const pager = page.getByRole("combobox", { name: "Baris per halaman" });
    const nilai = pager.locator("[data-slot=select-value]");
    await expect(nilai).toHaveText("25");
    await expect(page.getByText("Baris per halaman", { exact: true })).toHaveCSS("white-space", "nowrap");
    await pager.press("Enter");
    await expect(page.getByRole("option")).toHaveText(["25", "50", "75", "100"]);
    await page.keyboard.press("5");
    const opsi = page.getByRole("option", { name: "50", exact: true });
    await expect(opsi).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(nilai).toHaveText("50");
    await expect(page.locator("select")).toHaveCount(0);

    await page.getByRole("button", { name: "Buat " + judul.toLowerCase(), exact: true }).click();
    const toggle = page.getByRole("switch", { name: "Status", exact: true });
    await expect(toggle).toBeChecked();
    const [sakelar, label] = await Promise.all([
      toggle.boundingBox(), toggle.locator("..").getByText("Aktif", { exact: true }).boundingBox(),
    ]);
    expect(label!.x).toBeGreaterThan(sakelar!.x + sakelar!.width - 1);
    expect(Math.abs(label!.y + label!.height / 2 - sakelar!.y - sakelar!.height / 2)).toBeLessThan(1);
  }
});

test("P3 · Ubah bahan menampilkan uang maksimal dua desimal", async ({ page }) => {
  const bahan = { id: "bahan-uji", nama: "Bahan contoh", sku: "CK-UJI", status: "aktif", min_stok: 0 };
  await page.route("**/rest/v1/ck_*", (route) => {
    const view = new URL(route.request().url()).pathname.split("/").pop();
    const rows = {
      ck_bahan: [bahan],
      ck_bahan_satuan: [
        {
          bahan_id: bahan.id,
          satuan: "gram",
          konversi_ke_dasar: 1,
          urutan: 1,
          harga_beli: 111213,
          status: "aktif",
        },
      ],
      ck_stok_saldo: [{ item_id: bahan.id, harga_modal: 263.158 }],
    };
    return route.fulfill({ json: rows[view as keyof typeof rows] ?? [] });
  });
  await page.goto("/central-kitchen/bahan-baku/");
  await page.getByRole("button", { name: "Ubah Bahan contoh" }).click();
  const satuan = page.getByRole("table", { name: "Satuan bahan" });
  await expect(satuan.getByRole("columnheader", { name: "Harga Modal (Rp)" })).toHaveCSS("text-align", "right");
  const dasar = satuan.getByRole("row", { name: "Satuan dasar" });
  await expect(dasar.getByRole("cell", { name: "Rp263,16" })).toHaveCSS("text-align", "right");
  await expect(dasar.getByLabel("Harga beli")).toHaveValue("Rp111.213");

});

test("P3 · breadcrumb dan menu samping bertahan sesuai layar", async ({ page }) => {
  await page.goto("/central-kitchen/supplier/");
  const bread = page.getByRole("navigation", { name: "Jejak halaman" });
  await expect(bread.getByRole("link", { name: "Central Kitchen" })).toHaveAttribute("href", "/central-kitchen/");
  await expect(bread.getByRole("link", { name: "Supplier" })).toHaveCount(0);
  await bread.getByRole("button", { name: "Data Utama" }).click();
  const grup = page.getByRole("menu");
  await expect(grup.getByRole("menuitem", { name: "Supplier" })).toHaveAttribute("aria-current", "page");
  const bahan = grup.getByRole("menuitem", { name: "Bahan Baku" });
  await page.keyboard.press("Home");
  await expect(bahan).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/bahan-baku\/$/);
  const tombol = () => page.getByRole("button", { name: "Buka atau tutup menu", exact: true });
  await expect(tombol()).toHaveAttribute("aria-expanded", "false");
  await tombol().click();

  if (page.viewportSize()!.width === 360) {
    const laci = page.getByRole("dialog");
    await expect(laci).toBeVisible();
    await laci.getByRole("link", { name: "Bahan Baku", exact: true }).click();
    await expect(page).toHaveURL(/\/bahan-baku\/$/);
    await expect(laci).toHaveCount(0);
    await expect(tombol()).toHaveAttribute("aria-expanded", "false");
    return;
  }

  await expect(tombol()).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Control+b");
  await expect(tombol()).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("link", { name: "Bahan Baku", exact: true }).click();
  await page.getByRole("button", { name: "Buat bahan baku", exact: true }).click();
  await expect(tombol()).toHaveAttribute("aria-expanded", "true");
  await page.reload();
  await expect(tombol()).toHaveAttribute("aria-expanded", "true");
  await bread.getByRole("link", { name: "Central Kitchen" }).click();
  await expect(page).toHaveURL(/\/central-kitchen\/$/);
  await expect(tombol()).toHaveAttribute("aria-expanded", "true");
  await tombol().click();
  await page.reload();
  await expect(tombol()).toHaveAttribute("aria-expanded", "false");
});
