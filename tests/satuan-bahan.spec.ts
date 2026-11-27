import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

async function cekTabel(page: Page) {
  const tabel = page.getByRole("table", { name: "Satuan bahan" });
  await expect(tabel.getByRole("columnheader")).toHaveText([
    "Nama Satuan", "Konversi ke ml", "SKU Satuan", "Harga Beli (Rp)", "Harga Modal (Rp)", "Status", "Aksi",
  ]);
  await expect(tabel.getByText("· satuan dasar")).toBeVisible();
  const dasar = tabel.getByRole("row", { name: "Satuan dasar", exact: true });
  await expect(dasar.getByRole("img", { name: "Satuan dasar tidak bisa dihapus" })).toBeVisible();
  await expect(dasar.getByRole("button")).toHaveCount(0);
  await expect(dasar.getByLabel("Konversi ke ml")).toBeDisabled();
  for (const label of ["Nama satuan", "Konversi ke ml", "SKU satuan", "Harga beli"]) {
    await expect(dasar.getByLabel(label)).toHaveCSS("height", "36px");
  }
  const status = dasar.getByRole("cell", { name: "Aktif", exact: true });
  await expect(status.locator("svg")).toHaveCount(1);
  await expect(status).toHaveCSS("white-space", "nowrap");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  if (page.viewportSize()!.width === 360) {
    const scroller = tabel.locator("..");
    const nama = dasar.getByRole("cell").first();
    const kiri = (await nama.boundingBox())!.x;
    await scroller.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
    expect(await scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    expect((await nama.boundingBox())!.x).toBeCloseTo(kiri, 0);
    await scroller.evaluate((el) => { el.scrollLeft = 0; });
  }
}

for (const tema of ["terang", "gelap"]) {
  test("Putaran C · tabel satuan bahan " + tema, async ({ page, context }, info) => {
    const kode = "C3-" + randomUUID().slice(0, 8);
    const nama = "[C#3] Bahan " + kode;
    await context.addInitScript((tema) => {
      localStorage.setItem("ssn-theme", tema === "gelap" ? "dark" : "light");
    }, tema);
    await page.goto("/central-kitchen/bahan-baku/");
    await page.getByRole("button", { name: "Buat bahan baku" }).click();
    await page.getByLabel("Nama bahan").fill(nama);
    await page.getByLabel("SKU bahan").fill(kode);
    await page.getByLabel("Nama satuan").fill("ml");
    await page.getByRole("button", { name: "Tambah satuan", exact: true }).click();
    const liter = page.getByRole("row", { name: "Satuan 2", exact: true });
    await liter.getByLabel("Nama satuan").fill("Liter");
    await liter.getByLabel("Konversi ke ml").fill("1000");
    await expect(liter.getByLabel("Konversi ke ml")).toHaveValue("1.000");
    await liter.getByLabel("SKU satuan").fill(kode + "-L");
    await liter.getByLabel("Harga beli").fill("15000");
    await expect(liter.getByLabel("Harga beli")).toHaveValue("Rp15.000");
    await page.getByRole("button", { name: "Tambah satuan", exact: true }).click();
    const dus = page.getByRole("row", { name: "Satuan 3", exact: true });
    await dus.getByLabel("Nama satuan").fill("Dus (1.000pcs)");
    await dus.getByLabel("Konversi ke ml").fill("1000000");
    await expect(page.getByRole("button", { name: "Tambah satuan", exact: true })).toHaveCount(0);
    await cekTabel(page);
    if (process.env.P5_SCREENSHOTS && info.project.name.startsWith("chromium")) {
      const kartu = page.getByRole("table", { name: "Satuan bahan" })
        .locator("xpath=ancestor::*[@data-slot='card']");
      await kartu.screenshot({
        path: "docs/modul/produksi-ck/qa-screenshot/p5/" + info.project.name + "-putaran-c-satuan-" + tema + ".png",
      });
    }
    if (tema === "gelap") {
      const ukuran = page.viewportSize()!;
      await page.setViewportSize({ width: 360, height: ukuran.height });
      await cekTabel(page);
      await page.setViewportSize(ukuran);
    }
    await page.getByRole("button", { name: "Simpan", exact: true }).click();
    await page.getByRole("searchbox", { name: "Cari", exact: true }).fill(nama);
    await page.getByRole("button", { name: "Ubah " + nama, exact: true }).click();
    await expect(page.getByLabel("Nama satuan").first()).toBeDisabled();
    await expect(dus.getByLabel("Nama satuan")).toHaveValue("Dus (1.000pcs)");
    await expect(liter.getByLabel("Harga beli")).toHaveValue("Rp15.000");
    await page.getByRole("button", { name: "Hapus satuan 3", exact: true }).click();
    await expect(dus).toHaveCount(0);
    await page.getByRole("button", { name: "Simpan", exact: true }).click();
    await page.getByRole("searchbox", { name: "Cari", exact: true }).fill(nama);
    await page.getByRole("button", { name: "Ubah " + nama, exact: true }).click();
    await expect(dus).toHaveCount(0);
    await expect(liter.getByLabel("SKU satuan")).toHaveValue(kode + "-L");
  });
}
