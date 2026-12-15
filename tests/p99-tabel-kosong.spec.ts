import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const waktu = "2026-12-16T04:00:00Z";
const pagination = "Pagination tabel";

async function gambar(page: Page, tabel: Locator, nama: string) {
  const folder = process.env.P99_GAMBAR;
  if (!folder || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folder, { recursive: true });
  await tabel.scrollIntoViewIfNeeded();
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + "-terang.png",
    animations: "disabled" });
}

async function ukurKosong(tabel: Locator, judul: string, lebarPenuh: boolean, buktiGulir?: () => Promise<void>) {
  const sel = tabel.getByRole("cell").filter({ hasText: judul });
  const status = sel.getByRole("status");
  await expect(status).toContainText(judul);
  const wadah = tabel.locator("..");
  const gaya = lebarPenuh ? null : await tabel.page().addStyleTag({
    content: '[data-slot="table"] th:first-child { min-width: 90rem; }',
  });
  try {
    const gulir = await wadah.evaluate((el) => el.scrollWidth - el.clientWidth);
    if (gaya) expect(gulir).toBeGreaterThan(0);
    for (const posisi of [0, Math.floor(gulir / 2), gulir]) {
      await wadah.evaluate((el, posisi) => { el.scrollLeft = posisi; }, posisi);
      const hasil = await status.evaluate((el) => {
        const isi = el.parentElement!.getBoundingClientRect();
        const ilustrasi = el.parentElement!.querySelector("svg")!.getBoundingClientRect();
        const teks = el.getBoundingClientRect();
        const wadah = el.closest<HTMLElement>('[data-slot="table-container"]')!;
        const tepi = wadah.getBoundingClientRect();
        const tabel = el.closest("table")!;
        const kepala = tabel.tHead!.getBoundingClientRect();
        const akhirArea = Math.min(tepi.bottom, tabel.tFoot?.getBoundingClientRect().top ?? tepi.bottom);
        const tengah = tepi.left + wadah.clientLeft + wadah.clientWidth / 2;
        return {
          posisi: wadah.scrollLeft,
          tengahIlustrasi: Math.abs(ilustrasi.left + ilustrasi.width / 2 - tengah),
          tengahTeks: Math.abs(teks.left + teks.width / 2 - tengah),
          tengahVertikal: Math.abs((isi.top + isi.bottom - kepala.bottom - akhirArea) / 2),
          terpotong: teks.left < tepi.left || teks.right > tepi.left + wadah.clientWidth + 1,
        };
      });
      expect(hasil.posisi).toBeCloseTo(posisi, 0);
      expect(hasil.tengahIlustrasi, JSON.stringify(hasil)).toBeLessThanOrEqual(1);
      expect(hasil.tengahTeks, JSON.stringify(hasil)).toBeLessThanOrEqual(1);
      expect(hasil.tengahVertikal).toBeLessThanOrEqual(1);
      expect(hasil.terpotong).toBe(false);
    }
    await buktiGulir?.();
  } finally {
    await gaya?.evaluate((el) => el.remove());
  }
}

test.describe("Jadwal tanpa anggota", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("Pola kerja mingguan tetap di tengah sebelum dan sesudah digeser", async ({ page }) => {
    const width = page.viewportSize()!.width;
    await page.setViewportSize({ width, height: width === 1280 ? 720 : 900 });
    await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    const respons = {
      hrd_jadwal_pengelola: {
        hari_ini: "2026-12-16", paling_cepat: "2026-12-16", boleh_ubah: true,
        outlet_id: "01", outlet: [{ id: "01", nama: "Outlet Uji" }], versi: null, versi_berikutnya: null,
        versi_berikutnya_id: null, revisi: null, jam: null, anggota: [], calon: [],
      },
      hrd_baca_pengaturan_jadwal: { kebutuhan: { aturan: { tangga: [], pengali_merah: 1 } } },
      hrd_baca_bulan_jadwal: { omzet: [], abaikan: [], tanggal_merah: [] },
      hrd_jadwal_lintas: [],
    };
    for (const [rpc, json] of Object.entries(respons)) {
      await page.route("**/rest/v1/rpc/" + rpc, (route) => route.fulfill({ json }));
    }
    await page.goto("/head-office/jadwal/");
    const tabel = page.getByRole("table", { name: "Pola kerja mingguan", exact: true });
    const area = tabel.locator("..");
    const judul = "Belum ada orang di jadwal";
    await expect(tabel.getByRole("button", { name: "Tambah orang", exact: true })).toBeVisible();
    await ukurKosong(tabel, judul, true);
    await area.evaluate((el) => {
      el.scrollIntoView({ block: "center", inline: "nearest" });
      el.scrollLeft = 0;
    });
    await gambar(page, area, "jadwal-pola-kosong");
    await ukurKosong(tabel, judul, false, async () => {
      await gambar(page, area, "jadwal-pola-kosong-geser");
    });
  });
});

type Layar = {
  id: string; rute: string; peran: "owner" | "hrd"; tabel: string; kosong: string;
  buat?: string; cari?: string; data: string; baris: (i: number) => object;
  bungkus?: (baris: object[]) => object;
  siapkan?: (page: Page) => Promise<void>;
  buka?: (page: Page) => Promise<void>;
};

const layar: Layar[] = [
  {
    id: "broadcast", rute: "/head-office/broadcast/", peran: "hrd", tabel: "Broadcast",
    kosong: "Belum ada broadcast", buat: "Buat broadcast", cari: "Cari judul",
    data: "**/rest/v1/rpc/hrd_daftar_broadcast",
    baris: (i: number) => ({ id: String(i), judul: "Briefing Uji " + i, target: "semua", sasaran: [],
      wajib: false, dikirim: waktu, total: 2, konfirmasi: 0 }),
  },
  {
    id: "supplier", rute: "/central-kitchen/supplier/", peran: "owner", tabel: "Supplier",
    kosong: "Belum ada supplier", buat: "Buat supplier", cari: "Cari",
    data: "**/rest/v1/ck_supplier?*", baris: (i: number) => ({ id: String(i), nama: "Supplier Uji " + i, status: "aktif" }),
  },
  {
    id: "payslip-saya", rute: "/outlet/payslip-saya/", peran: "owner", tabel: "Payslip saya",
    kosong: "Belum ada payslip", buat: undefined, cari: undefined,
    data: "**/rest/v1/rpc/hrd_p58_slip_saya",
    siapkan: (page) => page.route("**/rest/v1/rpc/hrd_team_outlet", (route) => route.fulfill({ json: true })),
    baris: (i: number) => ({ bulan: new Date(Date.UTC(2026, 11 - i, 1)).toISOString().slice(0, 10),
      versi: 1, terbit_pada: waktu,
      isi: { id: "P99", nama: "Crew Uji P99", outlet: "Outlet Uji", jabatan: "Staff", hasil: null, terlambat: [] } }),
  },
  {
    id: "lapor-kerusakan", rute: "/outlet/lapor-kerusakan/", peran: "owner", tabel: "Laporan outlet ini",
    kosong: "Belum ada laporan", cari: "Cari laporan kerusakan", data: "**/rest/v1/rpc/hrd_daftar_maintenance",
    baris: (i) => ({ id: String(i), nomor: "M-P99-" + i, outlet_id: "02", lokasi: "Dapur",
      aset: "Kompor Uji " + i, dibuat: waktu, status: "Belum dikerjakan" }),
    bungkus: (laporan) => ({ sekarang: waktu, outlet: "01", aturan: null, bulan: [], laporan,
      outlet_pelapor: [{ id: "01", nama: "Outlet Awal" }, { id: "02", nama: "Outlet Uji" }] }),
    buka: async (page) => {
      const filter = page.getByRole("button", { name: "Filter Outlet", exact: true });
      await expect(filter).toContainText("Outlet Awal");
      await filter.click();
      await page.getByRole("option", { name: "Outlet Uji", exact: true }).click();
      await expect(filter).toContainText("Outlet Uji");
    },
  },
  ...[true, false].map((catat): Layar => ({
    id: catat ? "ambil-barang" : "riwayat-ambil-barang", rute: "/head-office/checkpoint/" + (catat ? "" : "?tab=pantau"),
    peran: "owner", tabel: catat ? "Ambil barang" : "Riwayat ambil barang",
    kosong: catat ? "Tidak ada tugas ambil barang hari ini" : "Belum ada pengambilan barang",
    data: "**/rest/v1/rpc/hrd_daftar_ambil", cari: "Cari PO, faktur, atau supplier",
    baris: (i) => ({ id: String(i), nomor: "PO-UJI-" + i, tanggal: "2026-12-16", supplier: "Pemasok Uji",
      barang: [{ nama: "Bahan Uji", jumlah: 2, satuan: "kg" }], tujuan: "00", antar_ke: "CK",
      status: "Menunggu", status_sistem: "Menunggu", boleh_lapor: true }),
    bungkus: (daftar) => ({ hari_ini: "2026-12-16", koreksi: true, lapor: true, daftar }),
    siapkan: (page) => page.route("**/rest/v1/rpc/hrd_checkpoint_hari", (route) => route.fulfill({ json: {
      sekarang: waktu, tanggal: "2026-12-16", boleh_catat: true,
      rute: { outlet: [], tiba: [] }, catatan: [], lokasi: [],
    } })),
  })),
];

for (const kasus of layar) {
  test.describe(kasus.tabel, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(kasus.peran)) });
    test("keadaan kosong tetap di tengah dan pagination tetap dapat dipakai", async ({ page }) => {
      const width = page.viewportSize()!.width;
      await page.setViewportSize({ width, height: width === 1280 ? 720 : 900 });
      await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
      await kasus.siapkan?.(page);
      let jumlah = 0;
      await page.route(kasus.data, (route) => {
        const range = route.request().headers().range?.split("-").map(Number);
        const data = Array.from({ length: jumlah }, (_, i) => kasus.baris(i + 1));
        const baris = range ? data.slice(range[0], range[1] + 1) : data;
        return route.fulfill({ json: kasus.bungkus?.(baris) ?? baris });
      });
      const tabel = page.getByRole("table", { name: kasus.tabel, exact: true });
      const nav = page.getByRole("navigation", { name: pagination });
      await page.goto(kasus.rute);
      await kasus.buka?.(page);
      await expect(nav).toHaveCount(0);
      await ukurKosong(tabel, kasus.kosong, true);
      if (kasus.buat) await expect(tabel.getByRole("button", { name: kasus.buat, exact: true })).toBeVisible();
      await gambar(page, tabel, kasus.id + "-kosong");
      await ukurKosong(tabel, kasus.kosong, false);

      for (jumlah of [25, 26, 117]) {
        await page.reload();
        await kasus.buka?.(page);
        await expect(tabel.locator("tbody tr")).toHaveCount(25);
        await expect(nav).toHaveCount(jumlah === 25 ? 0 : 1);
        if (jumlah > 25) {
          const terakhir = nav.getByRole("button", { name: "Halaman terakhir" });
          await terakhir.scrollIntoViewIfNeeded();
          const posisi = await terakhir.boundingBox();
          expect(posisi?.x).toBeGreaterThanOrEqual(0);
          expect(posisi!.x + posisi!.width).toBeLessThanOrEqual(width);
          await terakhir.click();
          await expect(tabel.locator("tbody tr")).toHaveCount(jumlah % 25);
        }
        await gambar(page, tabel, kasus.id + "-" + jumlah);
      }

      if (kasus.cari) {
        const cari = page.getByRole("searchbox", { name: kasus.cari, exact: true });
        await cari.fill("Tidak cocok dengan data uji");
        await ukurKosong(tabel, "Tidak ada hasil yang cocok", false);
        await gambar(page, tabel, kasus.id + "-filter-kosong");
        await tabel.getByRole("button", { name: "Hapus pencarian dan filter" }).click();
        await expect(cari).toHaveValue("");
        await expect(tabel.locator("tbody tr")).toHaveCount(25);
      }
    });
  });
}
