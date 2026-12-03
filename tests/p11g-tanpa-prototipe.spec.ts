import { tungguDaftarLog } from "./siap-daftar-log";
import { mkdir, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test("Kode Central Kitchen bebas lencana dan data prototipe", async () => {
  const akar = "apps/web/app/central-kitchen";
  const berkas = await readdir(akar, { recursive: true, withFileTypes: true });
  for (const f of berkas.filter((entri) => entri.isFile() && /\.[cm]?[jt]sx?$/.test(entri.name))) {
    const jalur = join(f.parentPath, f.name);
    const isi = await readFile(jalur, "utf8");
    expect(jalur).not.toMatch(/[/\\]contoh(?:-kelompok)?\.[cm]?[jt]sx?$/i);
    expect(isi, jalur).not.toMatch(/LencanaPrototipe|tandaPrototipe|(?:["'\x60>])\s*Prototipe\b|\\?\[Contoh\\?\]/i);
    expect(isi, jalur).not.toMatch(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["'][^"']*[/\\]contoh(?:-kelompok)?(?:\.[cm]?[jt]sx?)?["']/i);
  }
});

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")), colorScheme: "light" });

const menu = [
  ["", "Beranda Central Kitchen"],
  ["acuan-produksi/", "Acuan Produksi"],
  ["acuan-packing/", "Acuan Packing"],
  ["rencana-produksi/", "Rencana Produksi"],
  ["log-produksi/", "Log Produksi"],
  ["penjualan-ke-outlet/", "Penjualan"],
  ["harga-produk/", "Harga Produk"],
  ["inventori-stok/", "Inventori Stok"],
];

for (const [slug, judul] of menu) {
  test(judul + " terbuka tanpa penanda prototipe", async ({ page }) => {
    // Nama buatan spec lain bisa masuk database bersama. Sucikan awalan pada respons
    // database saja, agar setiap penanda yang dibuat oleh aplikasi tetap tertangkap.
    await page.route("**/rest/v1/**", async (route) => {
      const respons = await route.fetch();
      if (!respons.ok() || !respons.headers()["content-type"]?.includes("application/json"))
        return route.fulfill({ response: respons });
      const body = await respons.text();
      return route.fulfill({ response: respons, body: body.replaceAll("[Contoh] ", "") });
    });
    try {
      await page.goto("/central-kitchen/" + slug);
      const utama = page.getByRole("main");
      await expect(utama.getByRole("heading", { name: judul, exact: true })).toBeVisible();
      if (slug === "log-produksi/") await tungguDaftarLog(page);
      if (slug) {
        const tabel = utama.getByRole("table", { name: judul, exact: true });
        await tabel.and(page.locator(':not([aria-busy="true"])')).waitFor();
      } else {
        await expect(utama.getByRole("region", { name: judul, exact: true })).toHaveAttribute("data-beranda-siap", "true");
      }
      await expect(utama.getByRole("alert")).toHaveCount(0);
      await expect(utama.getByText(/\bPrototipe\b|\[Contoh\]/i)).toHaveCount(0);
      if (process.env.P11G_GAMBAR && slug !== "inventori-stok/") {
        const dir = "docs/modul/produksi-ck/qa-screenshot/p11g";
        const nama = slug.slice(0, -1) || "beranda";
        await mkdir(dir, { recursive: true });
        await page.screenshot({ path: join(dir, nama + "-" + page.viewportSize()?.width + ".png"),
          animations: "disabled", scale: "css" });
      }
    } finally {
      await page.unrouteAll({ behavior: "wait" });
    }
  });
}
