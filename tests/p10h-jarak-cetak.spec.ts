import { acuanContohUntukTes } from "./p11c-contoh-fixture";
import { expect, test, type Locator } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { penjualanContohUntukTes } from "./p11e-contoh-fixture";

test.use({
  storageState: async ({}, pakai) => pakai(await storagePeran("owner")),
  colorScheme: "light",
});

async function cekJarak(tabel: Locator, kolomAngka: string, kolomTeks: string) {
  const angka = tabel.getByRole("columnheader", { name: kolomAngka, exact: true });
  const teks = tabel.getByRole("columnheader", { name: kolomTeks, exact: true });
  await expect(teks).toBeVisible();
  await expect(angka).toHaveCSS("text-align", "right");
  const indeks = await angka.evaluate((el) => (el as HTMLTableCellElement).cellIndex);
  const isi = tabel.locator("tbody tr").first().getByRole("cell").nth(indeks);
  await expect(isi).toHaveCSS("text-align", "right");

  for (const sel of [angka, isi]) {
    const jarak = await sel.evaluate((el) => {
      const kotakTeks = (sel: Element) => {
        const range = document.createRange();
        range.selectNodeContents(sel);
        return range.getBoundingClientRect();
      };
      return kotakTeks(el.nextElementSibling!).left - kotakTeks(el).right;
    });
    expect(jarak, kolomAngka + " → " + kolomTeks).toBeGreaterThanOrEqual(24);
  }
}

const acuan = [
  { jalur: "acuan-produksi", produk: "Minyak Bawang", tombol: "Cetak kartu resep", tabel: "Takaran untuk 1 batch",
    angka: "Takaran (1 batch)", teks: "Catatan" },
  { jalur: "acuan-packing", produk: "Botol 150 ml", tombol: "Cetak", tabel: "Komposisi untuk 1 kemasan",
    angka: "Jumlah", teks: "Satuan" },
];

for (const data of [...acuan, { jalur: "penjualan-ke-outlet", angka: "Jumlah", teks: "Satuan" }]) {
  test("P10h · jarak angka dan lebar A4 " + data.jalur, async ({ page, browserName }, info) => {
    const nota = !("produk" in data);
    if (nota) await penjualanContohUntukTes(page);
    else await acuanContohUntukTes(page);
    await page.goto("/central-kitchen/" + data.jalur + "/");
    if (nota) {
      await page.getByRole("button", { name: "Aksi PJ-20261129-002", exact: true }).click();
      await page.getByRole("menuitem", { name: "Lihat detail", exact: true }).click();
      await expect(page.getByRole("button", { name: "Tindakan", exact: true })).toBeVisible();
    } else {
      await page.getByRole("button", { name: "Lihat [Contoh] " + data.produk, exact: true }).click();
      await page.getByRole("button", { name: data.tombol, exact: true }).click();
      const pratinjau = page.getByRole("article");
      await cekJarak(pratinjau.getByRole("table", { name: data.tabel, exact: true }), data.angka, data.teks);
      const lebar = page.viewportSize()!.width;
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
      if (process.env.P10H_GAMBAR && (lebar === 1280 || data.jalur === "acuan-packing")) {
        await pratinjau.screenshot({ path: `docs/modul/produksi-ck/qa-screenshot/p10h/${data.jalur}-${lebar}.png`, animations: "disabled", scale: "css" });
      }
    }

    await page.emulateMedia({ media: "print" });
    const lembar = page.locator(nota ? ".nota-outlet" : ".kartu-resep-cetak .kartu-resep");
    const tabel = lembar.getByRole("table").first();
    await cekJarak(tabel, data.angka, data.teks);
    // Pada A4, Nota memakai margin 15 mm dan kartu Acuan 12 mm per sisi.
    const lebarCetak = Math.floor((nota ? 180 : 186) * 96 / 25.4);
    await page.setViewportSize({ width: lebarCetak, height: 1123 });
    await cekJarak(tabel, data.angka, data.teks);
    const muat = await lembar.evaluate((el, batas) => {
      const akhir = el.getBoundingClientRect().left + batas;
      return [...el.querySelectorAll("table, th, td")].every((sel) =>
        sel.getBoundingClientRect().right <= akhir && sel.scrollWidth <= sel.clientWidth);
    }, lebarCetak);
    expect(muat, "Semua kolom muat di area cetak A4").toBe(true);

    if (browserName === "chromium") {
      const pdf = await page.pdf({ preferCSSPageSize: true });
      expect(pdf.toString("latin1")).toMatch(/\/Type\s*\/Pages\s*\/Count\s+1\b/);
    }
    if (process.env.P10H_GAMBAR && nota && info.project.name === "chromium-1280") {
      await page.setViewportSize({ width: 1280, height: 1123 });
      await page.screenshot({ clip: { x: 0, y: 0, width: 1280, height: 1123 },
        path: "docs/modul/produksi-ck/qa-screenshot/p10h/penjualan-ke-outlet-1280.png", animations: "disabled", scale: "css" });
    }
  });
}
