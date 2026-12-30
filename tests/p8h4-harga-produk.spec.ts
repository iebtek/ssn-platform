import { penjualanContohUntukTes } from "./p11e-contoh-fixture";
import { pembeliContohUntukTes } from "./p9i-pembeli-fixture";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const minyak = "[Contoh] Minyak Bawang Botol 150 ml";
const cup = "[Contoh] Cup Sablon 16 oz";

for (const peran of ["owner", "manager", "inventory"] as const) {
  test.describe(peran, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran)) });

    test("akses Harga Produk sesuai peran", async ({ page, viewport }, info) => {
      await penjualanContohUntukTes(page);
      await page.goto("/central-kitchen/harga-produk/");
      const tabel = page.getByRole("table", { name: "Harga Produk" });
      const harga = tabel.getByRole("textbox", { name: /^Harga Jual / });
      const isian = tabel.getByLabel("Harga Jual " + minyak, { exact: true });
      await expect(tabel).toBeVisible();

      if (peran === "owner") {
        await expect(isian).toHaveValue("18.000");
        await isian.fill("19000");
        await page.getByRole("button", { name: /^Simpan( perubahan)?$/ }).click();
        await expect(page.getByRole("status").filter({ hasText: "Harga jual tersimpan." })).toBeVisible();
        await page.reload();
        await expect(isian).toHaveValue("19.000");
      } else {
        const baris = tabel.getByRole("row").filter({ hasText: "Botol 150 ml" });
        await expect(baris.getByRole("cell", { name: /Rp\s*18\.000/ })).toBeVisible();
        await expect(harga).toHaveCount(0);
        await expect(page.getByRole("button", { name: /^Ubah|^Simpan/ })).toHaveCount(0);
      }

      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport!.width);
      if (process.env.P8H4_GAMBAR && info.project.name.startsWith("chromium") && peran !== "manager") {
        await page.screenshot({
          path: "docs/modul/produksi-ck/qa-screenshot/p8h4/master-" + peran + "-" + viewport!.width + ".png",
          animations: "disabled",
        });
      }
    });

    test("akses harga per baris Nota sesuai peran", async ({ page, viewport }, info) => {
      await penjualanContohUntukTes(page);
      await pembeliContohUntukTes(page);
      await page.goto("/central-kitchen/penjualan-ke-outlet/");
      const tombol = (name: string) => page.getByRole("button", { name, exact: true });
      await tombol("Buat dokumen").click();
      await page.getByRole("combobox", { name: /Pembeli/ }).click();
      await page.getByRole("option", { name: "Pembeli Umum Contoh", exact: true }).click();
      await tombol("Atur Barang").click();
      const pilih = page.getByRole("dialog", { name: "Atur Barang" });
      await pilih.getByRole("checkbox", { name: minyak, exact: true }).check();
      if (peran === "inventory") await pilih.getByRole("checkbox", { name: cup, exact: true }).check();
      await tombol(peran === "inventory" ? "Terapkan (2)" : "Terapkan (1)").click();

      const tabel = page.getByRole("table", { name: "Barang Dijual" });
      const harga = tabel.getByLabel("Harga Jual " + minyak, { exact: true });
      const jumlah = (nama: string) => tabel.getByLabel("Jumlah " + nama, { exact: true });
      const selHarga = (harga: string) => tabel.getByRole("row", { name: /Botol 150 ml/ })
        .getByRole("cell", { name: harga, exact: true });

      await jumlah(minyak).fill("2");
      if (peran === "inventory") {
        await expect(tabel.getByRole("textbox", { name: /^Harga Jual / })).toHaveCount(0);
        await expect(selHarga("Rp18.000")).toBeVisible();
        await expect(selHarga("Rp36.000")).toBeVisible();
        await jumlah(cup).fill("1");
        await tombol("Simpan Final").click();
        await expect(page.getByRole("alert").filter({ hasText: "Minta Owner mengisi Harga Produk" })).toBeVisible();
      } else {
        await expect(harga).toHaveValue("18.000");
        await harga.fill("19000");
        await expect(selHarga("Rp38.000")).toBeVisible();
        await tombol("Simpan Draf").click();
        await expect(page.getByRole("status").filter({ hasText: "tersimpan sebagai draf" })).toBeVisible();
        await expect(selHarga("Rp19.000")).toBeVisible();
        await tombol("Ubah").click();
        await expect(harga).toHaveValue("19.000");
      }

      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport!.width);
      if (process.env.P8H4_GAMBAR && info.project.name.startsWith("chromium") && peran === "inventory") {
        await tabel.getByRole("columnheader", { name: "Harga Jual", exact: true })
          .evaluate((el) => el.scrollIntoView({ block: "nearest", inline: "end" }));
        await page.screenshot({
          path: "docs/modul/produksi-ck/qa-screenshot/p8h4/nota-inventory-" + viewport!.width + ".png",
          animations: "disabled",
        });
      }
    });
  });
}
