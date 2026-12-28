import { expect, test, type Locator, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";
import type { DataJadwal, KirimanJadwal } from "../apps/web/app/head-office/jadwal/data";
import { TANGGA_AWAL } from "../packages/domain/src/hrd/kebutuhan-jadwal";

const hariIni = "2026-12-21";
const tanggalMerah = "2026-12-25";
const alamat = "/head-office/jadwal/";
const daftarOutlet = [
  { id: "00", nama: "Central Kitchen" }, { id: "01", nama: "Outlet Uji 1" }, { id: "02", nama: "Outlet Uji 2" },
  { id: "03", nama: "Outlet Uji 3" }, { id: "04", nama: "Outlet Uji 4" }, { id: "05", nama: "Outlet Uji 5" },
];
const spv = { id: "UJI-SPV", nama: "Spv Contoh", jabatan: "SPV", outlet_asal: "01", jenis_kelamin: null, tampil: true };
const wakil = { ...spv, id: "UJI-WAKIL", nama: "Wakil Contoh", jabatan: "Wakil SPV" };
const kasir = { ...spv, id: "UJI-KASIR", nama: "Kasir Contoh", jabatan: "Kasir", outlet_asal: "03", jenis_kelamin: "Perempuan" };
const ck = { ...spv, id: "UJI-CK", nama: "Karyawan CK Contoh", jabatan: "Staff", outlet_asal: "00" };
const aktif = { id: 1, berlaku_mulai: hariIni };
const anggotaAwal = [{ ...spv, pola: "1111111" }, { ...wakil, pola: "1111111" }];

async function gambar(page: Page, nama: string) {
  const folder = process.env.P49_GAMBAR;
  if (!folder || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()?.width + "-terang.png",
    animations: "disabled", fullPage: true });
}

async function namaTetapBeku(tabel: Locator) {
  const hasil = await tabel.evaluate((elemen) => {
    const wadah = elemen.closest<HTMLElement>("[data-slot=table-container]")!;
    const gulir = getComputedStyle(wadah).overflowX === "visible" ? wadah.closest<HTMLElement>('[role="region"]')! : wadah;
    const sel = elemen.querySelector("tbody tr td")!;
    const posisiAwal = sel.getBoundingClientRect().x;
    gulir.scrollLeft = gulir.scrollWidth;
    const nilai = [gulir.scrollLeft, Math.abs(posisiAwal - sel.getBoundingClientRect().x)];
    gulir.scrollLeft = 0;
    return nilai;
  });
  expect(hasil[0]).toBeGreaterThan(0);
  expect(hasil[1]).toBeLessThanOrEqual(1);
}

const rpc = (page: Page, nama: string, hasil: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (route) => route.fulfill({ json: hasil }));

async function dataP49(page: Page, tanggalHariIni = hariIni) {
  let kiriman: KirimanJadwal | undefined;
  await page.route("**/rest/v1/rpc/hrd_jadwal_pengelola", (route) => {
    const outlet = route.request().postDataJSON()?.p_outlet ?? "01";
    const isian = kiriman?.outlet_id === outlet ? kiriman : undefined;
    const calon = [spv, wakil, kasir, ck];
    const hariWIB = new Date(Date.parse(tanggalHariIni + "T00:00:00Z") - 86_400_000).toISOString().slice(0, 10);
    const data: DataJadwal = {
      hari_ini: hariWIB, paling_cepat: tanggalHariIni, boleh_ubah: true, outlet_id: outlet, outlet: daftarOutlet,
      versi: outlet === "01" ? { id: isian ? 2 : 1, berlaku_mulai: tanggalHariIni } : null,
      versi_berikutnya: null, versi_berikutnya_id: null,
      revisi: outlet === "01" ? (isian ? 2 : 1) : null,
      anggota: isian ? isian.anggota.map(({ id, pola }) => ({ ...calon.find((orang) => orang.id === id)!, pola }))
        : outlet === "01" ? anggotaAwal : [],
      calon,
      jam: outlet === "00" ? { jam_masuk: "07:00:00", jam_pulang: "15:00:00" }
        : { jam_masuk: "10:15:00", jam_pulang: "22:15:00" },
    };
    return route.fulfill({ json: data });
  });
  await rpc(page, "hrd_baca_pengaturan_jadwal", {
    kebutuhan: { aturan: { tangga: TANGGA_AWAL, pengali_merah: 1.3, libur_berurutan: true, cek_kasir: false } },
  });
  await rpc(page, "hrd_baca_bulan_jadwal", {
    bulan: "2026-12-01", abaikan: [], tanggal_merah: [{ tanggal: tanggalMerah }],
    omzet: Array.from({ length: 7 }, (_, i) => ({
      tanggal: "2026-11-" + String(i + 2).padStart(2, "0"), omzet: 2_350_000, outlet_id: "01",
    })),
  });
  await rpc(page, "hrd_jadwal_lintas", [{ id: kasir.id, outlet_id: "03", tanggal: tanggalMerah }]);
  await page.route("**/rest/v1/rpc/hrd_jadwal_simpan", (route) => {
    kiriman = route.request().postDataJSON().data;
    return route.fulfill({ json: 2 });
  });
  await page.route("**/rest/v1/rpc/hrd_jadwal_riwayat", (route) => {
    const id = route.request().postDataJSON()?.p_versi;
    const lama = { ...aktif, peran_penyimpan: "hrd", disimpan_pada: "2026-12-20T03:00:00Z", alasan: "Pola awal uji",
      perubahan: anggotaAwal.map((orang) => ({ sebelum: null, sesudah: orang })), status: kiriman ? "Diganti" : "Aktif" };
    const baru = { ...lama, id: 2, disimpan_pada: "2026-12-21T02:00:00Z", alasan: kiriman?.alasan ?? "", status: "Direncanakan",
      perubahan: [
        { sebelum: anggotaAwal[0], sesudah: { ...spv, pola: "0011111" } },
        { sebelum: anggotaAwal[1], sesudah: { ...wakil, pola: "1110011" } },
        { sebelum: null, sesudah: { ...kasir, pola: "1101111" } },
      ] };
    return route.fulfill({ json: id ? { ...lama, anggota: anggotaAwal } : kiriman ? [baru, lama] : [lama] });
  });
  return { kiriman: () => kiriman };
}

test.describe("P49 Jadwal Head Office", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")) });

  test("P84 · Analisa tertutup lagi setelah kembali ke Jadwal", async ({ page }) => {
    await dataP49(page);
    await page.goto(alamat);
    const analisa = page.getByRole("region", { name: "Analisa kebutuhan tim" });
    const tombol = analisa.getByRole("button", { name: "Analisa kebutuhan tim", exact: true });
    const rincian = analisa.getByRole("table", { name: "Kebutuhan tim" });
    await expect(tombol).toHaveAttribute("aria-expanded", "false");
    await tombol.click();
    await expect(rincian).toBeVisible();
    await page.getByRole("link", { name: "Pengaturan jadwal", exact: true }).last().click();
    await page.getByRole("link", { name: "Kembali ke Jadwal", exact: true }).click();
    await expect(tombol).toHaveAttribute("aria-expanded", "false");
    await expect(rincian).toHaveCount(0);
  });

  test("HRD melihat analisa, menerapkan pola, mengonfirmasi lintas Outlet dan membuka versi lama", async ({ page }) => {
    const data = await dataP49(page);
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(alamat);
    const tabel = page.getByRole("table", { name: "Pola kerja mingguan" });
    const analisa = page.getByRole("region", { name: "Analisa kebutuhan tim" });
    await expect(page.getByRole("searchbox", { name: "Cari nama", exact: true })).toHaveCount(0);
    await expect(tabel.getByRole("rowheader", { name: "Kebutuhan", exact: true })).toBeVisible();
    await expect(page.getByRole("tablist", { name: "Outlet" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Pengaturan jadwal", exact: true }).last())
      .toHaveAttribute("href", "/head-office/pengaturan-jadwal/");
    await expect(analisa.getByText("Ideal 6 orang", { exact: false })).toBeVisible();
    await gambar(page, "jadwal-ringkas");
    await analisa.getByRole("button", { name: "Analisa kebutuhan tim", exact: true }).click();
    const rincian = analisa.getByRole("table", { name: "Kebutuhan tim" });
    await expect(rincian.getByText("Tanggal merah")).toBeVisible();
    const jumat = rincian.getByRole("row", { name: /Jum.*Tanggal merah/ });
    await expect(jumat.getByRole("cell").nth(2)).toHaveText("5");
    if (page.viewportSize()!.width === 360) {
      await namaTetapBeku(tabel);
      await namaTetapBeku(rincian);
    }
    await gambar(page, "jadwal-analisa");

    await tabel.getByRole("button", { name: "Spv Contoh, Jum, Masuk" }).click();
    await expect(jumat.getByRole("cell").nth(3)).toHaveText("1");

    await page.getByRole("button", { name: "Tambah orang", exact: true }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("searchbox", { name: "Cari karyawan" }).fill("kasir");
    await expect(dialog.getByRole("row", { name: /Spv Contoh/ })).toHaveCount(0);
    expect(await dialog.evaluate((elemen) => elemen.scrollWidth - elemen.clientWidth)).toBeLessThanOrEqual(1);
    await gambar(page, "jadwal-tambah");
    await dialog.getByRole("button", { name: "Tambah Kasir Contoh" }).click();
    await expect(dialog).toContainText("terdaftar di Outlet Uji 3");
    await gambar(page, "jadwal-tambah-cek");
    await dialog.getByRole("button", { name: "Tetap tambahkan" }).click();
    for (const hari of ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]) {
      await expect(tabel.getByRole("button", { name: "Kasir Contoh, " + hari + ", Libur" })).toBeVisible();
    }

    await page.getByRole("button", { name: "Pakai pola contoh" }).click();
    await dialog.getByRole("radio", { name: "3 orang" }).or(dialog.getByRole("button", { name: "3 orang" })).click();
    const pratinjau = dialog.getByRole("table", { name: "Pratinjau pola contoh" });
    await expect(pratinjau.getByRole("row")).toHaveCount(4);
    await expect(dialog.getByRole("button", { name: "Kolom", exact: true })).toBeVisible();
    await expect(dialog.getByRole("navigation", { name: "Pagination tabel" })).toHaveCount(0);
    if (page.viewportSize()!.width === 360) await namaTetapBeku(pratinjau);
    await gambar(page, "jadwal-pola");
    await dialog.getByRole("button", { name: "Pakai pola 3 orang" }).click();
    await expect(tabel.getByRole("button", { name: "Kasir Contoh, Jum, Masuk" })).toBeVisible();
    await tabel.getByRole("button", { name: /peringatan Kasir Contoh/ }).click();
    await expect(page.getByText(/Masuk juga di Outlet 03 pada 2026-12-25/)).toBeVisible();
    await page.keyboard.press("Escape");

    const simpan = page.getByRole("button", { name: "Simpan versi", exact: true });
    await expect(simpan).toBeDisabled();
    await page.getByRole("textbox", { name: "Alasan", exact: true }).fill("Rotasi Outlet uji");
    await simpan.click();
    await expect(page.getByText(/Versi jadwal disimpan.*Berlaku mulai/)).toHaveCount(1);
    expect(data.kiriman()).toMatchObject({
      outlet_id: "01", berlaku_mulai: hariIni, alasan: "Rotasi Outlet uji", revisi: 1,
      anggota: [{ id: spv.id, pola: "0011111" }, { id: wakil.id, pola: "1110011" }, { id: kasir.id, pola: "1101111" }],
    });

    await page.getByRole("button", { name: "Riwayat versi", exact: true }).click();
    const riwayat = page.getByRole("table", { name: "Riwayat versi", exact: true });
    await expect(riwayat.getByRole("row").filter({ hasText: "Diganti" })).toContainText("Pola awal uji");
    await expect(riwayat.getByRole("row").filter({ hasText: "Rotasi Outlet uji" })).toContainText("Tambah Kasir Contoh");
    await expect(page.getByRole("navigation", { name: "Pagination tabel" })).toHaveCount(0);
    await gambar(page, "jadwal-versi");
    await riwayat.getByRole("row").filter({ hasText: "Diganti" }).getByRole("button", { name: /Lihat versi/ }).click();
    const snapshot = dialog.getByRole("table", { name: "Snapshot versi jadwal" });
    await expect(snapshot.getByText(spv.nama, { exact: true })).toBeVisible();
    await expect(snapshot.getByText(kasir.nama, { exact: true })).toHaveCount(0);
    await expect(snapshot.getByRole("button", { name: /Masuk|Libur/ })).toHaveCount(0);
    await gambar(page, "jadwal-versi-snapshot");
  });

  test("P49 menyegarkan konteks roster tanpa mengganti anggota draf dan memakai omzet tiap bulan", async ({ page }) => {
    const data = await dataP49(page);
    await page.emulateMedia({ colorScheme: "light" });
    const tanggalDraf = "2026-12-29";
    const baru = { ...kasir, pola: "0111110" };
    const keluar = { ...spv, pola: "1111111", tampil: false };
    await page.route("**/rest/v1/rpc/hrd_jadwal_pengelola", (route) => {
      if (route.request().postDataJSON()?.p_tanggal !== tanggalDraf) return route.fallback();
      const kiriman = data.kiriman();
      return route.fulfill({ json: {
        hari_ini: "2026-12-20", paling_cepat: hariIni, boleh_ubah: true, outlet_id: "01", outlet: daftarOutlet,
        versi: { id: kiriman ? 3 : 2, berlaku_mulai: tanggalDraf }, versi_berikutnya: null, versi_berikutnya_id: null, revisi: kiriman ? 3 : 2,
        anggota: kiriman ? kiriman.anggota.map(({ id, pola }) => ({ ...(id === spv.id ? keluar : wakil), pola }))
          : [keluar, baru], calon: [baru, wakil], jam: null,
      } satisfies DataJadwal });
    });
    await page.route("**/rest/v1/rpc/hrd_baca_bulan_jadwal", (route) => {
      if (route.request().postDataJSON()?.p_bulan !== "2027-01-01") return route.fallback();
      return route.fulfill({ json: {
        bulan: "2027-01-01", abaikan: [], tanggal_merah: [{ tanggal: "2027-01-01" }],
        omzet: Array.from({ length: 7 }, (_, i) => ({
          tanggal: "2026-12-" + String(i + 14), omzet: 3_300_000, outlet_id: "01",
        })),
      } });
    });

    await page.goto(alamat);
    const tabel = page.getByRole("table", { name: "Pola kerja mingguan" });
    await page.locator("#jadwal-berlaku").click();
    await page.getByRole("button", { name: "29 Desember 2026", exact: true }).click();

    await expect(tabel.getByText(wakil.nama, { exact: true })).toBeVisible();
    const kepalaHari = tabel.getByRole("columnheader").filter({ hasText: /^(Sel|Rab|Kam|Jum|Sab|Min|Sen)/ });
    await expect(kepalaHari).toHaveText([
      /Sel\s*29 Des/, /Rab\s*30 Des/, /Kam\s*31 Des/, /Jum\s*1 Jan/, /Sab\s*2 Jan/, /Min\s*3 Jan/, /Sen\s*4 Jan/,
    ]);
    await expect(tabel.getByRole("button", { name: "Kasir Contoh, Sen, Libur" })).toHaveCount(0);
    await expect(tabel.getByRole("row", { name: /^Terjadwal/ }).getByRole("cell").nth(1)).toHaveText("1");
    await expect(tabel.getByRole("row", { name: /^Terjadwal/ }).getByRole("cell").nth(2)).toHaveText("1");
    const analisa = page.getByRole("region", { name: "Analisa kebutuhan tim" });
    await expect(analisa).toContainText("November 2026 dan Desember 2026");
    await analisa.getByRole("button", { name: "Analisa kebutuhan tim", exact: true }).click();
    const rincian = analisa.getByRole("table", { name: "Kebutuhan tim" });
    await expect(rincian.locator("tbody tr > td:first-child")).toHaveText([
      /^Sel\s*29 Des 2026/, /^Rab\s*30 Des 2026/, /^Kam\s*31 Des 2026/, /^Jum\s*1 Jan 2027/, /^Sab\s*2 Jan 2027/,
      /^Min\s*3 Jan 2027/, /^Sen\s*4 Jan 2027/,
    ]);
    await expect(rincian.getByRole("row", { name: /^Sel / }).getByRole("cell").nth(2)).toHaveText("4");
    const jumat = rincian.getByRole("row", { name: /^Jum / });
    await expect(jumat).toContainText("Tanggal merah");
    await expect(jumat.getByRole("cell").nth(2)).toHaveText("7");
    await expect(rincian.getByRole("row", { name: /^Sab / }).getByRole("cell").nth(2)).toHaveText("6");
    await gambar(page, "jadwal-pekan-lintas");
    if (process.env.P49_GAMBAR) {
      await tabel.getByRole("columnheader", { name: "Peringatan" }).evaluate((kepala) => {
        kepala.scrollIntoView({ block: "center", inline: "nearest" });
        const wadah = kepala.closest<HTMLElement>("[data-slot=table-container]")!;
        wadah.scrollLeft = kepala.getBoundingClientRect().width;
      });
      await gambar(page, "jadwal-tabel");
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    const wakilBaris = tabel.getByRole("row").filter({ hasText: wakil.nama });
    await wakilBaris.getByRole("cell").nth(2).getByRole("button", { name: "Wakil Contoh, Sel, Masuk" }).click();
    await expect(rincian.getByRole("row", { name: /^Sel / }).getByRole("cell").nth(3)).toHaveText("0");
    await expect(rincian.getByRole("row", { name: /^Sen / }).getByRole("cell").nth(3)).toHaveText("1");
    await page.getByRole("textbox", { name: "Alasan", exact: true }).fill("Rotasi mendatang");
    await page.getByRole("button", { name: "Simpan versi", exact: true }).click();
    const konfirmasi = page.getByRole("alertdialog");
    await expect(konfirmasi).toContainText(baru.nama);
    await konfirmasi.getByRole("button", { name: "Ganti jadwal" }).click();
    await expect(page.getByText(/Versi jadwal disimpan/)).toBeVisible();
    expect(data.kiriman()).toMatchObject({
      berlaku_mulai: tanggalDraf, revisi: 1,
      anggota: [{ id: keluar.id, pola: keluar.pola }, { id: wakil.id, pola: "1011111" }],
    });
    await expect(tabel.getByRole("button", { name: "Wakil Contoh, Sel, Libur" })).toBeVisible();
  });

  for (const { nama, tanggal, sabtu } of [
    { nama: "Sabtu", tanggal: "2026-12-26", sabtu: "26 Des 2026" },
    { nama: "Minggu", tanggal: "2026-12-27", sabtu: "2 Jan 2027" },
  ]) {
    test("P49 menghitung tujuh hari saat hari ini dan Berlaku mulai jatuh pada " + nama, async ({ page }) => {
      await dataP49(page, tanggal);
      await page.route("**/rest/v1/rpc/hrd_baca_bulan_jadwal", (route) => {
        if (route.request().postDataJSON()?.p_bulan !== "2027-01-01") return route.fallback();
        return route.fulfill({ json: {
          bulan: "2027-01-01", abaikan: [], tanggal_merah: [],
          omzet: Array.from({ length: 7 }, (_, i) => ({
            tanggal: "2026-12-" + String(i + 14), omzet: 2_350_000, outlet_id: "01",
          })),
        } });
      });
      await page.goto(alamat);
      await expect(page.locator("#jadwal-berlaku")).toHaveText(tanggal.slice(-2) + " Des 2026");
      const analisa = page.getByRole("region", { name: "Analisa kebutuhan tim" });
      await expect(analisa.getByText(/Ideal 6 orang/)).toBeVisible();
      await expect(analisa.getByRole("img", { name: "7 Kurang, 0 Pas, 0 Lebih" })).toBeVisible();
      await expect(page.getByRole("status").filter({ hasText: "Peringatan Outlet" }).getByRole("listitem").filter({ hasText: "Kurang 2 orang" })).toHaveCount(7);
      await analisa.getByRole("button", { name: "Analisa kebutuhan tim", exact: true }).click();
      const rincian = analisa.getByRole("table", { name: "Kebutuhan tim" });
      await expect(rincian.getByRole("row", { name: /^Sen / })).toContainText("28 Des 2026");
      await expect(rincian.getByRole("row", { name: /^Sab / })).toContainText(sabtu);
      for (const baris of await rincian.getByRole("row").filter({ has: page.getByRole("cell") }).all()) {
        await expect(baris.getByRole("cell").nth(2)).toHaveText("4");
        await expect(baris.getByRole("cell").nth(3)).toHaveText("2");
      }
      await page.getByRole("tab", { name: /00 · Central Kitchen/ }).click();
      const jumlah = page.getByRole("row", { name: /^Terjadwal/ }).getByRole("cell");
      await expect(jumlah.filter({ hasText: /^[01]$/ })).toHaveText(
        nama === "Sabtu" ? ["1", "0", "1", "1", "1", "1", "1"] : ["0", "1", "1", "1", "1", "1", "1"],
      );
    });
  }

  test("P49 membedakan tujuh hari Analisa dari batas versi jadwal", async ({ page }) => {
    await dataP49(page);
    await page.route("**/rest/v1/rpc/hrd_jadwal_pengelola", (route) => {
      const tanggal = route.request().postDataJSON()?.p_tanggal;
      if (!tanggal) return route.fallback();
      const versiBaru = tanggal >= tanggalMerah;
      return route.fulfill({ json: {
        hari_ini: "2026-12-20", paling_cepat: hariIni, boleh_ubah: true, outlet_id: "01", outlet: daftarOutlet,
        versi: versiBaru ? { id: 2, berlaku_mulai: tanggalMerah } : aktif,
        versi_berikutnya: versiBaru ? null : tanggalMerah, versi_berikutnya_id: versiBaru ? null : 2,
        revisi: 2, calon: [spv, wakil, kasir], jam: null,
        anggota: versiBaru ? [{ ...kasir, pola: "1111111" }] : anggotaAwal,
      } satisfies DataJadwal });
    });
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(alamat);
    await page.locator("#jadwal-berlaku").click();
    await page.getByRole("button", { name: "23 Desember 2026", exact: true }).click();
    const analisa = page.getByRole("region", { name: "Analisa kebutuhan tim" });
    await expect(analisa).toContainText("7 dari 7 hari dibandingkan");
    await expect(analisa.getByRole("img", { name: "7 Kurang, 0 Pas, 0 Lebih", exact: true })).toBeVisible();
    await expect(analisa).toContainText("Ideal 6 orang");
    await analisa.getByRole("button", { name: "Analisa kebutuhan tim", exact: true }).click();
    const rincian = analisa.getByRole("table", { name: "Kebutuhan tim" });
    const selasa = rincian.getByRole("row", { name: /^Sel / });
    await expect(selasa).toContainText("29 Des 2026");
    await expect(selasa).toContainText("Hanya simulasi");
    await expect(selasa.getByRole("cell").nth(3)).toHaveText("2");
    await expect(rincian.getByRole("row", { name: /^Rab / }).getByRole("cell").nth(3)).toHaveText("2");
    const jumat = rincian.getByRole("row", { name: /^Jum / });
    await expect(jumat).toContainText("25 Des 2026");
    await expect(jumat).toContainText("Hanya simulasi");
    await expect(jumat.getByRole("cell").nth(2)).toHaveText("5");
    await expect(jumat.getByRole("cell").nth(3)).toHaveText("2");
    const matriks = page.getByRole("table", { name: "Pola kerja mingguan" });
    await expect(matriks.getByRole("columnheader", { name: "Jum 25 Des" })).toHaveJSProperty("cellIndex", 4);
    await expect(matriks.getByRole("row", { name: /^Terjadwal/ }).getByRole("cell").nth(3)).toHaveText("2");
    await expect(matriks.getByRole("row", { name: /^Kebutuhan/ }).getByRole("cell").nth(3)).toHaveText("5");
    await expect(page.getByText(/Versi #2 berlaku mulai 25 Des 2026.*hanya simulasi/)).toHaveCount(1);
    await gambar(page, "jadwal-rentang-draf");

    await page.locator("#jadwal-berlaku").click();
    await page.getByRole("button", { name: "25 Desember 2026", exact: true }).click();
    await expect(analisa.getByText(/Ideal 6 orang/)).toBeVisible();
    await expect(jumat.getByRole("cell").nth(3)).toHaveText("2");
    await expect(jumat).toContainText("Jika disimpan");
  });

  test("P49 menampilkan konflik meski satu bulan omzet atau aturan gagal dimuat", async ({ page }) => {
    await dataP49(page);
    let aturanGagal = false;
    await page.route("**/rest/v1/rpc/hrd_baca_pengaturan_jadwal", (route) => aturanGagal
      ? route.fulfill({ status: 500, json: { message: "Aturan uji gagal" } }) : route.fallback());
    await page.route("**/rest/v1/rpc/hrd_baca_bulan_jadwal", (route) => {
      if (route.request().postDataJSON()?.p_bulan !== "2027-01-01") return route.fallback();
      return route.fulfill({ status: 500, json: { message: "Omzet uji gagal" } });
    });
    await rpc(page, "hrd_jadwal_lintas", [{ id: spv.id, outlet_id: "03", tanggal: "2026-12-31" }]);
    await page.goto(alamat);
    await page.locator("#jadwal-berlaku").click();
    await page.getByRole("button", { name: "29 Desember 2026", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: /Omzet untuk jadwal Januari 2027/ })).toBeVisible();
    const analisa = page.getByRole("region", { name: "Analisa kebutuhan tim" });
    await expect(analisa.getByText("3 dari 7 hari dibandingkan")).toBeVisible();
    await analisa.getByRole("button", { name: "Analisa kebutuhan tim", exact: true }).click();
    const rincian = analisa.getByRole("table", { name: "Kebutuhan tim" });
    await expect(rincian.getByRole("row", { name: /^Kam / }).getByRole("cell").nth(2)).toHaveText("4");
    await expect(rincian.getByRole("row", { name: /^Jum / })).toContainText("Omzet gagal dimuat");
    const peringatan = page.getByRole("button", { name: /peringatan Spv Contoh/ });
    await peringatan.click();
    await expect(page.getByText("Masuk juga di Outlet 03 pada 2026-12-31")).toBeVisible();
    await page.keyboard.press("Escape");

    aturanGagal = true;
    await page.locator("#jadwal-berlaku").click();
    await page.getByRole("button", { name: "30 Desember 2026", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Aturan jadwal belum berhasil dimuat." })).toBeVisible();
    await expect(rincian.getByRole("row", { name: /^Kam / })).toContainText("Aturan belum tersedia");
    await peringatan.click();
    await expect(page.getByText("Masuk juga di Outlet 03 pada 2026-12-31")).toBeVisible();
  });

  test("P49 tidak menggeser matriks saat memeriksa lintas Outlet", async ({ page }) => {
    await dataP49(page);
    let tunggu: Promise<void> | undefined;
    await page.route("**/rest/v1/rpc/hrd_jadwal_lintas", async (route) => {
      await tunggu;
      await route.fulfill({ json: [] });
    });
    await page.goto(alamat);
    const analisa = page.getByRole("region", { name: "Analisa kebutuhan tim" });
    const sedangMemeriksa = page.getByRole("status").filter({ hasText: "Memeriksa jadwal lintas Outlet…" });
    await expect(analisa.getByText(/Ideal 6 orang/)).toBeVisible();
    await expect(sedangMemeriksa).toHaveCount(0);
    const jarakMatriks = () => page.evaluate(() => {
      const tab = document.querySelector('[role="tablist"][aria-label="Outlet"]')!;
      const tabel = document.querySelector('table[aria-label="Pola kerja mingguan"]')!;
      return tabel.getBoundingClientRect().top - tab.getBoundingClientRect().bottom;
    });

    for (const pindah of [
      () => page.getByRole("tab", { name: /02 · Outlet Uji 2/ }).click(),
      async () => {
        await page.locator("#jadwal-berlaku").click();
        await page.getByRole("button", { name: "23 Desember 2026", exact: true }).click();
      },
    ]) {
      let lanjutkan!: () => void;
      tunggu = new Promise((selesai) => { lanjutkan = selesai; });
      let saatMenunggu: number;
      try {
        await pindah();
        await expect(sedangMemeriksa).toHaveText("Memeriksa jadwal lintas Outlet…");
        await expect(analisa.getByText("Belum ada data omzet pada periode ini.", { exact: true })).toBeVisible();
        saatMenunggu = await jarakMatriks();
      } finally {
        lanjutkan();
        tunggu = undefined;
      }
      await expect(sedangMemeriksa).toHaveCount(0);
      expect(Math.abs(saatMenunggu - await jarakMatriks())).toBeLessThanOrEqual(1);
    }
  });

  test("P49 melaporkan saat pemeriksaan lintas Outlet gagal dimuat", async ({ page }) => {
    await dataP49(page);
    let gagal = true;
    await page.route("**/rest/v1/rpc/hrd_jadwal_lintas", (route) => gagal
      ? route.fulfill({ status: 500, json: { message: "Konflik uji gagal" } }) : route.fallback());
    await page.goto(alamat);
    const pesan = page.getByRole("alert").filter({ hasText: "Pemeriksaan lintas Outlet belum tersedia." });
    await expect(pesan).toBeVisible();
    await expect(page.getByRole("region", { name: "Analisa kebutuhan tim" }).getByText(/Ideal 6 orang/)).toBeVisible();
    gagal = false;
    await pesan.getByRole("button", { name: "Coba lagi" }).click();
    await expect(pesan).toHaveCount(0);
  });

  test("P49 memeriksa konflik setelah anggota pertama ditambahkan ke roster kosong", async ({ page }) => {
    await dataP49(page);
    await page.goto(alamat);
    await page.getByRole("tab", { name: /02 · Outlet Uji 2/ }).click();
    const tabel = page.getByRole("table", { name: "Pola kerja mingguan" });
    await expect(tabel.getByText("Belum ada orang di jadwal", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Tambah orang", exact: true }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("searchbox", { name: "Cari karyawan" }).fill("kasir");
    await dialog.getByRole("button", { name: "Tambah Kasir Contoh" }).click();
    await dialog.getByRole("button", { name: "Tetap tambahkan" }).click();
    await tabel.getByRole("button", { name: "Kasir Contoh, Jum, Libur" }).click();
    await tabel.getByRole("button", { name: /peringatan Kasir Contoh/ }).click();
    await expect(page.getByText("Masuk juga di Outlet 03 pada " + tanggalMerah)).toBeVisible();
  });

  test("CK memakai pola awal, perubahan bisa dibatalkan, dan Outlet tanpa omzet tidak mendapat hitungan", async ({ page }) => {
    await dataP49(page);
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(alamat);
    await page.getByRole("tab", { name: /00 · Central Kitchen/ }).click();
    const tabel = page.getByRole("table", { name: "Pola kerja mingguan" });
    await expect(tabel.getByRole("button", { name: ck.nama + ", Sab, Masuk" })).toBeVisible();
    await expect(tabel.getByRole("button", { name: ck.nama + ", Min, Libur" })).toBeVisible();
    await expect(tabel.getByRole("rowheader", { name: "Kebutuhan" })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Analisa kebutuhan tim" })).toHaveCount(0);
    await gambar(page, "jadwal-ck");
    await tabel.getByRole("button", { name: ck.nama + ", Min, Libur" }).click();
    await page.getByRole("button", { name: "Batal", exact: true }).click();
    const dialog = page.getByRole("alertdialog", { name: "Buang perubahan?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Buang", exact: true }).click();
    await expect(tabel.getByRole("button", { name: ck.nama + ", Min, Libur" })).toBeVisible();
    await page.getByRole("tab", { name: /02 · Outlet Uji 2/ }).click();
    await expect(page.getByText("Belum ada data omzet pada periode ini.", { exact: true })).toBeVisible();
  });
});

async function sesiCrew() {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api) {
    throw new Error("Sesi Crew P49 hanya untuk Supabase lokal.");
  }
  const kode = randomUUID();
  const sesi = await sesiUji("qa-p49-" + kode, "inventory", true);
  const id = String(sesi.user.id);
  if (!/^[a-f\d-]{36}$/.test(id)) throw new Error("Sesi uji P49 tidak valid.");
  execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-Xq", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: "begin; update public.undangan u set peran='crew' from public.profil p where p.id='" + id
      + "' and p.undangan_id=u.id; insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,akun_id) values ('P49-"
      + kode + "','03','Crew Contoh P49','Staff',true,'" + id + "'); commit;",
    stdio: ["pipe", "pipe", "pipe"],
  });
  return storageUji(sesi);
}

async function gambarP76(page: Page, nama: string) {
  const folder = process.env.P76_GAMBAR;
  if (!folder || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()?.width + "-terang.png",
    animations: "disabled", fullPage: true });
}

test("P49 Crew membuka Jadwal dari Absensi dan hanya melihat Outlet miliknya", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await sesiCrew(), colorScheme: "light" });
  try {
    const page = await konteks.newPage();
    let pembacaCrew = false;
    let lintasOutlet = false;
    await page.route("**/rest/v1/rpc/hrd_jadwal_crew", (route) => {
      expect(route.request().postDataJSON()).toEqual({});
      pembacaCrew = true;
      return route.fulfill({ json: {
        outlet_id: "03", outlet: "Outlet Uji 3", berlaku_mulai: hariIni, jam: { jam_masuk: "10:15", jam_pulang: "22:15" },
        outlet_lain: lintasOutlet ? [{
          outlet_id: "04", outlet: "Outlet Uji 4", berlaku_mulai: "2026-12-22",
          jam: { jam_masuk: "11:30", jam_pulang: "21:00" },
          anggota: [{ id: 1, nama: "Crew Rekan Outlet 4", jabatan: "Staff", pola: "1000111" }],
        }] : [],
        anggota: [{ id: 1, nama: "Crew Contoh P49", jabatan: "Staff", pola: "1110101" },
          { id: 2, nama: "Crew Rekan P49", jabatan: "Staff", pola: "1101111" }],
      } });
    });
    await page.goto("/outlet/");
    const tombolMenu = page.getByRole("button", { name: "Buka atau tutup menu", exact: true });
    if (await tombolMenu.getAttribute("aria-expanded") === "false") await tombolMenu.click();
    const menu = page.getByRole("navigation", { name: "Menu Crew", exact: true });
    await menu.getByRole("link", { name: "Jadwal", exact: true }).click();
    const tabel = page.getByRole("table", { name: "Jadwal Outlet" });
    await expect(tabel.getByText("Crew Rekan P49", { exact: true })).toBeVisible();
    await expect(page.getByText("10.15–22.15", { exact: true })).toBeVisible();
    await expect(page.getByRole("tablist", { name: "Outlet" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Tambah orang|Simpan versi|Riwayat versi/ })).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Pagination tabel" })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Analisa kebutuhan tim" })).toHaveCount(0);
    if (page.viewportSize()!.width === 360) await namaTetapBeku(tabel);
    expect(pembacaCrew).toBe(true);
    await gambar(page, "jadwal-to");
    await gambarP76(page, "crew-satu-outlet");
    lintasOutlet = true;
    await page.reload();
    const tab = page.getByRole("tablist", { name: "Outlet" });
    await expect(tab.getByRole("tab")).toHaveCount(2);
    await expect(tab.getByRole("tab", { name: /Outlet Uji 3/ })).toHaveAttribute("aria-selected", "true");
    await gambarP76(page, "crew-dua-outlet");
    await tab.getByRole("tab", { name: /Outlet Uji 4/ }).click();
    await expect(tabel.getByText("Crew Rekan Outlet 4", { exact: true })).toBeVisible();
    await expect(tabel.getByText("Crew Rekan P49", { exact: true })).toHaveCount(0);
    await expect(page.getByText("11.30–21.00", { exact: true })).toBeVisible();
    await expect(page.getByText(/Berlaku mulai 22 Des 2026/)).toBeVisible();
    await gambarP76(page, "crew-outlet-b");
  } finally {
    await konteks.close();
  }
});

test("P76 · Jadwal Crew menampilkan galat, lalu membedakannya dari jadwal belum terbit", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await sesiCrew(), colorScheme: "light" });
  try {
    const page = await konteks.newPage();
    let gagal = true;
    await page.route("**/rest/v1/rpc/hrd_jadwal_crew", (route) => gagal
      ? route.fulfill({ status: 500, json: { code: "P0001", message: "Jadwal belum bisa dimuat." } })
      : route.fulfill({ json: { outlet_id: "03", outlet: "Outlet Uji 3", berlaku_mulai: null, jam: null, anggota: [] } }));
    await page.goto("/outlet/jadwal/");
    const tabel = page.getByRole("table", { name: "Jadwal Outlet" });
    const galat = page.getByRole("alert").filter({ hasText: "Jadwal belum bisa dimuat." });
    await expect(galat).toBeVisible();
    await expect(tabel.getByText("Jadwal tidak tersedia", { exact: true })).toBeVisible();
    await expect(tabel.getByText("Belum ada jadwal terbit", { exact: true })).toHaveCount(0);
    await gambarP76(page, "crew-galat");
    gagal = false;
    await galat.getByRole("button", { name: "Coba lagi" }).click();
    await expect(tabel.getByText("Belum ada jadwal terbit", { exact: true })).toBeVisible();
    await expect(galat).toHaveCount(0);
  } finally {
    await konteks.close();
  }
});
