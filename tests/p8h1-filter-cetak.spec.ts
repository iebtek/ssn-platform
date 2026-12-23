import { klikAksiBilah } from "./bilah-aksi";
import { penjualanContohUntukTes } from "./p11e-contoh-fixture";
import { acuanContohUntukTes } from "./p11c-contoh-fixture";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

async function bukti(page: Page, info: TestInfo, layar: string) {
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  const mode = process.env.P8H1_GAMBAR;
  const direvisi = ["kartu-resep", "kartu-resep-kemasan", "acuan-packing-ubah", "cetak-packing"];
  const revisiBilah = ["acuan-packing-ubah", "acuan-packing-lihat", "acuan-packing-inventory"];
  const ambil = mode === "revisi2" ? revisiBilah.includes(layar) : mode !== "revisi" || direvisi.includes(layar);
  if (mode && ambil && info.project.name.startsWith("chromium")) {
    await page.screenshot({ path: `docs/modul/produksi-ck/qa-screenshot/p8h1/${layar}-${lebar}.png`,
      animations: "disabled", scale: "css" });
  }
}

const filterStatus = (page: Page, tambahan = "") =>
  page.getByRole("button", { name: "Filter Status" + tambahan, exact: true });
const popupStatus = (page: Page) => page.getByRole("dialog", { name: "Status", exact: true });

async function cekOpsi(page: Page, status: string, jumlah: string) {
  const opsi = popupStatus(page).getByRole("option", { name: status, exact: true });
  await expect(opsi.locator("[data-status-count]")).toHaveText(jumlah);
  await expect(opsi.locator("span.rounded-full svg")).toHaveCount(1);
  return opsi;
}

test("Penjualan · hitungan Status mengikuti pencarian dan pilihan dapat dihapus", async ({ page }, info) => {
  await penjualanContohUntukTes(page);
  await page.goto("/central-kitchen/penjualan-ke-outlet/");
  const tabel = page.getByRole("table", { name: "Penjualan" });
  const cari = page.getByRole("searchbox", { name: "Cari penjualan" });
  await expect(tabel.getByRole("cell", { name: "Final", exact: true })).toBeVisible();
  await filterStatus(page).click();
  const final = await cekOpsi(page, "Final", "1");
  await final.click();
  const popup = popupStatus(page);
  await expect(final).toHaveAttribute("aria-checked", "true");
  await expect(tabel.getByRole("cell", { name: "Draf", exact: true })).toHaveCount(0);
  await bukti(page, info, "penjualan");
  await popup.getByRole("option", { name: "Hapus filter", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();
  await cari.fill("Outlet Contoh 2");
  await filterStatus(page).click();
  await cekOpsi(page, "Draf", "1");
  await cekOpsi(page, "Final", "0");
});

test("Pembeli · status dari DaftarInduk punya hitungan dan lencana tabel", async ({ page }, info) => {
  await page.route(/\/rest\/v1\/ck_pembeli\?/, (route) => route.fulfill({ json: [
    { id: "aktif", nama: "[Contoh] Pembeli A", kota: "Kota Contoh", status: "aktif" },
    { id: "nonaktif", nama: "[Contoh] Pembeli B", kota: "Kota Contoh", status: "nonaktif" },
  ] }));
  await page.goto("/central-kitchen/data-pembeli/");
  const tabel = page.getByRole("table", { name: "Pembeli" });
  const lencana = tabel.getByRole("cell", { name: "Aktif", exact: true }).locator("span.rounded-full");
  await expect(lencana.locator("svg")).toHaveCount(1);
  await filterStatus(page).click();
  await cekOpsi(page, "Aktif", "1");
  const nonaktif = await cekOpsi(page, "Nonaktif", "1");
  await nonaktif.click();
  await expect(nonaktif).toHaveAttribute("aria-checked", "true");
  await expect(tabel.getByRole("cell", { name: "[Contoh] Pembeli A", exact: true })).toHaveCount(0);
  await expect(tabel.getByRole("cell", { name: "[Contoh] Pembeli B", exact: true })).toBeVisible();
  await bukti(page, info, "pembeli");
});

test("Acuan Packing · Status menyaring daftar dan menghitung hasil pencarian", async ({ page }, info) => {
  await acuanContohUntukTes(page);
  await page.goto("/central-kitchen/acuan-packing/");
  const tabel = page.getByRole("table", { name: "Acuan Packing" });
  await expect(tabel.getByRole("cell", { name: "Aktif", exact: true })).toHaveCount(5);
  await page.getByRole("searchbox", { name: "Cari packing" }).fill("Botol");
  await filterStatus(page).click();
  await cekOpsi(page, "Aktif", "2");
  const nonaktif = await cekOpsi(page, "Nonaktif", "0");
  await nonaktif.click();
  await expect(tabel.getByRole("cell", { name: "Aktif", exact: true })).toHaveCount(0);
  await expect(filterStatus(page, " 1 dipilih")).toBeVisible();
  const popup = popupStatus(page);
  await popup.getByRole("option", { name: "Hapus filter", exact: true }).click();
  await expect(tabel.getByRole("cell", { name: "Aktif", exact: true })).toHaveCount(2);
  await popup.getByRole("option", { name: "Aktif", exact: true }).click();
  await bukti(page, info, "acuan-packing");
});

test("Kartu Resep · cetak takaran 1 batch dan satu baris per kemasan jual", async ({ page }, info) => {
  await acuanContohUntukTes(page);
  await page.goto("/central-kitchen/acuan-produksi/");
  await page.getByRole("button", { name: "Lihat [Contoh] Minyak Bawang", exact: true }).click();
  await page.getByRole("button", { name: "Cetak", exact: true }).click();
  const kartu = page.getByRole("article");
  const logo = kartu.getByRole("img", { name: "Logo Snara Food", exact: true });
  await expect(logo).toBeVisible();
  await expect.poll(() => logo.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  await expect(kartu.getByRole("heading", { name: "Kartu Resep · [Contoh] Minyak Bawang", exact: true })).toBeVisible();
  await logo.scrollIntoViewIfNeeded();
  await bukti(page, info, "kartu-resep");
  if (process.env.P8H1_GAMBAR && info.project.name.startsWith("chromium")) {
    await kartu.getByRole("heading", { name: "Kemasan jual" }).scrollIntoViewIfNeeded();
    await bukti(page, info, "kartu-resep-kemasan");
  }
  await page.emulateMedia({ media: "print" });
  const cetak = page.locator(".kartu-resep-cetak");
  await expect(cetak.getByRole("img", { name: "Logo Snara Food", exact: true })).toBeVisible();
  const takaran = cetak.getByRole("table", { name: "Takaran untuk 1 batch" });
  await expect(takaran.getByRole("columnheader")).toHaveText(["No", "Bahan", "Takaran (1 batch)", "Catatan"]);
  await expect(takaran.getByRole("row").filter({ hasText: "Kulit Ayam" }).getByRole("cell"))
    .toHaveText(["1", "[Contoh] Kulit Ayam", "3.000 g", "Berat sebelum diproses / Berat setelah diproses"]);
  const packing = cetak.getByRole("table", { name: "Kemasan jual" });
  await expect(packing.getByRole("columnheader")).toHaveText(["Kemasan", "Isi per kemasan"]);
  await expect(packing.getByRole("cell")).toHaveText([
    "[Contoh] Botol 150 ml", "150 g", "[Contoh] Botol 250 ml", "250 g", "[Contoh] Refill Pouch 250 g", "250 g",
  ]);
});

test("Acuan Packing · Hapus tersedia saat Ubah dan Cetak tersedia saat Lihat", async ({ page }, info) => {
  await acuanContohUntukTes(page);
  await page.goto("/central-kitchen/acuan-packing/");
  const nama = "[Contoh] Botol 150 ml";
  const tombol = (name: string) => page.getByRole("button", { name, exact: true });
  const aksi = page.getByLabel("Aksi acuan").locator("button[data-aksi]");
  const cekBilah = async (urutan: string[]) => {
    await expect(aksi).toHaveText(urutan);
    if (page.viewportSize()!.width === 1280) {
      const ukuran = await aksi.evaluateAll((tombol) => {
        const wadah = tombol[0].parentElement!;
        const kotak = tombol.map((el) => el.getBoundingClientRect());
        return {
          jarak: Number.parseFloat(getComputedStyle(wadah).columnGap),
          antarTombol: [kotak[1].left - kotak[0].right, kotak[2].left - kotak[1].right],
          sisaKanan: wadah.getBoundingClientRect().right - kotak[2].right,
        };
      });
      for (const jarak of ukuran.antarTombol) expect(jarak).toBeCloseTo(ukuran.jarak, 0);
      expect(ukuran.sisaKanan).toBeCloseTo(0, 0);
    }
  };
  await tombol("Ubah " + nama).click();
  await expect(tombol("Cetak")).toHaveCount(0);
  await cekBilah(["Hapus", "Batal", "Simpan"]);
  await page.getByLabel("Aksi acuan").scrollIntoViewIfNeeded();
  await bukti(page, info, "acuan-packing-ubah");
  await klikAksiBilah(page, "Hapus");
  const dipakai = page.getByRole("alertdialog", { name: "Hapus Acuan Packing?", exact: true });
  await expect(dipakai).toBeVisible();
  await dipakai.getByRole("button", { name: "Hapus Acuan Packing", exact: true }).click();
  const ditolak = page.getByRole("alertdialog", { name: "Acuan Packing tidak bisa dihapus", exact: true });
  await expect(ditolak.getByRole("button", { name: "Hapus Acuan Packing" })).toHaveCount(0);
  await ditolak.locator('[data-slot="alert-dialog-cancel"]').click();
  await expect(tombol("Simpan")).toBeVisible();
  await tombol("Batal").click();
  await cekBilah(["Hapus", "Cetak", "Ubah"]);
  if (process.env.P8H1_GAMBAR === "revisi2") await bukti(page, info, "acuan-packing-lihat");
  await tombol("Cetak").click();
  const preview = page.getByRole("article");
  const logo = preview.getByRole("img", { name: "Logo Snara Food" });
  await expect.poll(() => logo.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  await expect(preview.getByRole("heading", { name: "Acuan Packing · " + nama, exact: true })).toBeVisible();
  await logo.scrollIntoViewIfNeeded();
  await bukti(page, info, "cetak-packing");
  await expect(tombol("Kirim ke WA")).toHaveCount(0);
  await page.emulateMedia({ media: "print" });
  const cetak = page.locator(".kartu-resep-cetak");
  await expect(cetak.getByRole("img", { name: "Logo Snara Food" })).toBeVisible();
  const identitas = cetak.locator(".ck-info-cetak");
  for (const [label, nilai] of [["Nomor", "PK-003"], ["Satuan kemasan", "botol"], ["Status", "Aktif"]]) {
    const isian = identitas.locator("div").filter({ has: page.getByText(label, { exact: true }) });
    await expect(isian.getByText(label, { exact: true })).toBeVisible();
    await expect(isian.getByText(nilai, { exact: true })).toBeVisible();
  }
  const tandaTangan = cetak.locator(".ck-tanda-cetak");
  await expect(tandaTangan.getByText("Owner", { exact: true })).toBeVisible();
  await expect(tandaTangan.getByText("Disetujui · Owner / Manager", { exact: true })).toBeVisible();
  const komposisi = cetak.getByRole("table", { name: "Komposisi untuk 1 kemasan" });
  await expect(komposisi.getByRole("columnheader")).toHaveText(["No", "Bahan", "Jumlah", "Satuan"]);
  await expect(komposisi.getByRole("cell")).toHaveText([
    "1", nama, "1", "pcs", "2", "[Contoh] Segel Botol", "1", "pcs",
    "3", "[Contoh] Label Roll 10×15", "1", "pcs",
  ]);
  const kakiCetak = cetak.locator(".ck-kaki-cetak");
  await expect(kakiCetak).toContainText("Dicetak");
  const waktuCetak = kakiCetak.locator("time");
  await expect(waktuCetak).toBeVisible();
  await expect(waktuCetak).toHaveText(/.+ WIB$/);
  await expect(waktuCetak).toHaveAttribute("datetime", /^\d{4}-\d{2}-\d{2}T/);
  await expect(cetak).not.toContainText(/Rp|Modal|Subtotal/);
  await expect(page.getByRole("navigation", { name: "Jejak halaman" })).toHaveCount(0);
  await page.emulateMedia({ media: "screen" });
  await page.getByRole("link", { name: "Kembali ke Acuan Packing" }).click();
  await expect(tombol("Ubah")).toBeVisible();
  await expect(page.getByText("PK-003 · " + nama)).toBeVisible();
});

test.describe("Acuan Packing untuk Inventory", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

  test("Cetak tersedia di bilah detail di samping Ubah", async ({ page }, info) => {
    await acuanContohUntukTes(page);
    await page.goto("/central-kitchen/acuan-packing/");
    const nama = "[Contoh] Botol 150 ml";
    await page.getByRole("button", { name: "Lihat " + nama, exact: true }).click();
    const kepala = page.locator("[data-kepala-detail]");
    const cetak = page.getByLabel("Aksi acuan").getByRole("button", { name: "Cetak", exact: true });
    const kembali = kepala.getByRole("link", { name: "Kembali ke Acuan Packing" });
    await expect(kembali).toBeVisible();
    await expect(cetak).toBeVisible();
    await expect(page.getByRole("complementary").getByText("Rp3.000", { exact: true })).toBeVisible();
    await bukti(page, info, "acuan-packing-inventory");
    await cetak.click();
    await expect(page.getByRole("heading", { name: "Acuan Packing · " + nama, exact: true })).toBeVisible();
  });
});
