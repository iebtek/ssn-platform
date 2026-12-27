import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { geserKeUjung } from "./status-kanan";

const waktu = "2026-12-09T13:20:00+07:00";
const judul = "Panduan Penutupan Shift Outlet Contoh";
const outlet = "Outlet Contoh Dengan Nama Lokasi Yang Sangat Panjang";
const penerima = ["Tim Outlet Cabang Pasar Contoh", "Tim Outlet Cabang Timur Contoh"];
const broadcast = { id: "bc-contoh", judul, target: "outlet", sasaran: penerima, wajib: true,
  batas: "2026-12-15", dikirim: waktu, total: 12, konfirmasi: 3 };
const kategori = { id: "kategori-contoh", nama: "Panduan Operasional Outlet Contoh", target: "team_outlet",
  drive_id: "folder-contoh", aktif: true, wajib: true, langkah: 3, sync_pada: waktu,
  hasil_sinkron: { jumlah: 1 } };
const galat = "Gambar dokumen SOP Penutupan Outlet Contoh gagal diunduh: status 403 dari docs.google.com.";
const kategoriGagal = { ...kategori, id: "gagal-contoh", nama: "SOP Outlet Contoh", hasil_sinkron: {
  galat, dokumen_gagal: [
    { nama: "Prosedur Buka Outlet", galat: "Waktu unduh habis." },
    { nama: "Prosedur Tutup Outlet", galat: "Status 403 dari docs.google.com https://example.test/privat?signature=tanda-uji Bearer tiruan" },
  ],
} };
const kategoriKosong = { ...kategori, id: "kosong-contoh", nama: "SOP CK Contoh", drive_id: null,
  sync_pada: null, hasil_sinkron: { belum_diisi: true } };
const semuaKategori = [kategori, kategoriGagal, kategoriKosong];
const dokumen = { id: "dok-contoh", judul, kategori: kategori.nama, kategori_id: kategori.id,
  target: "team_outlet", wajib: true, ikut_onboarding: true, langkah: 3, sinkron_pada: waktu, diperbarui: "2026-12-07T13:20:00+07:00",
  berubah: true, status: "Tampil" };
const karyawan = { id: "CONTOH-01", nama_lengkap: "Karyawan Contoh Satu", outlet_id: "01",
  jabatan: "Staff", peran: "crew", akun: "Aktif", onboarding_jumlah: 4, onboarding_total: 7 };
const pengajuan = { id: "pengajuan-contoh", nama_lengkap: "Karyawan Contoh Dua", outlet_id: "01",
  jabatan: "Staff", jenis: "daftar_baru" };

const daftar = [
  { nama: "Broadcast", berkas: "broadcast", url: "/head-office/broadcast/", rpc: "hrd_daftar_broadcast",
    isi: [broadcast], kolom: ["Judul", "Penerima", "Dikirim", "Konfirmasi", "Status", "Aksi"] },
  { nama: "Dokumen", berkas: "dokumen", url: "/head-office/dokumen/", rpc: "hrd_daftar_dokumen",
    isi: { dokumen: [dokumen] }, kolom: ["Judul", "Kategori", "Berlaku untuk", "Wajib", "Onboarding", "Diperbarui", "Status", "Aksi"] },
  { nama: "Kategori dokumen", berkas: "kategori", url: "/head-office/dokumen/?kelola=kategori", rpc: "hrd_sumber_dokumen",
    isi: semuaKategori, kolom: ["Kategori", "Sumber Drive", "Berlaku untuk", "Wajib", "Onboarding", "Sinkron terakhir", "Status sinkron", "Aksi"] },
  { nama: "Data Karyawan", berkas: "data-karyawan", url: "/head-office/data-karyawan/", rpc: "hrd_daftar_karyawan",
    isi: { karyawan: [karyawan], pengajuan: [pengajuan] },
    kolom: ["Nama", "Outlet", "Jabatan", "Peran", "Akun", "Onboarding", "Status", "Aksi"] },
  { nama: "Panduan", berkas: "panduan", url: "/outlet/panduan/", rpc: "hrd_panduan",
    isi: [{ ...dokumen, perlu_konfirmasi: true, diperbarui: waktu, isi: [] }],
    kolom: ["Judul", "Diperbarui", "Status", "Aksi"] },
  { nama: "Pengumuman", berkas: "pengumuman", url: "/outlet/pengumuman/", rpc: "hrd_pengumuman",
    isi: [{ ...broadcast, pengirim_peran: "hrd", dibaca: null, dikonfirmasi: null }],
    kolom: ["Judul", "Pengirim", "Dikirim", "Status", "Aksi"] },
];

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

for (const layar of daftar) {
  test(`P32 · ${layar.nama} mengikuti tabel gulir Purchase Order`, async ({ page, viewport }) => {
    const respons = {
      hrd_sumber_dokumen: semuaKategori, hrd_outlet: [{ id: "01", nama: outlet }],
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
      const nama = page.getByRole("button", { name: karyawan.nama_lengkap, exact: true });
      const selNama = tabel.getByRole("cell").filter({ has: nama });
      const id = selNama.getByText(karyawan.id, { exact: true });
      await expect(id).toBeVisible();
      expect((await id.boundingBox())!.y).toBeGreaterThan((await selNama.getByText(karyawan.nama_lengkap, { exact: true }).boundingBox())!.y);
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
    if (layar.berkas === "dokumen") {
      await expect(baris.locator("time")).toHaveAttribute("datetime", dokumen.diperbarui);
    }
    if (viewport?.width === 360) {
      await geserKeUjung(tabel);
      const lencana = baris.getByRole("cell").nth(layar.kolom.length - 2).locator("span.inline-flex").first();
      const status = await lencana.boundingBox();
      const kanan = await aksi.boundingBox();
      const kiri = await awal.boundingBox();
      expect(status!.x).toBeGreaterThanOrEqual(kiri!.x + kiri!.width - 1);
      expect(status!.x + status!.width).toBeLessThanOrEqual(kanan!.x + 1);
      await wadah.evaluate((el) => { el.scrollLeft = 0; });
    }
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
    const teksPanjang = layar.berkas === "broadcast" ? penerima.join(" · ") + " · 12"
      : layar.berkas === "dokumen" ? kategori.nama
        : layar.berkas === "data-karyawan" ? "01-" + outlet : null;
    if (teksPanjang) {
      const pemicu = baris.getByRole("button", { name: teksPanjang, exact: true });
      await expect(pemicu).toHaveCSS("text-overflow", "ellipsis");
      const bagian = await pemicu.evaluate((el) => {
        const wadah = el.closest("[data-slot=table-container]")!;
        const sel = el.closest("td")!;
        wadah.scrollLeft = sel.offsetLeft - sel.parentElement!.firstElementChild!.clientWidth;
        return el.getBoundingClientRect().left;
      });
      expect(bagian).toBeGreaterThan(0);
      if (viewport?.width === 360) await pemicu.tap({ position: { x: 5, y: 5 } });
      else await pemicu.hover();
      await expect(page.getByRole("tooltip")).toHaveText(teksPanjang);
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
  await expect(kosong.getByRole("cell").nth(6)).toContainText("Belum diisi");
  await expect(gagal.getByRole("cell").nth(6).locator("svg.lucide-triangle-alert")).toHaveCount(1);
  await expect(gagal.getByRole("cell").nth(6)).toContainText("Gagal");
  await expect(gagal.getByRole("cell").first()).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  const potongan = gagal.getByRole("button", { name: galat, exact: true });
  await expect(potongan).toHaveCSS("text-overflow", "ellipsis");
  await expect(potongan).toHaveCSS("white-space", "nowrap");
  expect(await potongan.evaluate((el) => el.scrollWidth)).toBeGreaterThan(await potongan.evaluate((el) => el.clientWidth));
  if (viewport?.width === 360) await potongan.tap();
  else {
    await potongan.hover();
    await expect(page.getByRole("tooltip")).toHaveText(galat);
    await potongan.click();
  }
  const rincian = page.getByRole("dialog", { name: "Galat sinkron · SOP Outlet Contoh" });
  await expect(rincian.getByRole("listitem")).toHaveCount(2);
  await expect(rincian.getByText("Waktu unduh habis.")).toBeVisible();
  await expect(rincian.getByText("Prosedur Tutup Outlet")).toBeVisible();
  await expect(rincian.getByText(/Status 403 dari docs\.google\.com/)).toBeVisible();
  await expect(rincian).not.toContainText(/example\.test|tanda-uji|Bearer tiruan/);
  if (process.env.P32_BUKTI && page.context().browser()?.browserType().name() === "chromium") {
    await mkdir(process.env.P32_BUKTI, { recursive: true });
    await page.screenshot({ path: `${process.env.P32_BUKTI}/kategori-${viewport?.width}-rincian.png`, animations: "disabled" });
  }
  await rincian.getByRole("button", { name: "Tutup" }).click();
  await expect(rincian).toHaveCount(0);
  await page.getByRole("button", { name: /^Kolom/ }).click();
  await page.getByRole("option", { name: "Sinkron terakhir", exact: true }).click();
  await expect(tabel.getByRole("columnheader", { name: "Sinkron terakhir" })).toHaveCount(0);
  await expect(gagal.getByText("Gagal", { exact: true })).toBeVisible();
});

test("P32 · kegagalan permintaan berbeda dari hasil kategori dan bisa dibaca setelah berpindah", async ({ page }) => {
  let permintaanDaftar = 0;
  let semuaGagal = false;
  let gagalSegarkan = false;
  await page.route("**/rest/v1/rpc/hrd_sumber_dokumen", (r) => {
    const json = [kategori, kategoriGagal];
    if (++permintaanDaftar === 1 || gagalSegarkan) {
      gagalSegarkan = false;
      return r.fulfill({ status: 503, json: {} });
    }
    return r.fulfill({ json });
  });
  await page.route("**/rest/v1/rpc/hrd_daftar_dokumen", (r) => r.fulfill({ json: { dokumen: [] } }));
  await page.route("**/rest/v1/rpc/hrd_ringkasan_onboarding", (r) => r.fulfill({ json: { bacaan_kosong: [], berjalan: [] } }));
  await page.route("**/functions/v1/dokumen-sinkron", (r) => {
    const headers = { "access-control-allow-origin": "*",
      "access-control-allow-headers": "authorization, apikey, x-client-info, content-type" };
    if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers });
    const masukan = r.request().postDataJSON();
    if (masukan.aksi === "simpan") {
      gagalSegarkan = true;
      return r.fulfill({ headers, json: { id: kategori.id } });
    }
    const id = masukan.kategori_id;
    if (id === kategori.id && !semuaGagal) return r.fulfill({
      status: 503, headers, json: { galat: "Jawaban server terputus saat menyimpan." },
    });
    return r.fulfill({ headers, json: { hasil: [{ id, galat, jumlah: 0, dilewati: id === kategori.id ? 0 : 2 }] } });
  });
  await page.goto("/head-office/dokumen/?kelola=kategori");
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page.getByText(kategori.nama, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Ubah " + kategori.nama }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(page.getByText(kategori.nama, { exact: true })).toBeVisible();
  const cobaLagi = page.getByRole("button", { name: "Coba lagi" });
  await cobaLagi.click();
  await expect(cobaLagi).toHaveCount(0);
  await page.getByRole("link", { name: "Kembali ke Dokumen" }).click();
  await page.getByRole("button", { name: "Sinkron sekarang" }).click();
  const hasil = page.getByRole("dialog", { name: "Hasil sinkron" });
  await expect(hasil.getByText("1 gagal", { exact: true })).toBeVisible();
  await expect(hasil.getByText("1 belum terverifikasi", { exact: true })).toBeVisible();
  await expect(hasil.getByText("0 dokumen tersinkron · 2 dilewati")).toBeVisible();
  await expect(hasil.getByText("2 gagal", { exact: true })).toHaveCount(0);
  await hasil.getByRole("link", { name: "Lihat status per kategori" }).click();
  await expect(hasil).toHaveCount(0);
  const baris = page.getByRole("row").filter({ has: page.getByText(kategori.nama, { exact: true }) });
  await expect(baris.getByText("Tersinkron", { exact: true })).toBeVisible();
  await baris.getByRole("button", { name: /Percobaan belum terverifikasi/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Jawaban server terputus saat menyimpan.");
  await page.getByRole("dialog").getByRole("button", { name: "Tutup" }).click();
  semuaGagal = true;
  await page.getByRole("link", { name: "Kembali ke Dokumen" }).click();
  await page.getByRole("button", { name: "Sinkron sekarang" }).click();
  await expect(hasil.getByText("2 gagal", { exact: true })).toBeVisible();
  await expect(hasil.getByText("0 dokumen tersinkron · 2 dilewati")).toBeVisible();
});
