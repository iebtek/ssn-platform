import { acuanContohUntukTes } from "./p11c-contoh-fixture";
import { expect, test } from "@playwright/test";
import { cekJarakCetak, cekWarnaCetak } from "./cek-jarak-cetak";
import { storagePeran } from "./local-auth.mjs";
import { penjualanContohUntukTes } from "./p11e-contoh-fixture";

test.use({
  storageState: async ({}, pakai) => pakai(await storagePeran("owner")),
  colorScheme: "dark",
});


const acuan = [
  { jalur: "acuan-produksi", produk: "Minyak Bawang", tombol: "Cetak kartu resep", tabel: "Takaran untuk 1 batch",
    angka: "Takaran (1 batch)", teks: "Catatan" },
  { jalur: "acuan-packing", produk: "Botol 150 ml", tombol: "Cetak", tabel: "Komposisi untuk 1 kemasan",
    angka: "Jumlah", teks: "Satuan" },
];

for (const data of [...acuan, { jalur: "penjualan-ke-outlet", angka: "Jumlah", teks: "Satuan" }]) {
  test("P10h · jarak angka dan lebar A4 " + data.jalur, async ({ page, browserName }, info) => {
    await page.addInitScript(() => localStorage.setItem("ssn-theme", "dark"));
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
      await cekJarakCetak(pratinjau.getByRole("table", { name: data.tabel, exact: true }), data.angka, data.teks);
      const lebar = page.viewportSize()!.width;
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
      if (process.env.P10H_GAMBAR && (lebar === 1280 || data.jalur === "acuan-packing")) {
        await pratinjau.screenshot({ path: `docs/modul/produksi-ck/qa-screenshot/p10h/${data.jalur}-${lebar}.png`, animations: "disabled", scale: "css" });
      }
    }

    await page.emulateMedia({ media: "print" });
    const lembar = page.locator(nota ? ".nota-outlet" : ".kartu-resep-cetak");
    await cekWarnaCetak(lembar);
    const tabel = lembar.getByRole("table").first();
    await cekJarakCetak(tabel, data.angka, data.teks);
    // Semua lembar memakai lebar A4 794 px dengan margin 56 px per sisi.
    const lebarCetak = 794 - 2 * 56;
    await page.setViewportSize({ width: lebarCetak, height: 1123 });
    await cekJarakCetak(tabel, data.angka, data.teks);
    const meluap = await lembar.evaluate((el, batas) => {
      const akhir = el.getBoundingClientRect().left + batas;
      return [...el.querySelectorAll("table, th, td")].flatMap((sel) => {
        const keluar = sel.getBoundingClientRect().right - akhir;
        const gulir = sel.scrollWidth - sel.clientWidth;
        return keluar >= 1 || gulir > 0 ? [{ teks: sel.tagName === "TABLE" ? "Tabel" : sel.textContent, keluar, gulir }] : [];
      });
    }, lebarCetak);
    expect(meluap, "Semua kolom muat di area cetak A4").toEqual([]);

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
