import { mkdirSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { fixtureProduksi } from "./fixture-produksi-db";
import { storagePeran } from "./local-auth.mjs";

const gambar = process.env.P147_GAMBAR;
const folder = "docs/modul/ui/qa-screenshot/p147/";

async function periksaTidakBelang(page: Page, tabel: Locator, nama: string) {
  await expect(tabel).toBeVisible({ timeout: 20_000 });
  await expect(tabel.locator("tbody td").first()).toBeVisible();
  await tabel.evaluate((el) => {
    const wadah = el.closest<HTMLElement>("[data-slot=table-container]")!;
    wadah.scrollIntoView({ block: "center" });
    wadah.scrollLeft = 120;
  });
  await page.mouse.move(0, 0);
  if (gambar) {
    mkdirSync(folder, { recursive: true });
    await page.screenshot({ path: folder + gambar + "-" + nama + "-" + page.viewportSize()!.width + ".png",
      animations: "disabled", scale: "css" });
  }
  // Latar yang terlihat: latar tembus diambil dari induknya.
  const belang = await tabel.evaluate((el) => {
    const latar = (simpul: Element): string => {
      const warna = getComputedStyle(simpul).backgroundColor;
      return warna === "rgba(0, 0, 0, 0)" ? latar(simpul.parentElement!) : warna;
    };
    const wadah = latar(el.closest("[data-slot=table-container]")!);
    return [...el.querySelectorAll("tbody tr:not(.bg-muted, [class*=bg-warning], [data-state=selected]) > td")]
      .filter((sel) => latar(sel) !== wadah)
      .map((sel) => sel.textContent + " " + latar(sel) + " != " + wadah);
  });
  expect(belang).toEqual([]);
}

test.describe("P147 tabel mode gelap", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("ssn-theme", "dark"));
  });

  for (const [jalur, judul] of [["inventori-stok", "Inventori Stok"], ["bahan-baku", "Bahan Baku"]]) {
    test(judul, async ({ page }) => {
      await fixtureProduksi();
      await page.goto("/central-kitchen/" + jalur + "/");
      await periksaTidakBelang(page, page.getByRole("main").getByRole("table", { name: judul }), jalur);
    });
  }

  test("popup pemilih barang", async ({ page }) => {
    await fixtureProduksi();
    await page.goto("/central-kitchen/purchase-order/");
    await page.getByRole("button", { name: /^Buat dokumen$/i }).click();
    await page.getByRole("button", { name: "Atur Barang", exact: true }).click();
    await periksaTidakBelang(page, page.getByRole("dialog").getByRole("table", { name: "Pilih barang" }), "popup-pilih-barang");
  });

  test("Pengantaran barang", async ({ page }) => {
    const tugas = {
      id: "p147", nomor: "PO-UJI-0147", jenis: "PO", tanggal: "2026-12-25", status: "Menunggu",
      status_sistem: "Menunggu", supplier: "Pemasok Uji", tujuan: "Gudang Uji", antar_ke: "Gudang Uji",
      mode: "antar", catatan: "", barang: [], riwayat: [], tanpa_bukti_serah: false, perlu_dicek: false,
    };
    await page.route("**/rest/v1/rpc/hrd_daftar_ambil", (route) => route.fulfill({ json: {
      hari_ini: "2026-12-25", peran: "owner", akun_id: "p147", koreksi: false, lapor: false, konfirmasi: false,
      daftar: [tugas],
    } }));
    await page.goto("/head-office/pengantaran-barang/");
    await periksaTidakBelang(page, page.getByRole("main").getByRole("table").last(), "pengantaran-barang");
  });
});
