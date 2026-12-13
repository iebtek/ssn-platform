import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

async function gambar(page: Page, nama: string) {
  const folder = process.env.P76_GAMBAR;
  if (!folder || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()?.width + "-terang.png",
    animations: "disabled", fullPage: true });
}

async function muatUtuh(teks: Locator) {
  await expect(teks).toBeVisible();
  const muat = await teks.evaluate((elemen) => {
    const { left, right, width } = elemen.getBoundingClientRect();
    return width > 0 && left >= 0 && right <= window.innerWidth && elemen.scrollWidth <= elemen.clientWidth + 1;
  });
  expect(muat).toBe(true);
}

test.describe("P76 tabel kosong", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")) });

  test("butir 7 · Broadcast kosong bisa dibuat dan pencarian kosong bisa dibersihkan", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    let data: unknown[] = [];
    await page.route("**/rest/v1/rpc/hrd_daftar_broadcast", (route) => route.fulfill({ json: data }));
    await page.goto("/head-office/broadcast/");
    const tabel = page.getByRole("table", { name: "Broadcast" });
    await muatUtuh(tabel.getByText("Belum ada broadcast", { exact: true }));
    await gambar(page, "tabel-belum-ada");
    await tabel.getByRole("button", { name: "Buat broadcast" }).click();
    await expect(page.getByRole("heading", { name: "Buat broadcast" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Semua Crew", exact: true })).toHaveAttribute("aria-pressed", "true");

    data = [{ id: "p76-contoh", judul: "Briefing uji", target: "semua", sasaran: [], wajib: false,
      dikirim: "2026-12-09T05:00:00Z", total: 2, konfirmasi: 0 }];
    await page.reload();
    await expect(tabel.getByText("Briefing uji")).toBeVisible();
    const cari = page.getByRole("searchbox", { name: "Cari judul" });
    await cari.fill("pencarian tanpa hasil");
    await muatUtuh(tabel.getByText("Tidak ada hasil yang cocok"));
    await gambar(page, "tabel-hasil-kosong");
    await tabel.getByRole("button", { name: "Hapus pencarian dan filter" }).click();
    await expect(cari).toHaveValue("");
    await expect(tabel.getByText("Briefing uji")).toBeVisible();
  });

  test("butir 7 · galat Broadcast tetap memakai GalatMuat", async ({ page }) => {
    await page.route("**/rest/v1/rpc/hrd_daftar_broadcast", (route) =>
      route.fulfill({ status: 500, json: { message: "Galat uji" } }));
    await page.goto("/head-office/broadcast/");
    await expect(page.getByRole("table", { name: "Broadcast" }).getByRole("alert")).toBeVisible();
    await expect(page.getByText("Belum ada broadcast")).toHaveCount(0);
  });
});
