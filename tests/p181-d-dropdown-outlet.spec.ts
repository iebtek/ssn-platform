import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import type { DataProdukMuat } from "../apps/web/app/outlet/_bersama/data-produk";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

for (const tema of ["light", "dark"]) {
  test(`Outlet di dalam dialog dapat dicari dan dipilih dengan keyboard · ${tema}`, async ({ page, browserName }) => {
    await page.addInitScript((nilai) => localStorage.setItem("ssn-theme", nilai), tema);
    await page.route("**/rpc/hrd_daftar_maintenance", (r) => r.fulfill({ json: {
      sekarang: "2026-12-28T09:00:00+07:00", outlet: null, aturan: null, bulan: [], laporan: [],
      outlet_pelapor: Array.from({ length: 24 }, (_, i) => ({ id: String(i + 1), nama: i < 2 ? "Outlet Utara" : "Outlet Selatan " + i })),
    } }));
    await page.goto("/outlet/lapor-kerusakan/");
    await page.getByRole("main").locator("header").getByRole("button", { name: "Lapor kerusakan", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Lapor kerusakan", exact: true });
    const pemicu = dialog.getByRole("button", { name: /^Outlet(?::|$)/ });
    const cari = dialog.getByRole("combobox", { name: "Cari Outlet" });
    const panel = dialog.locator("[data-slot=popover-content]");

    await pemicu.press("Enter");
    await expect(cari).toBeFocused();
    await cari.fill("zzz");
    await expect(panel.getByText("Tidak ada hasil", { exact: true })).toBeVisible();
    await expect(panel.getByRole("option")).toHaveCount(0);
    await cari.fill("  uTaRa  ");
    const hasil = panel.getByRole("option", { name: "Outlet Utara", exact: true });
    await expect(panel.getByRole("option")).toHaveCount(2);
    const layar = page.viewportSize()!;
    const kotak = (await panel.boundingBox())!;
    expect(kotak.x).toBeGreaterThanOrEqual(0);
    expect(kotak.y).toBeGreaterThanOrEqual(0);
    expect(kotak.x + kotak.width).toBeLessThanOrEqual(layar.width + 1);
    expect(kotak.y + kotak.height).toBeLessThanOrEqual(layar.height + 1);
    await expect(hasil.first()).toHaveAttribute("data-selected", "true");
    await cari.press("ArrowDown");
    await expect(hasil.last()).toHaveAttribute("data-selected", "true");
    const folder = process.env.P181D_QA_DIR;
    if (folder && browserName === "chromium") {
      await mkdir(folder, { recursive: true });
      await page.screenshot({ path: `${folder}/lapor-kerusakan-${layar.width}-${tema}.png`, animations: "disabled" });
    }
    await cari.press("Enter");
    await expect(panel).toBeHidden();
    await expect(pemicu).toHaveText("Outlet Utara");
    await expect(pemicu).toHaveAccessibleName("Outlet: Outlet Utara");
    await expect(pemicu).toBeFocused();
    await pemicu.press("Enter");
    await expect(cari).toHaveValue("");
    await expect(hasil.last()).toHaveAttribute("data-checked", "true");
    await expect(hasil.first()).not.toHaveAttribute("data-checked", "true");
    await cari.press("Escape");
    await expect(panel).toBeHidden();
    await expect(dialog).toBeVisible();
    await expect(pemicu).toBeFocused();
    await pemicu.press("Escape");
    await expect(dialog).toBeHidden();
  });
}

test("Atur satuan tetap dapat dipilih saat isian cari tidak cocok", async ({ page }) => {
  await page.route("**/rpc/outlet_produk_muat", (r) => r.fulfill({ json: {
    sekarang_wib: "2026-12-28T09:00", terhubung_bahan: true, outlets: [], bahan: [], kategori: [],
    satuan: [{ id: "satuan-uji", nama: "Porsi", dipakai: 0 }], master_resep: [], ekstra: [], utama: [], paket: [],
  } satisfies DataProdukMuat }));
  await page.goto("/outlet/produk-utama/");
  await page.getByRole("button", { name: "Buat produk utama", exact: true }).click();
  const pemicu = page.getByRole("button", { name: /^Satuan produk(?::|$)/ });
  const cari = page.getByRole("combobox", { name: "Cari Satuan produk", exact: true });
  await pemicu.click();
  await cari.fill("porsi");
  await page.getByRole("option", { name: "Porsi", exact: true }).click();
  await expect(pemicu).toHaveText("Porsi");
  await pemicu.click();
  await cari.fill("zzz");
  await expect(page.getByText("Tidak ada hasil", { exact: true })).toBeVisible();
  await page.getByRole("option", { name: "Atur satuan…", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Atur Satuan", exact: true });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Selesai", exact: true }).click();
  await expect(pemicu).toHaveText("Porsi");
});
