import { mkdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const evidence = "docs/modul/produksi-ck/qa-screenshot/p0b";
const columns = [
  "Nama Barang",
  "Jenis",
  "Kategori",
  "Satuan",
  "Min",
  "Awal",
  "Masuk",
  "Keluar",
  "Selisih Opname",
  "Akhir",
  "Status",
  "Aksi",
];

async function checkWidth(page: Page) {
  const width = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(width[0]).toBe(width[1]);
  expect(width[1]).toBe(page.viewportSize()?.width);
}
async function checkContrast(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => [n.target, n.failureSummary]))).toEqual([]);
}

for (const option of ["a", "b", "c"]) {
  test(option + " · navigasi, tampilan, tabel lebar dan faktur", async ({ page }, info) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const width = page.viewportSize()!.width;
    const capture = process.env.P0B_SCREENSHOTS && info.project.name.startsWith("chromium");
    async function inspect(screen: string) {
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await checkWidth(page);
      if (capture) {
        // Recharts animates SVG geometry via JavaScript after the first paint.
        if (screen === "beranda")
          await page
            .locator(".recharts-surface")
            .first()
            .evaluate(
              (svg) =>
                new Promise<void>((done) => {
                  let previous = svg.innerHTML;
                  const timer = window.setInterval(() => {
                    if (svg.innerHTML === previous) {
                      clearInterval(timer);
                      done();
                    }
                    previous = svg.innerHTML;
                  }, 250);
                }),
            );
        await mkdir(evidence, { recursive: true });
        await page.screenshot({
          path: evidence + "/" + option + "-" + width + "-" + screen + ".png",
          animations: "disabled",
        });
      }
      await checkContrast(page);
    }
    expect((await page.goto("/gaya/"))?.status()).toBe(200);
    await expect(page.locator("main a")).toHaveCount(3);
    await page.locator('a[href="/gaya/' + option + '/"]').click();
    await expect(page.getByRole("heading", { name: "Beranda CK", exact: true })).toBeVisible();
    await expect(page.locator(".recharts-surface").first()).toBeVisible();
    await expect(page.getByText("Nilai stok", { exact: true })).toBeVisible();
    await inspect("beranda");
    if (option !== "c") {
      await page.getByRole("button", { name: "Cari menu" }).click();
      const searchMenu = page.getByRole("dialog", { name: "Cari menu" });
      await searchMenu.getByRole("combobox").fill("stok");
      await expect(searchMenu.getByRole("option", { name: "Daftar Stok" })).toBeVisible();
      await page.keyboard.press("Escape");
    }

    if (width === 360) await page.getByRole("button", { name: "Buka atau tutup menu" }).click();
    await page.locator('[data-sidebar="menu-button"][href="/gaya/' + option + '/stok/"]:visible').click();
    await expect(page.getByRole("heading", { name: "Daftar Stok" })).toBeVisible();
    const table = page.getByRole("table", { name: "Daftar Stok" });
    await expect(table.getByRole("columnheader")).toHaveText(columns);
    await inspect("stok");

    if (width === 360) {
      const wrap = table.locator("..");
      expect(await wrap.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(0);
      await wrap.evaluate((el) => {
        el.scrollLeft = el.scrollWidth;
      });
      await expect
        .poll(() =>
          table
            .getByRole("columnheader", { name: "Aksi" })
            .evaluate((el) => el.getBoundingClientRect().right),
        )
        .toBeLessThanOrEqual(width + 1);
      await checkWidth(page);
      if (capture)
        await page.screenshot({
          path: evidence + "/" + option + "-360-stok-aksi.png",
          animations: "disabled",
        });
      await wrap.evaluate((el) => {
        el.scrollLeft = 0;
      });
    }
    await page.getByRole("button", { name: "Kolom", exact: true }).click();
    await page.getByRole(option === "b" ? "option" : "menuitemcheckbox", { name: "Selisih Hitung" }).click();
    if (option === "b") await page.keyboard.press("Escape");
    await expect(table.getByRole("columnheader", { name: "Selisih Hitung" })).toBeAttached();
    await expect(table.getByRole("columnheader", { name: "Selisih Opname" })).toHaveAttribute("colspan", "2");

    await page.getByRole("button", { name: "Halaman berikutnya" }).click();
    await expect(table.getByText("Wortel")).toBeAttached();
    await page.getByRole("button", { name: "Filter Kategori" }).click();
    await page.getByRole("option", { name: "Bumbu" }).click();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Filter Status" }).click();
    await page.getByRole("option", { name: "Di bawah Min" }).click();
    await page.keyboard.press("Escape");
    const search = page.getByRole("textbox", { name: "Cari barang" });
    await search.fill("cabai");
    await expect(table.locator("tbody tr")).toHaveCount(1);
    await expect(table.getByText("Cabai Rawit Merah")).toBeAttached();
    await table.getByRole("button", { name: "Aksi Cabai Rawit Merah" }).click();
    await page.getByRole("menuitem", { name: "Lihat stok" }).click();
    await expect(page.getByRole("alertdialog")).toContainText("3,5 kg");
    await page.getByRole("button", { name: "Tutup", exact: true }).click();
    await search.fill("barang kosong");
    await expect(table.getByText("Barang tidak ditemukan.")).toBeVisible();
    await page.getByRole("link", { name: "Buat faktur", exact: true }).last().click();
    await expect(page.getByRole("heading", { name: "Faktur Pembelian" })).toBeVisible();
    await inspect("faktur");
    const rows = page.getByTestId("baris-barang");
    const total = page.getByTestId("total");
    await expect(total).toHaveText("Rp1.100.000");
    await page.getByRole("button", { name: "Tambah barang" }).click();
    await expect(rows).toHaveCount(3);
    await rows.last().getByRole("combobox", { name: "Bahan" }).click();
    await page.getByRole("option", { name: "Bawang Putih" }).click();
    await rows.last().getByLabel("Jumlah", { exact: true }).fill("2,5");
    await rows.last().getByLabel("Harga", { exact: true }).fill("12.000");
    await expect(total).toHaveText("Rp1.130.000");
    await page.getByRole("button", { name: "Hapus baris 3" }).click();
    await expect(total).toHaveText("Rp1.100.000");
    await page.getByRole("button", { name: "Simpan draf" }).click();
    await expect(page.getByText("Draf disimpan di pratinjau.")).toBeVisible();
    const quantity = rows.first().getByLabel("Jumlah", { exact: true });
    await quantity.fill("0");
    await page.getByRole("button", { name: "Simpan final", exact: true }).click();
    await expect(page.locator("form").getByRole("alert")).toContainText("Periksa baris 1");
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await quantity.fill("12,5");
    await page.getByRole("button", { name: "Simpan final", exact: true }).click();
    await checkWidth(page);
    await checkContrast(page);
    if (capture && width === 360)
      await page.screenshot({
        path: evidence + "/" + option + "-360-konfirmasi.png",
        animations: "disabled",
      });
    await page.getByRole("button", { name: "Batal" }).click();
    await expect(quantity).toBeEnabled();
    await page.getByRole("button", { name: "Simpan final", exact: true }).click();
    await page.getByRole("button", { name: "Ya, simpan final" }).click();
    await expect(page.getByText("Faktur final disimpan di pratinjau.")).toBeVisible();
    await expect(quantity).toBeDisabled();
    expect(errors).toEqual([]);
  });
}

test("galeri statis memuat tiga tangkapan dan tautan", async ({ page }) => {
  for (const route of ["/", "/gaya/"]) {
    expect((await page.goto(route))?.status()).toBe(200);
    for (const option of ["a", "b", "c"]) {
      const link = page.locator('a[href="/gaya/' + option + '/"]');
      await expect(link).toBeVisible();
      await link.locator("img").scrollIntoViewIfNeeded();
      await expect
        .poll(() => link.locator("img").evaluate((img) => (img as HTMLImageElement).naturalWidth))
        .toBe(640);
    }
    await checkWidth(page);
    await checkContrast(page);
  }
});
