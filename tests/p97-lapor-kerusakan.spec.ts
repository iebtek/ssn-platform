import { mkdir, writeFile } from "node:fs/promises";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { contohPagination } from "./p21f-fixture-pagination";
import { storagePeran } from "./local-auth.mjs";
import { periksaStatusKanan } from "./status-kanan";

const judul = "Lapor kerusakan";
const alamat = "/outlet/lapor-kerusakan/";
const outlet = [{ id: "01", nama: "Outlet Taman Astra" }, { id: "02", nama: "Outlet Rawa Cahaya" }];
const contohStatus = ["Belum dikerjakan", "Ditangani", "Selesai", "Belum selesai", "Dikecualikan"];
const waktu = "2026-12-16T10:00:00+07:00";

function data(jumlah: number, outletId = "01") {
  return {
    sekarang: waktu, outlet: null, outlet_pelapor: outlet, aturan: null, bulan: [],
    laporan: Array.from({ length: jumlah }, (_, i) => ({
      id: String(i), nomor: "KR-1216-" + String(i + 1).padStart(2, "0"), status: contohStatus[i % contohStatus.length],
      aset: "Peralatan dapur " + (i + 1), lokasi: "Outlet", dibuat: waktu, outlet_id: outletId,
    })),
  };
}

async function tangkap(page: Page, info: TestInfo, nama: string) {
  if (!process.env.P97_BUKTI || !info.project.name.startsWith("chromium")) return;
  const folder = "docs/modul/hrd/qa-screenshot/p97";
  await mkdir(folder, { recursive: true });
  const lebar = page.viewportSize()!.width;
  await page.screenshot({ path: folder + "/" + nama + "-" + lebar + "-terang.png", animations: "disabled" });
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  try {
    await page.screenshot({ path: folder + "/" + nama + "-" + lebar + "-gelap.png", animations: "disabled" });
  } finally {
    await page.evaluate(() => document.documentElement.classList.remove("dark"));
  }
}

async function pilihOutlet(page: Page, nama: string) {
  await page.getByRole("button", { name: "Filter Outlet" }).click();
  await page.getByRole("option", { name: nama, exact: true }).click();
}

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 720 });
});

test("form hanya muncul di popup dan mengikuti filter Outlet", async ({ page }, info) => {
  await page.route("**/rpc/hrd_daftar_maintenance", (r) => r.fulfill({ json: data(7) }));
  await page.goto(alamat);
  const main = page.getByRole("main");
  const tombol = main.locator("header").getByRole("button", { name: judul, exact: true });
  await expect(tombol).toBeVisible({ timeout: 5000 });
  await expect(tombol).toBeEnabled();
  await expect(main.getByLabel("Nama aset", { exact: true })).toHaveCount(0);
  const tabel = page.getByRole("table", { name: "Laporan outlet ini" });
  await expect(tabel.getByRole("row")).toHaveCount(8);
  await periksaStatusKanan(tabel);
  if (page.viewportSize()!.width === 360) {
    const gulir = await tabel.evaluate((el) => {
      const wadah = el.closest("[data-slot=table-container]")!;
      return wadah.scrollWidth > wadah.clientWidth && document.documentElement.scrollWidth === innerWidth;
    });
    expect(gulir).toBe(true);
    await expect(tabel.getByRole("columnheader", { name: "Nomor", exact: true })).toHaveCSS("position", "sticky");
    await expect(tabel.getByRole("columnheader", { name: "Aksi", exact: true })).toHaveCSS("position", "sticky");
  }
  await tangkap(page, info, "terisi");
  await pilihOutlet(page, outlet[1].nama);
  await expect(tabel.getByText("Belum ada laporan", { exact: true })).toBeVisible();
  await tangkap(page, info, "kosong");
  await tombol.click();
  const dialog = page.getByRole("dialog", { name: judul, exact: true });
  await expect(dialog.getByRole("combobox", { name: "Outlet", exact: true })).toContainText(outlet[1].nama);
  const pilihanOutlet = dialog.getByRole("combobox", { name: "Outlet", exact: true });
  await pilihanOutlet.click();
  await page.getByRole("option", { name: outlet[0].nama, exact: true }).click({ timeout: 5000 });
  await expect(pilihanOutlet).toContainText(outlet[0].nama);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Simpan", exact: true })).toBeDisabled();
  await tangkap(page, info, "popup");
  await dialog.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(tombol).toBeFocused();
  await tabel.getByRole("button", { name: judul, exact: true }).click();
  await expect(dialog).toBeVisible();
});

async function posisi(nav: Locator, info: TestInfo, tahap: string, mentok = false) {
  const ukur = await nav.evaluate((el, gulir) => {
    let bawah = innerHeight;
    let atas = 0;
    for (let node = el.parentElement; node; node = node.parentElement) {
      const gaya = getComputedStyle(node).overflowY;
      if (gulir && /^(auto|scroll)$/.test(gaya)) node.scrollTop = node.scrollHeight;
      if (/^(auto|scroll|clip|hidden)$/.test(gaya)) {
        const r = node.getBoundingClientRect();
        bawah = Math.min(bawah, r.top + node.clientTop + node.clientHeight);
        atas = Math.max(atas, r.top + node.clientTop);
      }
    }
    const kotak = el.getBoundingClientRect();
    return { jarak: bawah - kotak.bottom, atas, bawah, kontrol: [...el.querySelectorAll("button,[role=combobox]")]
      .map((t) => { const r = t.getBoundingClientRect(); return r.top >= atas - 1 && r.bottom <= bawah + 1
        && r.left >= -1 && r.right <= innerWidth + 1; }) };
  }, mentok);
  await info.attach(tahap, { contentType: "application/json", body: JSON.stringify(ukur) });
  if (process.env.P97_UKUR) {
    await writeFile(process.env.P97_UKUR + "/" + info.project.name + "-" + tahap + ".json", JSON.stringify(ukur));
  }
  expect(ukur.kontrol, tahap).toEqual(Array(5).fill(true));
  expect(ukur.jarak, tahap).toBeGreaterThanOrEqual(15);
  if (mentok) expect(ukur.jarak, tahap).toBeLessThanOrEqual(17);
}

test("pagination 25, 26 dan 117 baris terlihat utuh hingga halaman terakhir", async ({ page }, info) => {
  let jumlah = 25;
  await page.route("**/rpc/hrd_daftar_maintenance", (r) => r.fulfill({ json: data(jumlah) }));
  const nav = page.getByRole("navigation", { name: "Pagination tabel" });
  const tabel = page.getByRole("table", { name: "Laporan outlet ini" });
  for (jumlah of [25, 26, 117]) {
    await page.goto(alamat);
    await expect(tabel.getByRole("row")).toHaveCount(26);
    if (jumlah === 25) { await expect(nav).toHaveCount(0); continue; }
    await expect(nav).toBeVisible();
    await posisi(nav, info, jumlah + "-awal");
    await posisi(nav, info, jumlah + "-mentok", true);
    await nav.getByRole("combobox", { name: "Baris per halaman" }).click();
    await page.getByRole("option", { name: "50", exact: true }).click();
    await expect(tabel.getByRole("row")).toHaveCount(Math.min(jumlah, 50) + 1);
    const terakhir = nav.getByRole("button", { name: "Halaman terakhir" });
    if (jumlah > 50) await terakhir.click();
    await expect(terakhir).toBeDisabled();
    await expect(tabel.getByRole("row")).toHaveCount((jumlah % 50 || 50) + 1);
    await posisi(nav, info, jumlah + "-halaman-terakhir", true);
  }
});

test("Laporan dan Supplier memakai posisi bilah filter dan pagination bersama", async ({ page, browserName }, info) => {
  test.skip(browserName !== "chromium", "Pembanding Supplier memakai Chromium di kedua lebar.");
  await contohPagination(page, "supplier", 26);
  await page.route("**/rpc/hrd_daftar_maintenance", (r) => r.fulfill({ json: data(26) }));
  const kotak = async (rute: string) => {
    await page.goto(rute);
    const utama = page.getByRole("main");
    const judul = utama.getByRole("heading", { level: 1 });
    const cari = utama.getByRole("searchbox");
    const kolom = utama.getByRole("button", { name: "Kolom", exact: true });
    const tabel = utama.getByRole("table");
    const kaki = utama.getByRole("navigation", { name: "Pagination tabel" });
    await expect(kaki).toBeVisible();
    const [j, c, k, t, p] = await Promise.all([judul, cari, kolom, tabel, kaki].map(async (bagian) => (await bagian.boundingBox())!));
    expect(Math.abs(c.y - k.y)).toBeLessThanOrEqual(2);
    expect(Math.abs(c.x - t.x)).toBeLessThanOrEqual(2);
    return { judul: j, cari: c, tabel: t, pagination: p };
  };
  const supplier = await kotak("/central-kitchen/supplier/");
  const laporan = await kotak(alamat);
  await info.attach("posisi-laporan-dan-supplier", { contentType: "application/json", body: JSON.stringify({ supplier, laporan }) });
  if (process.env.P97_UKUR) {
    await writeFile(process.env.P97_UKUR + "/" + info.project.name + "-supplier.json", JSON.stringify({ supplier, laporan }));
  }
  expect(laporan.judul.x).toBe(supplier.judul.x);
  // Kepala laporan mengikuti mockup dengan tombol tambah di atas kartu.
  expect(Math.abs(laporan.judul.y - supplier.judul.y)).toBeLessThanOrEqual(4);
  expect(laporan.cari.width).toBe(supplier.cari.width);
  expect(Math.abs(laporan.pagination.y + laporan.pagination.height - supplier.pagination.y - supplier.pagination.height)).toBeLessThanOrEqual(1);
});
