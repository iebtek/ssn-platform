import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const waktu = "2026-12-09T13:20:00+07:00";
const judul = "Panduan Penutupan Shift Outlet Contoh";
const broadcast = { id: "bc-contoh", judul, target: "semua", sasaran: [], wajib: true,
  batas: "2026-12-15", dikirim: waktu, total: 12, konfirmasi: 3 };
const kategori = { id: "kategori-contoh", nama: "Panduan Operasional Outlet Contoh", target: "team_outlet",
  drive_id: "folder-contoh", aktif: true, wajib: true, langkah: 3, sync_pada: waktu,
  hasil_sinkron: { jumlah: 1 } };
const galat = "Gambar dokumen SOP Penutupan Outlet Contoh gagal diunduh: status 403 dari docs.google.com.";
const kategoriGagal = { ...kategori, id: "gagal-contoh", nama: "SOP Outlet Contoh", hasil_sinkron: { galat } };
const kategoriKosong = { ...kategori, id: "kosong-contoh", nama: "SOP CK Contoh", drive_id: null,
  sync_pada: null, hasil_sinkron: { belum_diisi: true } };
const semuaKategori = [kategori, kategoriGagal, kategoriKosong];
const dokumen = { id: "dok-contoh", judul, kategori: kategori.nama, kategori_id: kategori.id,
  target: "team_outlet", wajib: true, ikut_onboarding: true, langkah: 3, sinkron_pada: waktu,
  berubah: true, status: "Tampil" };
const karyawan = { id: "CONTOH-01", nama_lengkap: "Karyawan Contoh Satu", outlet_id: "01",
  jabatan: "Staff", peran: "crew", akun: "Aktif", onboarding_jumlah: 4, onboarding_total: 7 };
const pengajuan = { id: "pengajuan-contoh", nama_lengkap: "Karyawan Contoh Dua", outlet_id: "01",
  jabatan: "Staff", jenis: "daftar_baru" };

const daftar = [
  { nama: "Broadcast", berkas: "broadcast", url: "/head-office/broadcast/", rpc: "hrd_daftar_broadcast",
    isi: [broadcast], kolom: ["Judul", "Status", "Penerima", "Dikirim", "Konfirmasi", "Aksi"] },
  { nama: "Dokumen", berkas: "dokumen", url: "/head-office/dokumen/", rpc: "hrd_daftar_dokumen",
    isi: { dokumen: [dokumen] }, kolom: ["Judul", "Status", "Kategori", "Berlaku untuk", "Wajib", "Onboarding", "Diperbarui", "Aksi"] },
  { nama: "Kategori dokumen", berkas: "kategori", url: "/head-office/dokumen/?kelola=kategori", rpc: "hrd_sumber_dokumen",
    isi: semuaKategori, kolom: ["Kategori", "Status sinkron", "Sumber Drive", "Berlaku untuk", "Wajib", "Onboarding", "Sinkron terakhir", "Aksi"] },
  { nama: "Data Karyawan", berkas: "data-karyawan", url: "/head-office/data-karyawan/", rpc: "hrd_daftar_karyawan",
    isi: { karyawan: [karyawan], pengajuan: [pengajuan] },
    kolom: ["Nama", "Status", "ID", "Outlet", "Jabatan", "Peran", "Akun", "Onboarding", "Aksi"] },
  { nama: "Panduan", berkas: "panduan", url: "/outlet/panduan/", rpc: "hrd_panduan",
    isi: [{ ...dokumen, perlu_konfirmasi: true, diperbarui: waktu, isi: [] }],
    kolom: ["Judul", "Status", "Diperbarui", "Aksi"] },
  { nama: "Pengumuman", berkas: "pengumuman", url: "/outlet/pengumuman/", rpc: "hrd_pengumuman",
    isi: [{ ...broadcast, pengirim_peran: "hrd", dibaca: null, dikonfirmasi: null }],
    kolom: ["Judul", "Status", "Pengirim", "Dikirim", "Aksi"] },
];

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

for (const layar of daftar) {
  test(`P32 · ${layar.nama} mengikuti tabel gulir Purchase Order`, async ({ page, viewport }) => {
    const respons = {
      hrd_sumber_dokumen: semuaKategori, hrd_outlet: [{ id: "01", nama: "Outlet Contoh" }],
      hrd_ringkasan_onboarding: { bacaan_kosong: [], berjalan: [] }, hrd_perlu_pengganti: [],
      [layar.rpc]: layar.isi,
    };
    for (const [nama, json] of Object.entries(respons)) {
      await page.route("**/rest/v1/rpc/" + nama, (r) => r.fulfill({ json }));
    }
    await page.goto(layar.url);
    const tabel = page.getByRole("table", { name: layar.nama, exact: true });
    await expect(tabel.getByRole("columnheader")).toHaveText(layar.kolom);
    for (const kepala of await tabel.getByRole("columnheader").all()) await expect(kepala).toBeVisible();
    const wadah = tabel.locator("..");
    const baris = tabel.locator(`tbody tr:has(td:nth-child(${layar.kolom.length}))`).first();
    const awal = baris.getByRole("cell").first();
    const aksi = baris.getByRole("cell").last();
    await expect(baris.getByRole("cell")).toHaveCount(layar.kolom.length);
    await expect(awal).toHaveCSS("position", "sticky");
    await expect(aksi).toHaveCSS("position", "sticky");
    await expect(page.getByRole("searchbox").or(page.getByRole("textbox", { name: "Cari nama atau ID" })))
      .toHaveAttribute("placeholder", /Cari/);
    await expect(page.getByRole("navigation", { name: "Pagination tabel" })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport?.width);
    if (layar.berkas === "data-karyawan") {
      const opak = (el: Element) => {
        const piksel = document.createElement("canvas").getContext("2d")!;
        piksel.fillStyle = getComputedStyle(el).backgroundColor;
        piksel.fillRect(0, 0, 1, 1);
        return piksel.getImageData(0, 0, 1, 1).data[3];
      };
      expect(await awal.evaluate(opak)).toBe(255);
      expect(await aksi.evaluate(opak)).toBe(255);
    }

    const simpan = async (keadaan: string) => {
      if (!process.env.P32_BUKTI || page.context().browser()?.browserType().name() !== "chromium") return;
      const folder = process.env.P32_BUKTI;
      await mkdir(folder, { recursive: true });
      await page.screenshot({ path: `${folder}/${layar.berkas}-${viewport?.width}-${keadaan}.png`, animations: "disabled" });
    };
    await simpan("awal");
    const tepi = async () => [
      (await awal.boundingBox())!.x,
      await aksi.evaluate((el) => el.getBoundingClientRect().right),
    ];
    const sebelum = await tepi();
    const jarak = await wadah.evaluate((el) => {
      el.scrollLeft = el.scrollWidth;
      return el.scrollLeft;
    });
    if (viewport?.width === 360) expect(jarak).toBeGreaterThan(0);
    if (jarak) {
      const sesudah = await tepi();
      sesudah.forEach((x, i) => expect(Math.abs(x - sebelum[i])).toBeLessThanOrEqual(1));
      await simpan("geser");
    }
    if (layar.berkas === "broadcast") {
      const pemicu = awal.getByRole("button", { name: judul, exact: true });
      await expect(pemicu).toHaveCSS("text-overflow", "ellipsis");
      if (viewport?.width === 360) await pemicu.tap();
      else await pemicu.hover();
      await expect(page.getByRole("tooltip")).toHaveText(judul);
    }
  });
}

test("P32 · status sinkron dan galat lengkap mengikuti barisnya", async ({ page, viewport }) => {
  await page.route("**/rest/v1/rpc/hrd_sumber_dokumen", (r) => r.fulfill({ json: semuaKategori }));
  await page.goto("/head-office/dokumen/?kelola=kategori");
  const tabel = page.getByRole("table", { name: "Kategori dokumen" });
  const baris = (nama: string) => tabel.getByRole("row").filter({ has: page.getByText(nama, { exact: true }) });
  const berhasil = baris(kategori.nama);
  const gagal = baris(kategoriGagal.nama);
  const kosong = baris(kategoriKosong.nama);
  await expect(berhasil.getByText("Tersinkron", { exact: true })).toBeVisible();
  await expect(berhasil.getByText("1 dokumen · 0 file dilewati")).toBeVisible();
  await expect(berhasil.locator("time")).toHaveAttribute("datetime", waktu);
  await expect(kosong.getByRole("cell").nth(1)).toContainText("Belum diisi");
  await expect(gagal.getByRole("cell").nth(1).locator("svg.lucide-triangle-alert")).toHaveCount(1);
  await expect(gagal.getByRole("cell").nth(1)).toContainText("Gagal");
  await expect(gagal.getByRole("cell").first()).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  const potongan = gagal.getByRole("button", { name: galat, exact: true });
  await expect(potongan).toHaveCSS("text-overflow", "ellipsis");
  await expect(potongan).toHaveCSS("white-space", "nowrap");
  expect(await potongan.evaluate((el) => el.scrollWidth)).toBeGreaterThan(await potongan.evaluate((el) => el.clientWidth));
  if (viewport?.width === 360) await potongan.tap();
  else await potongan.hover();
  await expect(page.getByRole("tooltip")).toHaveText(galat);
  if (process.env.P32_BUKTI && page.context().browser()?.browserType().name() === "chromium") {
    await mkdir(process.env.P32_BUKTI, { recursive: true });
    await page.screenshot({ path: `${process.env.P32_BUKTI}/kategori-${viewport?.width}-tooltip.png`, animations: "disabled" });
  }
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await page.getByRole("button", { name: /^Kolom/ }).click();
  await page.getByRole("option", { name: "Sinkron terakhir", exact: true }).click();
  await expect(tabel.getByRole("columnheader", { name: "Sinkron terakhir" })).toHaveCount(0);
  await expect(gagal.getByText("Gagal", { exact: true })).toBeVisible();
});
