import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { data } from "./p181-fixture";
import { storagePeran } from "./local-auth.mjs";

const folderQA = process.env.P181_QA_DIR;

async function simpanBukti(page: import("@playwright/test").Page, nama: string) {
  if (!folderQA || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folderQA, { recursive: true });
  const lebar = page.viewportSize()!.width;
  await page.screenshot({ path: folderQA + "/" + nama + "-" + lebar + ".png", fullPage: true, animations: "disabled" });
}

test.describe("P181 Harga saluran · Owner", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("produk baru default Off dan nilai saluran bertahan saat off lalu on", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    await page.route("**/rest/v1/rpc/outlet_pilihan", (route) =>
      route.fulfill({ json: { mode: "semua", outlet_id: null, pilihan: data.outlets } }),
    );
    await page.route("**/rest/v1/rpc/outlet_produk_muat", (route) => route.fulfill({ json: data }));
    await page.goto("/outlet/produk-utama/");

    await page.getByRole("button", { name: "Buat produk utama", exact: true }).click();
    await page.getByRole("list", { name: "Bagian formulir" }).getByRole("button", { name: /^Buka Harga dan resep,/ }).click();
    const sakelarBaru = page.getByRole("switch", { name: "Harga saluran", exact: true });
    await expect(sakelarBaru).not.toBeChecked();
    await expect(page.getByRole("textbox", { name: "GrabFood" })).toHaveCount(0);

    await page.goto("/outlet/produk-utama/");
    const aksi = page.getByRole("button", { name: "Aksi Seblak Ori Uji", exact: true });
    const ubah = page.getByRole("button", { name: "Ubah Seblak Ori Uji", exact: true });
    await expect(aksi.or(ubah)).toBeVisible();
    if (await aksi.isVisible()) {
      await aksi.click();
      await page.getByRole("menuitem", { name: "Ubah", exact: true }).click();
    } else {
      await ubah.click();
    }
    await page.getByRole("list", { name: "Bagian formulir" }).getByRole("button", { name: /^Buka Harga dan resep,/ }).click();
    const sakelar = page.getByRole("switch", { name: "Harga saluran", exact: true });
    const grab = page.getByRole("textbox", { name: "GrabFood" });
    const gofood = page.getByRole("textbox", { name: "GoFood" });
    const peringatan = page.getByText(/Harga jual di bawah harga modal/);

    await expect(sakelar).toBeChecked();
    await expect(grab).toBeVisible();
    await expect(peringatan).toBeVisible();
    await grab.fill("27000");
    await grab.blur();
    await expect(grab).toHaveValue(/27\.000/);
    await simpanBukti(page, "harga-saluran-on");

    await sakelar.click();
    await expect(sakelar).not.toBeChecked();
    await expect(grab).toHaveCount(0);
    await expect(peringatan).toHaveCount(0);
    await simpanBukti(page, "harga-saluran-off");

    await sakelar.click();
    await expect(sakelar).toBeChecked();
    await expect(grab).toHaveValue(/27\.000/);
    await expect(gofood).toHaveValue(/0/);
    await expect(peringatan).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  });
});

test.describe("P181 Harga saluran · Purchasing baca saja", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("purchasing")) });

  test("Purchasing melihat sakelar terkunci dan nilai rupiah statis", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    await page.route("**/rest/v1/rpc/peran_saya", (route) => route.fulfill({ json: "purchasing" }));
    await page.route("**/rest/v1/rpc/outlet_pilihan", (route) =>
      route.fulfill({ json: { mode: "semua", outlet_id: null, pilihan: data.outlets } }),
    );
    await page.route("**/rest/v1/rpc/outlet_produk_muat", (route) => route.fulfill({ json: data }));
    await page.goto("/outlet/produk-utama/");

    await page.getByRole("button", { name: "Lihat Seblak Ori Uji", exact: true }).click();
    await page.getByRole("list", { name: "Bagian formulir" }).getByRole("button", { name: /^Buka Harga dan resep,/ }).click();
    const sakelar = page.getByRole("switch", { name: "Harga saluran", exact: true });
    await expect(sakelar).toBeChecked();
    await expect(sakelar).toBeDisabled();
    for (const kanal of ["GrabFood", "GoFood", "ShopeeFood", "QPON", "TikTok"]) {
      await expect(page.getByRole("textbox", { name: kanal })).toHaveCount(0);
    }
    await expect(page.getByText("Rp25.000", { exact: true })).toBeVisible();
    await expect(page.getByText("Rp0", { exact: true })).toBeVisible();
    await expect(page.getByText("Ikuti Kasir", { exact: true })).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    await simpanBukti(page, "harga-saluran-baca");
  });
});
