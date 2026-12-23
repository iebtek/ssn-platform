import { contohPagination } from "./p21f-fixture-pagination";
import { tungguDaftarLog } from "./siap-daftar-log";
import { fixtureStatusLog } from "./fixture-produksi-db";
import { penjualanContohUntukTes } from "./p11e-contoh-fixture";
import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });
test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: "wait" });
});

// Tautan ini menuju beranda, tanpa kartu daftar.
const tanpaTabel = new Set(["/central-kitchen/"]);
// Penjualan selalu memiliki fixture baris Void dan baris dengan lebih dari dua aksi.
const contohVoid = new Map([
  ["/central-kitchen/penjualan-ke-outlet/", "PJ-20261128-001"],
]);
const daftarAksiSeragam = new Set([
  "/central-kitchen/penjualan-ke-outlet/", "/central-kitchen/purchase-order/",
  "/central-kitchen/faktur-pembelian/", "/central-kitchen/stok-opname/",
]);
const urutanGambar = ["supplier", "data-pembeli", "penjualan-ke-outlet", "harga-produk"];

async function menuDaftar(page: Page) {
  await page.goto("/central-kitchen/");
  const tombol = page.getByRole("button", { name: "Buka atau tutup menu", exact: true });
  await expect(tombol).toHaveAttribute("aria-expanded", /^(true|false)$/);
  if (await tombol.getAttribute("aria-expanded") === "false") await tombol.click();
  const sidebar = page.getByRole("navigation", { name: "Menu Central Kitchen", exact: true });
  await expect(sidebar).toBeVisible();
  const grupTertutup = await sidebar.locator("button[aria-expanded=false]").allTextContents();
  for (const nama of grupTertutup) {
    await sidebar.getByRole("button", { name: nama.trim(), exact: true }).click();
  }
  const tautan = await sidebar.getByRole("link").evaluateAll((links) =>
    links.map((link) => ({ nama: link.textContent!.trim(), jalur: new URL((link as HTMLAnchorElement).href).pathname })));
  if (page.viewportSize()!.width < 768) await page.keyboard.press("Escape");
  else await tombol.click();
  const daftar = tautan.filter(({ jalur }) => !tanpaTabel.has(jalur));
  const supplier = daftar.find(({ jalur }) => jalur === "/central-kitchen/supplier/");
  expect(supplier, "Supplier harus tersedia sebagai acuan di sidebar").toBeDefined();
  expect(daftar.length).toBeGreaterThan(1);
  return [supplier!, ...daftar.filter((menu) => menu !== supplier)];
}

test("Daftar sidebar CK mengikuti kaki kartu dan tepi kiri Supplier", async ({ page, browser, browserName }, info) => {
  await penjualanContohUntukTes(page, true);
  test.skip(browserName !== "chromium", "Cek ukuran Chromium sesuai brief P9n");
  test.setTimeout(240_000);
  const viewport = page.viewportSize()!;
  const gambar = new Map<string, Buffer>();
  const utama = page.getByRole("main");
  const pagination = utama.getByRole("navigation", { name: "Pagination tabel", exact: true });
  const tabel = utama.getByRole("table");
  const filter = utama.getByRole("toolbar", { name: /Pencarian dan filter/ });
  const cari = filter.getByRole("textbox", { name: /^Cari/ }).or(filter.getByRole("searchbox", { name: /^Cari/ }));
  const filterPertama = filter.getByRole("button", { name: /^Filter / }).first();
  const kolom = filter.getByRole("button", { name: "Kolom", exact: true });
  let dasarSupplier: number | undefined;
  let lebarCariSupplier: number | undefined;

  const uji = await fixtureStatusLog();
  const daftar = await menuDaftar(page);
  for (const { nama, jalur } of daftar) {
    await test.step(nama, async () => {
      const lepasFixture = await contohPagination(page, jalur.split("/").at(-2)!);
      await page.goto(jalur);
      if (jalur === "/central-kitchen/log-produksi/") await tungguDaftarLog(page);
      const judul = utama.getByRole("heading", { level: 1 });
      await expect(judul).toBeVisible();
      await expect(tabel).toBeVisible();
      await expect(tabel).not.toHaveAttribute("aria-busy", "true");
      await expect(pagination).toBeVisible();
      await expect(cari).toBeVisible();
      await expect(filterPertama).toBeVisible();
      await expect(kolom).toBeVisible();
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const nomorAtauProdukVoid = jalur === "/central-kitchen/log-produksi/" ? uji.namaSub : contohVoid.get(jalur);
      if (nomorAtauProdukVoid) {
        if (jalur === "/central-kitchen/log-produksi/") await cari.fill(nomorAtauProdukVoid);
        const baris = tabel.getByRole("row").filter({ hasText: nomorAtauProdukVoid }).filter({ has: page.getByText("Void", { exact: true }) });
        await expect(baris.getByText("Void", { exact: true })).toBeVisible();
        if (jalur === "/central-kitchen/log-produksi/") await cari.clear();
      }
      const selPertama = tabel.locator("tbody tr > td:first-child:not([colspan])");
      await expect(selPertama.locator("a, button"), nama + " · sel pertama berupa teks").toHaveCount(0);
      const menuAksi = tabel.getByRole("button", { name: /^Aksi / });
      const pakaiMenu = daftarAksiSeragam.has(jalur) && (contohVoid.has(jalur) || await menuAksi.count() > 0);
      if (pakaiMenu) {
        await expect(menuAksi, nama + " · satu menu per baris data").toHaveCount(await selPertama.count());
      }
      if (jalur === "/central-kitchen/stok-terbuang/") {
        const barisDraf = tabel.locator("tbody tr").filter({ has: page.getByText("Draf", { exact: true }) });
        const barisLain = tabel.locator("tbody tr").filter({ hasNot: page.getByText("Draf", { exact: true }) });
        await expect(barisDraf.getByRole("button", { name: /^Aksi / })).toHaveCount(await barisDraf.count());
        await expect(barisLain.getByRole("button", { name: /^Aksi / })).toHaveCount(0);
      }
      const barisVoid = tabel.locator("tbody tr").filter({ has: page.getByText("Void", { exact: true }) });
      for (const baris of await barisVoid.all()) {
        const lihat = /^Lihat(?: detail)?(?: |$)/;
        if (pakaiMenu) {
          await expect(baris.getByRole("button", { name: lihat })).toHaveCount(0);
          await baris.getByRole("button", { name: /^Aksi / }).click();
          await expect(page.getByRole("menuitem", { name: lihat }), nama + " · baris Void bisa dilihat dari menu").toBeVisible();
          await page.keyboard.press("Escape");
        } else {
          await expect(baris.getByRole("button", { name: lihat }), nama + " · baris Void punya tombol Lihat langsung").toBeVisible();
        }
      }
      for (const keadaan of ["awal", "kosong"]) {
        if (keadaan === "kosong") {
          await cari.fill("p9n-pencarian-tanpa-hasil");
          await expect(tabel.locator("tbody")).toHaveText(/Belum ada|tidak ditemukan|Data kosong|Tidak ada hasil yang cocok/i);
        }
        // Baca seluruh posisi dalam satu snapshot, agar pergeseran gulir antar panggilan tidak mengubah selisih y.
        const elemen = await Promise.all([judul, cari, tabel, filterPertama, kolom].map((bagian) => bagian.elementHandle()));
        const [kotakJudul, kotakCari, kotakTabel, kotakFilter, kotakKolom] = await page.evaluate((bagian) =>
          bagian.map((el) => {
            const { x, y, width, height } = el.getBoundingClientRect();
            return { x, y, width, height };
          }), elemen).finally(() => Promise.all(elemen.map((el) => el.dispose())));
        if (viewport.width === 1280) {
          lebarCariSupplier ??= kotakCari!.width;
          expect(Math.abs(kotakCari!.width - lebarCariSupplier), nama + " · lebar cari setara Supplier").toBeLessThanOrEqual(2);
          expect(Math.abs(kotakCari!.y - kotakFilter!.y), nama + " · cari dan filter satu baris").toBeLessThanOrEqual(2);
          expect(Math.abs(kotakCari!.y - kotakKolom!.y), nama + " · cari dan Kolom satu baris").toBeLessThanOrEqual(2);
        } else {
          expect(Math.abs(kotakCari!.y - kotakKolom!.y), nama + " · cari dan Kolom bersama di baris pertama HP").toBeLessThanOrEqual(2);
          expect(kotakFilter!.y, nama + " · filter di bawah cari di HP").toBeGreaterThanOrEqual(kotakCari!.y + kotakCari!.height);
        }
        expect(Math.abs(kotakCari!.height - kotakFilter!.height), nama + " · tinggi cari setara filter").toBeLessThanOrEqual(2);
        expect(Math.abs(kotakCari!.x - kotakTabel!.x), nama + " · tepi cari dan tabel").toBeLessThanOrEqual(2);
        expect(Math.abs(kotakJudul!.x - kotakTabel!.x), nama + " · tepi judul dan tabel").toBeLessThanOrEqual(2);
        if (keadaan === "kosong") {
          await expect(pagination).toHaveCount(0);
        } else {
          await expect(pagination).toBeVisible();
          const jarak = await pagination.evaluate((nav) => {
            let kartu = nav.parentElement;
            while (kartu && getComputedStyle(kartu).overflowY !== "auto") kartu = kartu.parentElement;
            if (!kartu) throw new Error("Wadah gulir kartu halaman tidak ditemukan.");
            // Ukur dasar konten tanpa menggulir agar regresi posisi lengket tetap terlihat.
            const dasar = kartu.getBoundingClientRect().top + kartu.scrollHeight - kartu.scrollTop;
            return dasar - nav.getBoundingClientRect().bottom;
          });
          dasarSupplier ??= jarak;
          expect(Math.abs(jarak - dasarSupplier), nama + " · " + keadaan + " · dasar kartu").toBeLessThanOrEqual(2);
          expect(dasarSupplier, "Pagination Supplier menempel dekat dasar kartu").toBeGreaterThanOrEqual(0);
          expect(dasarSupplier).toBeLessThanOrEqual(18);
          const satuBaris = await pagination.evaluate((nav) => {
            const kotak = nav.getBoundingClientRect();
            const kontrol = [...nav.querySelectorAll("button, [role=combobox]")].filter((el) => el.getClientRects().length);
            return nav.scrollWidth <= nav.clientWidth && kontrol.length >= 3 && kontrol.every((el) => {
              const tombol = el.getBoundingClientRect();
              return Math.abs(tombol.top - kotak.top) <= 1 && Math.abs(tombol.bottom - kotak.bottom) <= 1;
            });
          });
          expect(satuBaris, nama + " · " + keadaan + " · satu baris").toBe(true);
        }
      }
      await lepasFixture();
      const slug = jalur.split("/").at(-2)!;
      if (process.env.P9N_GAMBAR && urutanGambar.includes(slug)) {
        await cari.blur();
        gambar.set(slug, await page.screenshot({ animations: "disabled", scale: "css" }));
      }
    });
  }

  console.log(info.project.name + " · " + daftar.map(({ nama }) => nama).join(", "));
  if (process.env.P9N_GAMBAR) {
    expect(gambar.size).toBe(urutanGambar.length);
    const galeri = await browser.newPage({ viewport: { width: viewport.width * gambar.size, height: viewport.height } });
    try {
      await galeri.setContent('<body style="margin:0;display:flex">' + urutanGambar.map((slug) =>
        '<img width="' + viewport.width + '" height="' + viewport.height + '" src="data:image/png;base64,' + gambar.get(slug)!.toString("base64") + '">').join(""));
      await galeri.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p9n/banding-daftar-" + viewport.width + ".png" });
    } finally {
      await galeri.close();
    }
  }
});
