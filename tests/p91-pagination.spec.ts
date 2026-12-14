import { expect, test, type Locator, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const hari = "2026-12-14";
const waktu = hari + "T08:00:00+07:00";
const bulan = hari.slice(0, 7) + "-01";
const tanggal = (i: number) => new Date(Date.UTC(2026, 11, 14 + i)).toISOString().slice(0, 10);

const layar = [
  { nama: "Ambil barang", url: "/head-office/checkpoint/", rpc: "hrd_daftar_ambil", peran: "owner" },
  { nama: "Riwayat ambil barang", url: "/head-office/checkpoint/?tab=pantau", rpc: "hrd_daftar_ambil", peran: "owner" },
  { nama: "Jadwal Khusus", url: "/head-office/atur-rute/", rpc: "hrd_atur_rute", peran: "owner" },
  { nama: "Maintenance", url: "/head-office/maintenance/", rpc: "hrd_daftar_maintenance", peran: "owner" },
  { nama: "Tugas maintenance", url: "/head-office/tugas-maintenance/", rpc: "hrd_daftar_maintenance", peran: "logistik" },
  { nama: "Laporan outlet ini", url: "/outlet/lapor-kerusakan/", rpc: "hrd_daftar_maintenance", peran: "owner" },
  { nama: "Laporan CheckPoint", url: "/head-office/laporan-checkpoint/", rpc: "hrd_laporan_checkpoint", peran: "owner" },
] as const;

function dataUji(tes: typeof layar[number], jumlah: number) {
  const baris = Array.from({ length: jumlah }, (_, i) => ({
    id: "p91-" + i, nomor: "CONTOH P91 " + (i + 1), outlet_id: "01", outlet: "Outlet Uji",
    tingkat: "Ringan", pelaksana: "Sendiri", aset: "Peralatan uji " + i, dibuat: waktu,
    lokasi: "Outlet", nominal: 10000, status: tes.nama === "Tugas maintenance" ? "Belum dikerjakan" : "Terverifikasi",
    validasi: "Valid", jatuh_tempo: waktu,
  }));
  switch (tes.rpc) {
    case "hrd_daftar_ambil": return { hari_ini: hari, koreksi: true, lapor: true, daftar: baris.map((r) => ({
      ...r, tanggal: hari, status: "Menunggu", supplier: "Supplier uji", antar_ke: "Outlet uji", tujuan: "01",
      barang: [{ nama: "Barang uji", jumlah: 2, satuan: "kg" }], boleh_lapor: true, boleh_koreksi: true,
    })) };
    case "hrd_atur_rute": return { rutin: [], lokasi: [], pengecualian: baris.map((_, i) => ({
      tanggal: tanggal(i), jenis: "Tidak jalan", keterangan: "Keterangan uji", outlet: [], tiba: [], berangkat: null,
    })) };
    case "hrd_laporan_checkpoint": return { bulan, bulan_ini: bulan, bulan_tersedia: [bulan], boleh_sampling: true,
      baris: baris.map((r) => ({ ...r, tanggal: hari, jenis: "Tiba", status: "Tepat", waktu,
        status_waktu: "Tepat", batas: "17:00", jam_server: waktu, jarak_meter: 5, radius_meter: 100 })) };
    default: return { sekarang: waktu, outlet: "01", outlet_pelapor: [{ id: "01", nama: "Outlet Uji" }],
      aturan: { tarif: {}, maks_pokok: 0, pembulatan: 1000 }, bulan: [], laporan: baris };
  }
}

async function periksaPosisi(page: Page, nav: Locator) {
  await nav.scrollIntoViewIfNeeded();
  for (const tombol of await nav.getByRole("button").all()) {
    if (!await tombol.isVisible()) continue;
    const posisi = (await tombol.boundingBox())!;
    expect(posisi.x).toBeGreaterThanOrEqual(0);
    expect(posisi.x + posisi.width).toBeLessThanOrEqual(page.viewportSize()!.width + 0.5);
    expect(posisi.y).toBeGreaterThanOrEqual(0);
    expect(posisi.y + posisi.height).toBeLessThanOrEqual(page.viewportSize()!.height + 0.5);
  }
}

for (const tes of layar) {
  test.describe(tes.nama, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(tes.peran)) });
    test("pagination untuk 25, 26 dan 117 baris di 720 px tinggi", async ({ page }) => {
      const viewport = page.viewportSize()!;
      await page.setViewportSize({ width: viewport.width, height: 720 });
      let jumlah = 25;
      await page.route("**/rest/v1/rpc/" + tes.rpc, (r) => r.fulfill({ json: dataUji(tes, jumlah) }));
      if (tes.rpc === "hrd_daftar_ambil") await page.route("**/rpc/hrd_checkpoint_hari", (r) => r.fulfill({ json: {
        sekarang: waktu, tanggal: hari, boleh_catat: true,
        rute: { outlet: [], tiba: [], berangkat: null, pengecualian: "Tidak jalan" }, catatan: [], lokasi: [],
      } }));
      const nav = page.getByRole("navigation", { name: "Pagination tabel", exact: true });
      for (jumlah of [25, 26, 117]) {
        await page.goto(tes.url);
        if (tes.rpc === "hrd_atur_rute") await page.getByRole("tab", { name: "Jadwal Khusus" }).click();
        if (tes.nama === "Laporan outlet ini") {
          await page.getByRole("combobox", { name: "Outlet", exact: true }).click();
          await page.getByRole("option", { name: "Outlet Uji", exact: true }).click();
        }
        const tabel = page.getByRole("table", { name: tes.nama, exact: true });
        await expect(tabel.getByRole("row")).toHaveCount(26);
        if (jumlah === 25) { await expect(nav).toHaveCount(0); continue; }
        await expect(nav).toBeVisible();
        await periksaPosisi(page, nav);
        await nav.evaluate((el) => {
          let wadah = el.parentElement;
          while (wadah && getComputedStyle(wadah).overflowY !== "auto") wadah = wadah.parentElement;
          if (wadah) wadah.scrollTop = wadah.scrollHeight;
        });
        await periksaPosisi(page, nav);
        const jarak = await nav.evaluate((el) => {
          let wadah = el.parentElement;
          while (wadah && getComputedStyle(wadah).overflowY !== "auto") wadah = wadah.parentElement;
          return wadah ? wadah.getBoundingClientRect().top + wadah.scrollHeight - wadah.scrollTop -
            el.getBoundingClientRect().bottom : null;
        });
        expect(jarak).not.toBeNull();
        expect(jarak!).toBeGreaterThanOrEqual(15.5);
        await nav.getByRole("combobox", { name: "Baris per halaman" }).click();
        await page.getByRole("option", { name: "50", exact: true }).click();
        const berikut = nav.getByRole("button", { name: "Halaman berikutnya" });
        while (await berikut.isEnabled()) {
          await periksaPosisi(page, nav);
          await berikut.click();
        }
        await periksaPosisi(page, nav);
        await expect(tabel.getByRole("row")).toHaveCount((jumlah === 117 ? 17 : 26) + 1);
      }
    });
  });
}
