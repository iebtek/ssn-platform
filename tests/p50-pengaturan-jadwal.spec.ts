import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import type { DataBulan, PengaturanJadwal, SimpanJadwal, TanggalMerah } from "../apps/web/app/head-office/pengaturan-jadwal/data";
import { bulanAcuanJadwal, TANGGA_AWAL } from "../packages/domain/src/hrd/kebutuhan-jadwal";
import { contohPagination } from "./p21f-fixture-pagination";
import { storagePeran } from "./local-auth.mjs";

const alamat = "/head-office/pengaturan-jadwal/";
const tanggalOmzet = "2026-11-02";
const tabel = (page: Page) => page.getByRole("main").getByRole("table");
const pagination = (page: Page) => page.getByRole("navigation", { name: "Pagination tabel" });
const simpan = (page: Page) => page.getByRole("button", { name: "Simpan", exact: true });

async function bukaTab(page: Page, nama: string) {
  await page.getByRole("tab", { name: nama, exact: true }).click();
  await expect(page.getByRole("tab", { name: nama, exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(tabel(page)).toHaveCount(1);
}

async function gambar(page: Page, info: TestInfo, nama: string) {
  if (!process.env.P50_GAMBAR || !info.project.name.startsWith("chromium")) return;
  await page.emulateMedia({ colorScheme: "light" });
  await page.screenshot({ path: process.env.P50_GAMBAR + "/" + nama + "-" + page.viewportSize()?.width + ".png",
    animations: "disabled" });
}

async function fixture(page: Page) {
  const data: PengaturanJadwal = {
    hari_ini: "2026-12-11", boleh_ubah: true, bulan_omzet: [],
    outlet: [{ id: "01", nama: "Outlet Uji A" }, { id: "02", nama: "Outlet Uji B" }, { id: "03", nama: "Outlet Uji C" }],
    denda: { berlaku_mulai: "2026-12-01", revisi: 1, aturan: {
      jenjang: [{ menit: 6, nominal: 5000 }, { menit: 21, nominal: 25000 }], lebih_dari: 5, pengali: 2,
    } },
    kebutuhan: { berlaku_mulai: "2026-12-01", revisi: 1, aturan: {
      tangga: [...TANGGA_AWAL], pengali_merah: 1.3, libur_berurutan: true, cek_kasir: false,
    } },
  };
  const bulan: DataBulan = {
    bulan: "2026-12-01", omzet: [], abaikan: [],
    tanggal_merah: [{ tanggal: "2026-12-25", keterangan: "Libur Kalender Uji", sumber: "google" }],
  };
  const berkas: unknown[] = [];
  await page.route("**/rest/v1/rpc/hrd_baca_pengaturan_jadwal", (route) => route.fulfill({ json: data }));
  await page.route("**/rest/v1/rpc/hrd_baca_bulan_jadwal", (route) => {
    const { p_bulan } = route.request().postDataJSON();
    const periode = [bulanAcuanJadwal(p_bulan), p_bulan.slice(0, 7)];
    const dalamPeriode = (tanggal: string) => periode.includes(tanggal.slice(0, 7));
    return route.fulfill({ json: { bulan: p_bulan,
      omzet: bulan.omzet.filter(({ tanggal }) => dalamPeriode(tanggal)),
      abaikan: bulan.abaikan.filter(dalamPeriode),
      tanggal_merah: bulan.tanggal_merah.filter(({ tanggal }) => dalamPeriode(tanggal)),
    } });
  });
  await page.route("**/rest/v1/rpc/hrd_simpan_pengaturan_jadwal", (route) => {
    const kiriman = route.request().postDataJSON().data as SimpanJadwal;
    if (kiriman.tab === "denda") data.denda.aturan = kiriman.aturan;
    else data.kebutuhan.aturan = kiriman.aturan;
    return route.fulfill({ status: 204 });
  });
  await page.route("**/rest/v1/rpc/hrd_impor_omzet_jadwal", (route) => {
    const kiriman = route.request().postDataJSON() as { data: {
      outlet_id: string; hari: { tanggal: string; omzet: number; transaksi: number }[];
    }[] };
    berkas.push(kiriman);
    for (const { outlet_id, hari } of kiriman.data) {
      for (const r of hari) {
        bulan.omzet = bulan.omzet.filter((o) => o.tanggal !== r.tanggal || o.outlet_id !== outlet_id);
        bulan.omzet.push({ ...r, outlet_id, diubah_pada: "2026-12-05" });
      }
    }
    data.bulan_omzet = [...new Set(bulan.omzet.map(({ tanggal }) => tanggal.slice(0, 7) + "-01"))];
    return route.fulfill({ json: kiriman.data.reduce((jumlah, { hari }) => jumlah + hari.length, 0) });
  });
  await page.route("**/rest/v1/rpc/hrd_abaikan_omzet_jadwal", (route) => {
    const { p_tanggal, p_abaikan } = route.request().postDataJSON();
    bulan.abaikan = p_abaikan ? [p_tanggal] : [];
    return route.fulfill({ status: 204 });
  });
  await page.route("**/rest/v1/rpc/hrd_ubah_tanggal_merah_jadwal", (route) => {
    const { p_tanggal, p_keterangan } = route.request().postDataJSON();
    bulan.tanggal_merah = bulan.tanggal_merah.filter((r) => r.tanggal !== p_tanggal);
    if (p_keterangan) bulan.tanggal_merah.push({
      tanggal: p_tanggal, keterangan: p_keterangan, sumber: "hrd",
    } satisfies TanggalMerah);
    return route.fulfill({ status: 204 });
  });
  return { data, bulan, berkas };
}

function fileMajoo(nama: string, omzet: number, totalFile = omzet, tanggal = tanggalOmzet) {
  const excel = createRequire(process.cwd() + "/apps/web/package.json")("xlsx") as typeof import("../apps/web/node_modules/xlsx");
  const buku = excel.utils.book_new();
  excel.utils.book_append_sheet(buku, excel.utils.aoa_to_sheet([
    ["Total Transaksi", 1], ["Total Penjualan", totalFile],
    ["No Transaksi", "Waktu Bayar", "Outlet", "Total Penjualan (Rp)"],
    ["uji-01", tanggal, nama, omzet],
    ["uji-01", tanggal, nama, omzet],
  ]), "Detail Penjualan");
  return { name: "p50-" + nama.slice(-1) + ".xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: excel.write(buku, { type: "buffer", bookType: "xlsx" }) as Buffer };
}

test.describe("HRD · Pengaturan jadwal", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")) });

  test("P76 · Omzet Majoo mengembalikan periode yang disaring ke bulan acuan", async ({ page }) => {
    const { data } = await fixture(page);
    data.bulan_omzet = ["2026-10-01"];
    await page.goto(alamat + "?tab=omzet");
    const periode = page.getByRole("button", { name: "Periode omzet", exact: true });
    await periode.click();
    await expect(page.getByRole("group", { name: "Bulan 2026" }).getByRole("button")).toHaveCount(12);
    await expect(page.getByRole("button", { name: "September 2026", exact: true })).toBeDisabled();
    const oktober = page.getByRole("button", { name: "Oktober 2026", exact: true });
    await oktober.focus();
    await page.keyboard.press("Enter");
    await tabel(page).getByRole("button", { name: "Hapus pencarian dan filter" }).click();
    await expect(periode).toContainText("November 2026");
    await expect(tabel(page).getByText("Belum ada data omzet pada periode ini", { exact: true })).toBeVisible();
  });

  test("P76 · popup Majoo membuka pemilih berkas hanya setelah dikonfirmasi", async ({ page }, info) => {
    await fixture(page);
    await page.goto(alamat + "?tab=omzet");
    const pemicu = page.getByRole("toolbar", { name: "Pencarian dan filter Omzet harian" })
      .getByRole("button", { name: "Pilih berkas Majoo" });
    let pilih = 0;
    page.on("filechooser", () => { pilih += 1; });
    await pemicu.click();
    const dialog = page.getByRole("dialog", { name: "Sebelum pilih berkas Majoo" });
    const batal = dialog.getByRole("button", { name: "Batal", exact: true });
    await expect(batal).toBeFocused();
    await expect(dialog).toContainText("Pilih berkas Detail Penjualan (.xlsx) dari Majoo, satu berkas untuk satu Outlet.");
    await expect(dialog).toContainText("Tanda pada satu tanggal berlaku untuk semua Outlet.");
    expect(pilih).toBe(0);
    const folder = process.env.P76_GAMBAR;
    if (folder && info.project.name.startsWith("chromium-")) {
      await mkdir(folder, { recursive: true });
      await page.emulateMedia({ colorScheme: "light" });
      await page.screenshot({ path: folder + "/popup-majoo-" + page.viewportSize()!.width + "-terang.png",
        animations: "disabled", fullPage: true });
    }
    await batal.click();
    await expect(dialog).toHaveCount(0);
    await expect(pemicu).toBeFocused();
    expect(pilih).toBe(0);
    await tabel(page).getByRole("button", { name: "Pilih berkas Majoo" }).click();
    const janjiBerkas = page.waitForEvent("filechooser");
    await dialog.getByRole("button", { name: "Pilih berkas", exact: true }).click();
    const berkas = await janjiBerkas;
    await expect(dialog).toHaveCount(0);
    expect(pilih).toBe(1);
    await berkas.setFiles(fileMajoo("Outlet Uji A", 2000000));
    await expect(page.getByRole("dialog", { name: "Konfirmasi impor omzet Majoo" })).toBeVisible();
  });

  test("Denda batal dan simpan, tangga menolak ambang ganda, saklar dapat disimpan", async ({ page }, info) => {
    await fixture(page);
    await page.goto(alamat);
    await bukaTab(page, "Denda telat");
    await expect(tabel(page).getByText("Rp25.000", { exact: true })).toBeVisible();
    await expect(pagination(page)).toHaveCount(0);
    await gambar(page, info, "denda");
    await page.getByRole("button", { name: "Ubah Telat ringan" }).click();
    const dendaRingan = page.getByRole("textbox", { name: "Denda tingkat 1" });
    await expect(dendaRingan).toHaveValue("5.000");
    const kotakDenda = (await dendaRingan.boundingBox())!;
    const kotakAksi = (await tabel(page).getByRole("columnheader", { name: "Aksi", exact: true }).boundingBox())!;
    expect(kotakDenda.width).toBeGreaterThanOrEqual(79);
    expect(kotakDenda.x + kotakDenda.width).toBeLessThanOrEqual(kotakAksi.x);
    await gambar(page, info, "denda-ubah");
    await page.getByRole("textbox", { name: "Denda tingkat 1" }).fill("7000");
    await page.getByRole("button", { name: "Batal", exact: true }).click();
    await expect(page.getByRole("alertdialog")).toHaveAccessibleName("Buang perubahan?");
    await page.getByRole("button", { name: "Buang", exact: true }).click();
    await expect(tabel(page).getByText("Rp5.000", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Ubah Telat ringan" }).click();
    await page.getByRole("textbox", { name: "Denda tingkat 1" }).fill("7000");
    await simpan(page).click();
    await expect(page.getByText("Denda telat tersimpan.", { exact: true })).toHaveCount(1);
    await expect(tabel(page).getByText("Rp7.000", { exact: true })).toBeVisible();

    await bukaTab(page, "Kebutuhan orang");
    const kasir = page.getByRole("switch", { name: "Hari tanpa Kasir" });
    await expect(kasir).not.toBeChecked();
    await gambar(page, info, "tangga");
    await page.getByRole("button", { name: "Ubah tangga 1" }).click();
    await gambar(page, info, "tangga-ubah");
    await page.getByRole("textbox", { name: "Ambang omzet 3" }).fill("1700000");
    await simpan(page).click();
    await expect(page.getByText(/Ambang omzet harus/)).toBeVisible();
    await page.getByRole("textbox", { name: "Ambang omzet 3" }).fill("2400000");
    await kasir.click();
    await simpan(page).click();
    await expect(kasir).toBeChecked();
    await expect(page.getByText("Kebutuhan orang tersimpan.", { exact: true })).toHaveCount(1);
  });

  test("dua Majoo direkonsiliasi, diimpor ulang, lalu Abaikan berlaku di semua Outlet", async ({ page }, info) => {
    const { berkas } = await fixture(page);
    await page.goto(alamat);
    await bukaTab(page, "Omzet Majoo");
    await expect(tabel(page).getByText("Belum ada data omzet pada periode ini")).toBeVisible();
    const pilihBerkas = page.locator('input[type="file"][aria-label="Berkas Majoo"]');
    const dialog = page.getByRole("dialog", { name: "Konfirmasi impor omzet Majoo" });
    const simpanImpor = dialog.getByRole("button", { name: "Simpan", exact: true });
    const batalImpor = dialog.getByRole("button", { name: "Batal", exact: true });
    const detail = dialog.locator("details");
    const angka = (label: string, nilai: number, indeks = 0) => detail.nth(indeks).locator("dl > div")
      .filter({ has: page.getByText(label, { exact: true }) }).locator("dd").getByText(String(nilai), { exact: true });

    await pilihBerkas.setInputFiles(fileMajoo("Outlet Uji A", 2000000, 1000000));
    await expect(dialog.getByText("Beda", { exact: true })).toBeVisible();
    await expect(simpanImpor).toBeDisabled();
    await batalImpor.click();
    expect(berkas).toHaveLength(0);
    await pilihBerkas.setInputFiles({ name: "format-salah.xlsx", mimeType: "application/octet-stream", buffer: Buffer.from("Uji") });
    await expect(dialog.getByText(/Berkas ini bukan Excel/)).toBeVisible();
    await batalImpor.click();

    const file = [fileMajoo("Outlet Uji A", 2000000), fileMajoo("Outlet Uji B", 3800000)];
    await pilihBerkas.setInputFiles(file);
    await expect(dialog.getByText("Cocok", { exact: true })).toHaveCount(2);
    await expect(angka("Hari baru", 1)).toBeVisible();
    await expect(angka("Akan menimpa", 0)).toBeVisible();
    await expect(angka("Sama", 0)).toBeVisible();
    await gambar(page, info, "omzet-impor-baru");
    await simpanImpor.click();
    await expect(dialog).toHaveCount(0);
    await expect(tabel(page).getByRole("row")).toHaveCount(2);
    await expect(tabel(page).getByRole("columnheader")).toHaveText(["Tanggal", "Abaikan", "Transaksi", "Omzet"]);
    await expect(tabel(page).getByText("Rp2.000.000")).toBeVisible();
    const outletA = page.getByRole("tab", { name: "01 · Outlet Uji A" });
    const outletB = page.getByRole("tab", { name: "02 · Outlet Uji B" });
    const abaikan = page.getByRole("switch", { name: /^Abaikan/ });
    await abaikan.click();
    await outletB.click();
    await expect(abaikan).toBeChecked();
    await expect(tabel(page).getByText("Rp3.800.000")).toBeVisible();

    await pilihBerkas.setInputFiles(file);
    await expect(angka("Sama", 1)).toBeVisible();
    await expect(angka("Akan menimpa", 0)).toBeVisible();
    await simpanImpor.click();
    await expect(dialog).toHaveCount(0);
    const pesan = page.getByText("Impor omzet selesai. 2 baris harian diproses.", { exact: true });
    await expect(pesan).toHaveCount(1);
    expect(berkas).toHaveLength(2);
    expect(berkas[1]).toEqual(berkas[0]);
    await expect(abaikan).toBeChecked();

    const duplikat = { ...fileMajoo("Outlet Uji A", 2100000), name: "p50-A-duplikat.xlsx" };
    await pilihBerkas.setInputFiles([file[0]!, duplikat]);
    await expect(detail).toHaveCount(2);
    await expect(detail.nth(0)).toContainText(file[0]!.name);
    await expect(detail.nth(1)).toContainText(duplikat.name);
    await expect(dialog.getByText("Outlet berulang", { exact: true })).toHaveCount(2);
    await expect(angka("Hari baru", 0)).toBeVisible();
    await expect(angka("Akan menimpa", 0)).toBeVisible();
    await expect(angka("Sama", 1)).toBeVisible();
    await expect(angka("Hari baru", 0, 1)).toBeVisible();
    await expect(angka("Akan menimpa", 1, 1)).toBeVisible();
    await expect(angka("Sama", 0, 1)).toBeVisible();
    await expect(simpanImpor).toBeDisabled();
    if (process.env.P50_GAMBAR && info.project.name.startsWith("chromium")) {
      await gambar(page, info, "omzet-impor-duplikat");
      await detail.nth(1).locator("dl").scrollIntoViewIfNeeded();
      await gambar(page, info, "omzet-impor-duplikat-rinci");
    }
    await batalImpor.click();
    await expect(dialog).toHaveCount(0);
    expect(berkas).toHaveLength(2);
    await expect(tabel(page).getByText("Rp2.000.000")).toBeVisible();

    await pilihBerkas.setInputFiles([fileMajoo("Outlet Uji A", 2100000), file[1]!]);
    await expect(angka("Hari baru", 0)).toBeVisible();
    await expect(angka("Akan menimpa", 1)).toBeVisible();
    await expect(angka("Sama", 0)).toBeVisible();
    await expect(dialog.getByText(/^Data omzet lama pada tanggal/)).toBeVisible();
    await gambar(page, info, "omzet-impor-menimpa");
    await simpanImpor.click();
    await expect(dialog).toHaveCount(0);
    await expect(abaikan).toBeChecked();
    await expect(tabel(page).getByText("Rp2.100.000")).toBeVisible();
    expect(berkas).toHaveLength(3);
    await expect(pesan).toHaveCount(1);
    await gambar(page, info, "omzet-harian");

    await bukaTab(page, "Butuh per hari");
    await expect(tabel(page).getByText("Belum ada data omzet", { exact: true })).toHaveCount(3);
    await bukaTab(page, "Omzet Majoo");
    await page.getByRole("switch", { name: /^Abaikan/ }).first().click();
    await outletB.click();
    await expect(abaikan).not.toBeChecked();
    await outletA.click();
    await bukaTab(page, "Butuh per hari");
    await expect(tabel(page).getByText("Belum ada data omzet", { exact: true })).toHaveCount(1);
    await expect(tabel(page).getByText("Central Kitchen")).toHaveCount(0);
    await expect(tabel(page).getByRole("row").filter({ hasText: "Outlet Uji A" }).getByRole("cell").nth(2)).toHaveText("4");
    await gambar(page, info, "butuh-per-hari");
    if (page.viewportSize()?.width === 360) {
      const wadah = tabel(page).locator("..");
      const kepala = tabel(page).getByRole("columnheader", { name: "Outlet" });
      const awal = (await kepala.boundingBox())!.x;
      await wadah.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
      await expect.poll(() => wadah.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
      expect(Math.abs((await kepala.boundingBox())!.x - awal)).toBeLessThan(2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    }
  });

  test("P84 · Omzet memilih bulan dan Outlet dari tanggal impor terbaru", async ({ page }, info) => {
    const { data, berkas } = await fixture(page);
    data.bulan_omzet = ["2026-10-01"];
    await page.goto(alamat);
    await bukaTab(page, "Omzet Majoo");
    const pemilih = page.getByRole("button", { name: "Periode omzet", exact: true });
    await pemilih.click();
    await page.getByRole("button", { name: "Oktober 2026", exact: true }).click();
    await expect(pemilih).toContainText("Oktober 2026");
    await expect(page.getByRole("tab", { name: "01 · Outlet Uji A" })).toHaveAttribute("aria-selected", "true");
    await page.locator('input[type="file"][aria-label="Berkas Majoo"]').setInputFiles([
      fileMajoo("Outlet Uji A", 2000000, 2000000, "2026-10-31"),
      fileMajoo("Outlet Uji B", 3800000),
    ]);
    const dialog = page.getByRole("dialog", { name: "Konfirmasi impor omzet Majoo" });
    await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    expect(berkas).toHaveLength(1);
    await expect(pemilih).toContainText("November 2026");
    await expect(page.getByRole("tab", { name: "02 · Outlet Uji B" })).toHaveAttribute("aria-selected", "true");
    await expect(tabel(page).getByText("Rp3.800.000")).toBeVisible();
    await expect(page.getByText("Impor omzet selesai. 2 baris harian diproses.", { exact: true })).toHaveCount(1);
    await gambar(page, info, "omzet-periode-terbaru");

    await pemilih.click();
    await page.getByRole("button", { name: "Oktober 2026", exact: true }).click();
    await page.getByRole("tab", { name: "01 · Outlet Uji A" }).click();
    await expect(tabel(page).getByText("Rp2.000.000")).toBeVisible();
  });

  test("bulan hanya muncul di tab Tanggal merah dan HRD dapat menambah serta menghapus", async ({ page }, info) => {
    await fixture(page);
    await page.goto(alamat);
    await expect(page.getByRole("button", { name: "Bulan tanggal merah", exact: true })).toHaveCount(0);
    await bukaTab(page, "Tanggal merah");
    await expect(tabel(page).getByText("Google", { exact: true })).toBeVisible();
    await gambar(page, info, "tanggal-merah");
    const periode = page.getByRole("button", { name: "Bulan tanggal merah", exact: true });
    const januari = page.getByRole("button", { name: "Januari 2027", exact: true });
    await periode.click();
    await gambar(page, info, "pemilih-bulan");
    await page.getByRole("button", { name: "Tahun berikutnya" }).click();
    await januari.click();
    await expect(tabel(page).getByText("Tidak ada hasil yang cocok", { exact: true })).toBeVisible();
    await tabel(page).getByRole("button", { name: "Hapus pencarian dan filter" }).click();
    await expect(periode).toContainText("Desember 2026");
    await expect(tabel(page).getByText("Libur Kalender Uji")).toBeVisible();
    await periode.click();
    await page.getByRole("button", { name: "Tahun berikutnya" }).click();
    await januari.click();
    await page.getByRole("button", { name: "Tambah tanggal" }).click();
    const dialog = page.getByRole("dialog", { name: "Tambah tanggal merah" });
    await dialog.getByRole("textbox", { name: "Keterangan" }).fill("Libur Khusus Uji");
    await gambar(page, info, "tanggal-merah-tambah");
    await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
    const baris = tabel(page).getByRole("row").filter({ hasText: "Libur Khusus Uji" });
    await expect(baris.getByText("HRD", { exact: true })).toBeVisible();
    const tanggalBaris = await baris.getByRole("cell").first().innerText();
    await baris.getByRole("button", { name: /^Hapus/ }).click();
    const hapus = page.getByRole("alertdialog", { name: "Hapus tanggal merah?", exact: true });
    await expect(hapus.locator("dd")).toHaveText([tanggalBaris, "Libur Khusus Uji"]);
    await hapus.getByRole("button", { name: "Ya, hapus" }).click();
    await expect(baris).toHaveCount(0);
    await expect(page.getByText("Tanggal merah dihapus.", { exact: true })).toHaveCount(1);
  });
});

test.describe("Manager · Pengaturan jadwal", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

  test("tetap baca saja pada tab selain Jam Kerja", async ({ page, context }, info) => {
    await page.goto(alamat);
    await bukaTab(page, "Denda telat");
    await expect(tabel(page).getByText("Rp5.000", { exact: true })).toBeVisible();
    await expect(tabel(page).getByRole("button", { name: /^Ubah/ })).toHaveCount(0);
    await bukaTab(page, "Kebutuhan orang");
    await expect(tabel(page).getByRole("button", { name: /^Ubah/ })).toHaveCount(0);
    await expect(page.getByRole("switch", { name: "Hari tanpa Kasir" })).toBeDisabled();
    await bukaTab(page, "Omzet Majoo");
    await expect(page.getByRole("button", { name: "Pilih berkas Majoo" })).toHaveCount(0);
    await bukaTab(page, "Tanggal merah");
    await expect(page.getByRole("button", { name: "Tambah tanggal" })).toHaveCount(0);

    if (!info.project.name.startsWith("chromium")) return;
    const supplier = await context.newPage();
    const lepas = await contohPagination(supplier, "supplier");
    try {
      await supplier.goto("/central-kitchen/supplier/");
      await expect(pagination(supplier)).toBeVisible();
      const posisi = async (layar: Page) => Promise.all([
        layar.getByRole("heading", { level: 1 }).boundingBox(),
        layar.getByRole("main").getByRole("toolbar", { name: /Pencarian dan filter/ }).boundingBox(),
        tabel(layar).locator("..").boundingBox(),
        pagination(layar).count().then((ada) => ada ? pagination(layar).boundingBox() : null),
      ]);
      const [jadwal, acuan] = await Promise.all([posisi(page), posisi(supplier)]);
      await info.attach("Posisi Pengaturan jadwal dan Supplier", {
        body: JSON.stringify({ jadwal, supplier: acuan }), contentType: "application/json",
      });
      for (const i of [0, 1, 2]) expect(Math.abs(jadwal[i]!.x - acuan[i]!.x)).toBeLessThanOrEqual(2);
      expect(jadwal[3]).toBeNull();
    } finally {
      await lepas();
      await supplier.close();
    }
  });
});
