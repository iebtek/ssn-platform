import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import type { ShiftHrd } from "../apps/web/app/head-office/freelance/data";
import type { FotoAbsen } from "../apps/web/app/head-office/periksa-foto/data";
import type { HariAbsen, RekapAbsen } from "../apps/web/app/head-office/rekap-absen/data";
import { mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { portJalur } from "../scripts/lokal/port.mjs";
import { contohPagination } from "./p21f-fixture-pagination";
import { hapusAkunSkenario, sesiUji, storagePeran, storageUji } from "./local-auth.mjs";

const judulNav = "Pagination tabel";
async function tangkapTema(page: Page, info: TestInfo, kasus: string) {
  if (!process.env.P88_BUKTI || !info.project.name.startsWith("chromium")) return;
  const folder = "docs/modul/hrd/qa-screenshot/p88";
  await mkdir(folder, { recursive: true });
  const lebar = page.viewportSize()!.width;
  const gantiTema = page.getByRole("button", { name: "Ganti tema terang atau gelap" });
  await page.screenshot({ path: folder + "/" + kasus + "-" + lebar + "-terang.png", animations: "disabled" });
  await gantiTema.click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.screenshot({ path: folder + "/" + kasus + "-" + lebar + "-gelap.png", animations: "disabled" });
  await gantiTema.click();
}

const bulan = "2026-11";
const hariDasar: HariAbsen = {
  tanggal: bulan + "-01", masuk: null, pulang: null, jam: null, jadwal: "libur",
  perlu_dicek: false, bagian_kosong: null, penolakan: null, banding: [], izin_hari: null,
  izin_sebagian: null, lembur: false, outlet_id: "01", outlet: "Outlet Contoh",
  revisi: null, sebab: [], jejak: [], belum_absen: false,
};

async function ukuran(nav: Locator) {
  return nav.evaluate((el) => {
    const viewport = { kiri: 0, atas: 0, kanan: document.documentElement.clientWidth, bawah: window.innerHeight };
    const wadah = [];
    for (let induk = el.parentElement; induk; induk = induk.parentElement) {
      const gaya = getComputedStyle(induk);
      const x = /^(auto|scroll|hidden|clip|overlay)$/.test(gaya.overflowX);
      const y = /^(auto|scroll|hidden|clip|overlay)$/.test(gaya.overflowY);
      if (!x && !y) continue;
      const r = induk.getBoundingClientRect();
      wadah.push({
        tag: induk.getAttribute("data-slot") ?? induk.tagName.toLowerCase(), x, y,
        kiri: r.left + induk.clientLeft, kanan: r.left + induk.clientLeft + induk.clientWidth,
        atas: r.top + induk.clientTop, bawah: r.top + induk.clientTop + induk.clientHeight,
      });
    }
    const batas = wadah.reduce((a, b) => ({
      kiri: b.x ? Math.max(a.kiri, b.kiri) : a.kiri, kanan: b.x ? Math.min(a.kanan, b.kanan) : a.kanan,
      atas: b.y ? Math.max(a.atas, b.atas) : a.atas, bawah: b.y ? Math.min(a.bawah, b.bawah) : a.bawah,
    }), viewport);
    const r = el.getBoundingClientRect();
    const kontrol = [...el.querySelectorAll("button,[role=combobox]")].map((t) => {
      const b = t.getBoundingClientRect();
      const potong = Math.max(batas.kiri - b.left, b.right - batas.kanan, batas.atas - b.top, b.bottom - batas.bawah, 0);
      return {
        label: t.getAttribute("aria-label"),
        keadaan: !b.width || !b.height ? "tersembunyi" : b.top >= batas.bawah ? "di bawah"
          : potong > 1 ? "terpotong" : "utuh",
        potong, atas: b.top, bawah: b.bottom,
      };
    });
    return { kontrol, wadah, batas, bawahNav: r.bottom, atasNav: r.top, jarak: batas.bawah - r.bottom };
  });
}

async function gulirSampaiBawah(nav: Locator) {
  await nav.evaluate((el) => {
    for (let induk = el.parentElement; induk; induk = induk.parentElement) {
      if (/^(auto|scroll)$/.test(getComputedStyle(induk).overflowY)) induk.scrollTop = induk.scrollHeight;
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
  });
}

async function bukti(nav: Locator, info: TestInfo, kasus: string, wajibUtuh = true) {
  await expect(nav).toHaveCount(1);
  const hasil = await ukuran(nav);
  await info.attach(kasus, { body: JSON.stringify(hasil, null, 2), contentType: "application/json" });
  expect(hasil.kontrol, kasus).toHaveLength(5);
  if (wajibUtuh) {
    expect(hasil.kontrol.map((k) => k.keadaan), kasus).toEqual(Array(5).fill("utuh"));
  } else {
    expect(hasil.kontrol.map((k) => k.keadaan), kasus).not.toContain("terpotong");
    expect(hasil.kontrol.map((k) => k.keadaan), kasus).not.toContain("tersembunyi");
  }
  return hasil;
}

async function contohRekap(page: Page, jumlah: number) {
  const orang = Array.from({ length: jumlah }, (_, i) => ({
    id: "P88-" + i, nama: "Crew Contoh " + (i + 1), outlet_id: "01", outlet: "Outlet Contoh",
    hari: [{ ...hariDasar, perlu_dicek: true, sebab: ["gps_gagal" as const] }],
  }));
  await page.route("**/rest/v1/rpc/hrd_p48_rekap", (route) => {
    const { p_karyawan } = route.request().postDataJSON();
    const data: RekapAbsen = {
      sampai: bulan + "-30", tertutup: false, outlet: [{ id: "01", nama: "Outlet Contoh" }],
      orang: p_karyawan ? [{ ...orang[0], hari: Array.from({ length: 30 }, (_, i) => ({
        ...hariDasar, tanggal: bulan + "-" + String(i + 1).padStart(2, "0"),
      })) }] : orang,
    };
    return route.fulfill({ json: data });
  });
}

async function pindahHalaman(page: Page, nav: Locator, info: TestInfo, nama: string, halamanPanjang = false) {
  async function ukurUlang(tahap: string) {
    if (halamanPanjang) {
      await bukti(nav, info, nama + tahap + "-sebelum-gulir", false);
      await gulirSampaiBawah(nav);
    }
    const hasil = await bukti(nav, info, nama + tahap);
    if (halamanPanjang) expect(hasil.jarak).toBeGreaterThanOrEqual(15.5);
  }

  await nav.getByRole("combobox", { name: "Baris per halaman" }).click();
  await page.getByRole("option", { name: "50", exact: true }).click();
  await expect(nav.getByRole("combobox", { name: "Baris per halaman" })).toContainText("50");
  await ukurUlang("-ukuran-50");
  await nav.getByRole("button", { name: "Halaman terakhir" }).click();
  await expect(nav.getByText("3 dari 3", { exact: true })).toBeVisible();
  await ukurUlang("-halaman-terakhir");
  await nav.getByRole("button", { name: "Halaman pertama" }).click();
  await expect(nav.getByText("1 dari 3", { exact: true })).toBeVisible();
  await ukurUlang("-halaman-pertama");
}

for (const peran of ["manager", "owner", "hrd"] as const)
  test("P88 BUG-44 Rekap utama, tab dan rincian · " + peran, async ({ browser }, info) => {
    const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran(peran) });
    try {
      const page = await konteks.newPage();
      const lebar = page.viewportSize()!.width;
      await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
      for (const jumlah of [25, 26, 117]) {
        await contohRekap(page, jumlah);
        await page.goto("/head-office/rekap-absen/?bulan=" + bulan);
        const nav = page.getByRole("navigation", { name: judulNav });
        await expect(page.getByRole("table", { name: "Rekap per orang" }).getByText("Crew Contoh 1", { exact: true })).toBeVisible();
        if (jumlah === 25) await expect(nav).toHaveCount(0);
        else {
          await expect(nav).toHaveCount(1);
          await bukti(nav, info, "Rekap-orang-" + jumlah + "-awal");
          if (jumlah === 117 && peran === "manager") await tangkapTema(page, info, "rekap-panjang");
          await gulirSampaiBawah(nav);
          const ujung = await bukti(nav, info, "Rekap-orang-" + jumlah + "-bawah");
          expect(ujung.jarak).toBeGreaterThanOrEqual(15.5);
          if (jumlah === 117) await pindahHalaman(page, nav, info, "Rekap-orang");
        }
        await page.getByRole("tab", { name: /Perlu dicek/ }).click();
        await expect(page.getByRole("table", { name: "Perlu dicek" }).getByText("Crew Contoh 1", { exact: true })).toBeVisible();
        if (jumlah === 25) await expect(nav).toHaveCount(0);
        else {
          await bukti(nav, info, "Rekap-temuan-" + jumlah + "-awal");
          await gulirSampaiBawah(nav);
          await bukti(nav, info, "Rekap-temuan-" + jumlah + "-bawah");
          if (jumlah === 117) {
            if (peran !== "manager") {
              const pilih = page.getByRole("checkbox", { name: /Pilih Crew Contoh 1 / });
              await pilih.check();
              await bukti(nav, info, "Rekap-temuan-terpilih");
              await pilih.uncheck();
            }
            await pindahHalaman(page, nav, info, "Rekap-temuan");
          }
        }
        await page.unroute("**/rest/v1/rpc/hrd_p48_rekap");
      }

      await contohRekap(page, 30);
      await page.goto("/head-office/rekap-absen/?bulan=" + bulan + "&karyawan=P88-0");
      const nav = page.getByRole("navigation", { name: judulNav });
      await expect(page.getByRole("table", { name: "Rincian per hari" })).toHaveAttribute("data-slot", "table");
      await expect(nav).toHaveCount(1);
      await bukti(nav, info, "Rincian-bulan-penuh-awal", false);
      if (peran === "manager") await tangkapTema(page, info, "rincian-bulan-penuh");
      await gulirSampaiBawah(nav);
      expect((await bukti(nav, info, "Rincian-bulan-penuh-bawah")).jarak).toBeGreaterThanOrEqual(15.5);
      await nav.getByRole("button", { name: "Halaman terakhir" }).click();
      await expect(page.getByRole("table", { name: "Rincian per hari" }).getByRole("row")).toHaveCount(6);
      await gulirSampaiBawah(nav);
      expect((await bukti(nav, info, "Rincian-bulan-penuh-akhir")).jarak).toBeGreaterThanOrEqual(15.5);
      await nav.getByRole("combobox", { name: "Baris per halaman" }).click();
      await page.getByRole("option", { name: "50", exact: true }).click();
      await expect(nav.getByText("1 dari 1", { exact: true })).toHaveCount(1);
      await expect(page.getByRole("table", { name: "Rincian per hari" }).getByRole("row")).toHaveCount(31);
      await gulirSampaiBawah(nav);
      expect((await bukti(nav, info, "Rincian-bulan-penuh-ukuran-50")).jarak).toBeGreaterThanOrEqual(15.5);
      await page.reload();
      await expect(nav).toHaveCount(1);
      await gulirSampaiBawah(nav);
      expect((await bukti(nav, info, "Rincian-bulan-penuh-kembali")).jarak).toBeGreaterThanOrEqual(15.5);
      await expect(page.getByRole("table", { name: "Rincian per hari" }).getByRole("row")).toHaveCount(26);
    } finally {
      await konteks.close();
    }
  });

const daftarCK = [
  ["supplier", "Supplier"], ["inventori-stok", "Inventori Stok"], ["purchase-order", "Purchase Order"],
  ["acuan-packing", "Acuan Packing"], ["acuan-produksi", "Acuan Produksi"], ["rencana-produksi", "Rencana Produksi"],
  ["bahan-baku", "Bahan Baku"], ["faktur-pembelian", "Faktur Pembelian"],
  ["stok-opname", "Stok Opname"], ["stok-terbuang", "Stok Terbuang"], ["data-pembeli", "Pembeli"],
  ["penjualan-ke-outlet", "Penjualan"], ["harga-produk", "Harga Produk"], ["log-produksi", "Log Produksi"],
] as const;

for (const [slug, judul] of daftarCK)
  for (const peran of ["owner", "manager", "inventory", "purchasing", "finance"] as const)
    test("P88 BUG-44 " + judul + " · " + peran, async ({ browser }, info) => {
      const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran(peran) });
      try {
        const page = await konteks.newPage();
        const lebar = page.viewportSize()!.width;
        await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
        if (slug === "log-produksi") await page.route("**/rest/v1/rpc/ck_rencana", (route) => route.fulfill({ json: [] }));
        if (slug === "inventori-stok") await page.route("**/rest/v1/ck_produk?**", (route) => route.fulfill({ json: [] }));
        for (const jumlah of [25, 26, 117]) {
          const lepas = await contohPagination(page, slug, jumlah);
          await page.goto("/central-kitchen/" + slug + "/");
          const tabel = page.getByRole("table");
          const baris = tabel.locator("tbody tr:not([data-kerangka]):has(> td:not([colspan]))");
          // Inventori Stok juga merender kepala kelompok di badan tabel.
          await expect.poll(() => baris.count()).toBeGreaterThanOrEqual(25);
          const nav = page.getByRole("navigation", { name: judulNav });
          const nama = slug + "-" + peran + "-" + jumlah;
          if (jumlah === 25) await expect(nav).toHaveCount(0);
          else {
            await bukti(nav, info, nama + "-awal");
            await gulirSampaiBawah(nav);
            expect((await bukti(nav, info, nama + "-bawah")).jarak).toBeGreaterThanOrEqual(15.5);
            if (jumlah === 117) await pindahHalaman(page, nav, info, nama);
          }
          await lepas();
        }
      } finally {
        await konteks.close();
      }
    });

for (const peran of ["owner", "manager", "finance"] as const)
  test("P88 BUG-44 Pembayaran Supplier · " + peran, async ({ browser }, info) => {
    const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran(peran) });
    try {
      const page = await konteks.newPage();
      const lebar = page.viewportSize()!.width;
      await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
      await page.route("**/rest/v1/rpc/fin_ringkasan_wallet", (route) => route.fulfill({ status: 503 }));
      await page.route("**/rest/v1/ck_supplier?*", (route) => route.fulfill({
        json: [{ id: "P88-A", nama: "Supplier Contoh A" }, { id: "P88-B", nama: "Supplier Contoh B" }],
      }));
      let jumlah = 25;
      await page.route("**/rest/v1/ck_faktur?*", (route) => route.fulfill({
        json: Array.from({ length: jumlah }, (_, i) => ({
          id: "P88-" + i, nomor: "FP-P88-" + String(i + 1).padStart(3, "0"), tanggal: "2026-11-30",
          dibuat_pada: "2026-11-30T00:00:00Z", supplier_id: i < 20 ? "P88-A" : "P88-B",
          status: "Diterima", status_bayar: "siap_bayar", jatuh_tempo: "2026-11-30", total: 1200000,
        })),
      }));
      const jalur = "/head-office/pembayaran-supplier/";
      for (jumlah of [25, 26, 117]) {
        await page.goto(jalur);
        const tabel = page.getByRole("table", { name: "Pembayaran Supplier" });
        await expect(tabel.getByRole("link", { name: "Lihat FP-P88-001" })).toBeVisible();
        const selPertama = tabel.getByRole("columnheader", { name: "Faktur" });
        await expect(selPertama).toHaveCSS("position", "sticky");
        const nav = page.getByRole("navigation", { name: judulNav });
        if (jumlah === 25) await expect(nav).toHaveCount(0);
        else {
          await bukti(nav, info, "Finance-" + jumlah + "-awal");
          await gulirSampaiBawah(nav);
          expect((await bukti(nav, info, "Finance-" + jumlah + "-bawah")).jarak).toBeGreaterThanOrEqual(15.5);
          if (jumlah === 117) await pindahHalaman(page, nav, info, "Finance");
        }
      }
      const pilihA = page.getByRole("checkbox", { name: "Pilih semua Faktur Supplier Contoh A", exact: true });
      await pilihA.check();
      await expect(page.getByRole("checkbox", { name: "Pilih FP-P88-001", exact: true })).toBeChecked();
      await expect(page.getByRole("checkbox", { name: "Pilih FP-P88-021", exact: true })).toBeDisabled();
    } finally {
      await konteks.close();
    }
  });

const daftarUkur = [
  { slug: "periksa-foto", judul: "Periksa foto", rpc: "hrd_p48_foto",
    peran: ["owner", "hrd", "manager"] as const,
    baris(i: number, tanggal: string): FotoAbsen {
      return { sumber: "crew", subjek: "P88-F-" + i, tanggal, nama: "Foto Uji " + i,
        outlet_id: "01", outlet: "Outlet Uji", bukti: [], masuk: null, pulang: null,
        status: "belum", atribut: [], alasan: null, revisi: null, terkunci: false };
    }, contoh: "Foto Uji 1" },
  { slug: "freelance", judul: "Freelance", rpc: "hrd_baca_shift_freelance",
    peran: ["owner", "hrd", "manager"] as const,
    baris(i: number, tanggal: string): ShiftHrd {
      return { id: "P88-FL-" + i, nama: "Freelance Uji " + i, outlet_id: "01", outlet: "Outlet Uji",
        status: "berjalan", masuk: tanggal + "T01:00:00Z", pulang: null, detik_dibayar: null, nominal: null,
        peringatan: "jam_pulang_kosong", foto_masuk: null, foto_pulang: null, rekening_lengkap: false,
        catatan_hrd: null, pulang_manual_pada: null, alasan_pulang_manual: null };
    }, contoh: "Freelance Uji 1" },
  { slug: "laporan-pembayaran", judul: "Laporan Pembayaran", rpc: "fin_laporan_pembayaran",
    peran: ["owner", "manager", "finance", "purchasing"] as const,
    baris(i: number, tanggal: string) {
      return { id: "P88-B-" + i, nomor: "BYR-P88-" + i, tanggal, supplier: "Supplier Uji",
        faktur: ["FP-P88-" + i], metode: "transfer", akun: "Akun Uji", total: 40000, biaya_admin: 0,
        status_wallet: "tercatat", bukti: "bukti-uji.pdf", batal_pada: null };
    }, contoh: "BYR-P88-1" },
];

for (const kasus of daftarUkur) for (const peran of kasus.peran)
  test("P88 BUG-44 " + kasus.judul + " · " + peran, async ({ browser }, info) => {
    const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran(peran) });
    try {
      const page = await konteks.newPage();
      const lebar = page.viewportSize()!.width;
      await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
      await page.clock.setFixedTime(new Date("2026-11-29T05:00:00Z"));
      let jumlah = 25;
      await page.route("**/rest/v1/rpc/" + kasus.rpc, (route) => route.fulfill({
        json: Array.from({ length: jumlah }, (_, i) => kasus.baris(i + 1, "2026-11-27")),
      }));
      for (jumlah of [25, 26, 117]) {
        await page.goto("/head-office/" + kasus.slug + "/");
        await expect(page.getByRole("table", { name: kasus.judul }).getByText(kasus.contoh, { exact: true })).toBeVisible();
        const nav = page.getByRole("navigation", { name: judulNav });
        const nama = kasus.slug + "-" + peran + "-" + jumlah;
        if (jumlah === 25) {
          await expect(nav).toHaveCount(0);
          continue;
        }
        await bukti(nav, info, nama + "-awal");
        await gulirSampaiBawah(nav);
        expect((await bukti(nav, info, nama + "-bawah")).jarak).toBeGreaterThanOrEqual(15.5);
        if (jumlah === 117) await pindahHalaman(page, nav, info, nama);
      }
    } finally {
      await konteks.close();
    }
  });

for (const peran of ["owner", "hrd"] as const)
  test("P88 BUG-44 Tunjangan dan dialog pembagian · " + peran, async ({ browser }, info) => {
    const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran(peran) });
    try {
      const page = await konteks.newPage();
      const lebar = page.viewportSize()!.width;
      await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
      let jumlah = 25;
      await page.route("**/rest/v1/rpc/hrd_p55_baca", (route) => route.fulfill({
        json: { ditutup: false, checkpoint: { "01": true }, nilai: {}, pembagian: {} },
      }));
      await page.route("**/functions/v1/periode-gaji", (route) => route.request().method() === "OPTIONS"
        ? route.fulfill({ status: 204, headers: {
          "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS",
          "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
        } }) : route.fulfill({ json: {
          bulan: bulan + "-01", ditutup: null,
          orang: Array.from({ length: jumlah }, (_, i) => ({
            id: "P88-P-" + i, nama: "Crew Uji " + (i + 1), outlet_id: "01", outlet: "Outlet Uji",
            ringkasanHadir: 2, hasil: { komponen: { berhakTunjangan: 1 } },
          })),
        } }));
      for (jumlah of [25, 26, 117]) {
        await page.goto("/head-office/tunjangan-penyesuaian/?bulan=" + bulan);
        const tabel = page.getByRole("table", { name: "Tunjangan/Penyesuaian" });
        await expect(tabel.getByText("Crew Uji 1", { exact: true })).toBeVisible();
        const nav = page.getByRole("navigation", { name: judulNav });
        if (jumlah === 25) await expect(nav).toHaveCount(0);
        else {
          await bukti(nav, info, "Tunjangan-" + peran + "-" + jumlah + "-awal");
          await gulirSampaiBawah(nav);
          await bukti(nav, info, "Tunjangan-" + peran + "-" + jumlah + "-bawah");
          if (jumlah === 117) await pindahHalaman(page, nav, info, "Tunjangan-" + peran + "-" + jumlah);
        }

        await page.getByRole("button", { name: "Bagi per Outlet" }).click();
        const dialog = page.getByRole("dialog", { name: "Bagi per Outlet" });
        const pratinjau = dialog.getByRole("table", { name: "Pratinjau pembagian" });
        await expect(pratinjau.getByText("Crew Uji 1", { exact: true })).toBeVisible();
        const paging = dialog.getByRole("navigation", { name: judulNav });
        const nama = "Pratinjau-pembagian-" + peran + "-" + jumlah;
        if (jumlah === 25) await expect(paging).toHaveCount(0);
        else {
          await bukti(paging, info, nama + "-awal", false);
          await gulirSampaiBawah(paging);
          await bukti(paging, info, nama + "-bawah");
          if (jumlah === 117) await pindahHalaman(page, paging, info, nama, true);
        }
        if (jumlah === 117 && peran === "owner" && process.env.P88_BUKTI && info.project.name.startsWith("chromium")) {
          await page.screenshot({ path: "docs/modul/hrd/qa-screenshot/p88/pratinjau-pembagian-" + lebar + "-terang.png",
            animations: "disabled" });
        }
        await dialog.getByRole("button", { name: "Batal", exact: true }).click();
      }
    } finally {
      await konteks.close();
    }
  });

const periodeUji = "2025-02-01";
const pegawaiGaji = (i: number) => ({
  id: "P88-G-" + i, nama: "Karyawan Uji " + i, jabatan: "Staff", outlet_id: "01", outlet: "Outlet Uji",
  nominal: { tf1: 100000, tf2: 50000, total: 150000 }, hasil: null, bolehRinci: true,
  ringkasanHadir: 2, alasan: null, terlambat: [],
});
const tujuanUji = { bank: "Tujuan Uji", akhir: null, lengkap: false, akun: "Akun Uji" };

async function periksaAmbang(page: Page, info: TestInfo, jumlah: number, nama: string) {
  const nav = page.getByRole("navigation", { name: judulNav });
  if (jumlah === 25) {
    await expect(nav).toHaveCount(0);
    return;
  }
  await bukti(nav, info, nama + "-awal");
  await gulirSampaiBawah(nav);
  expect((await bukti(nav, info, nama + "-bawah")).jarak).toBeGreaterThanOrEqual(15.5);
  if (jumlah === 117) await pindahHalaman(page, nav, info, nama);
}

for (const peran of ["owner", "manager", "finance", "hrd"] as const)
  test("P88 BUG-44 Rekap gaji dan tab Transfer · " + peran, async ({ browser }, info) => {
    const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran(peran) });
    try {
      const page = await konteks.newPage();
      const lebar = page.viewportSize()!.width;
      await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
      let jumlah = 25;
      const daftar = <T,>(buat: (i: number) => T) => Array.from({ length: jumlah }, (_, i) => buat(i + 1));
      await page.route("**/functions/v1/periode-gaji", (r) => r.fulfill({ json: {
        bulan: periodeUji, orang: daftar(pegawaiGaji), bayar: [], slip: {}, tf1Beku: {},
        tidakTampil: [], ditutup: null, temuan: { perluDicek: 0, fotoBelum: 0, absenKosong: 0, bandingMenunggu: 0, izinMenunggu: 0 },
      } }));
      await page.route("**/rest/v1/rpc/hrd_p57_baca", (r) => r.fulfill({ json: {
        rekening: [], transfer: [],
        freelance: daftar((i) => ({ ...tujuanUji, ...pegawaiGaji(i), id: "P88-F-" + i, nominal: 35000,
          mulai: "2025-02-02T08:00:00Z", dibayar_pada: null })),
        voucher: daftar((i) => ({ ...tujuanUji, ...pegawaiGaji(i), id: i, karyawan_id: "P88-G-" + i,
          voucher: 1, nominal: 20000, dibayar_pada: null })),
      } }));
      await page.route("**/rest/v1/rpc/hrd_p57_kompensasi", (r) => r.fulfill({ json: daftar((i) => ({
        ...tujuanUji, ...pegawaiGaji(i), id: "P88-K-" + i, nomor: "KP-UJI-" + i, mulai: "2025-02-04",
        nominal: 40000, dibayar_pada: null, pemulihan: [],
      })) }));
      await page.route("**/rest/v1/rpc/fin_ringkasan_wallet", (r) => r.fulfill({ json: { menunggu: 0 } }));
      await page.route("**/rest/v1/rpc/hrd_p58_wa_tersedia", (r) => r.fulfill({ json: [] }));
      for (jumlah of [25, 26, 117]) {
        await page.goto("/head-office/periode-gaji/?bulan=2025-02&layar=rekap");
        await expect(page.getByRole("table", { name: "Rekap gaji" }).getByText("Karyawan Uji 1", { exact: true })).toBeVisible();
        await periksaAmbang(page, info, jumlah, "rekap-gaji-" + peran + "-" + jumlah);
        if (peran === "hrd") continue;
        for (const tab of ["tf1", "tf2", "freelance", "seblak_berkah", "kompensasi"]) {
          await page.goto("/head-office/transfer-karyawan/?bulan=2025-02&tab=" + tab);
          await expect(page.getByRole("table", { name: tab === "kompensasi" ? "Kompensasi" : "Pembayaran karyawan" })
            .getByText("Karyawan Uji 1", { exact: true })).toBeVisible();
          await periksaAmbang(page, info, jumlah, "transfer-" + tab + "-" + peran + "-" + jumlah);
        }
      }
    } finally {
      await konteks.close();
    }
  });

for (const peran of ["owner", "manager", "hrd"] as const)
  test("P88 BUG-44 Seblak Berkah aktif dan riwayat · " + peran, async ({ browser }, info) => {
    const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran(peran) });
    try {
      const page = await konteks.newPage();
      const lebar = page.viewportSize()!.width;
      await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
      const aktif = "2026-12-01";
      const lewat = "2026-11-01";
      let jumlah = 25;
      await page.route("**/rest/v1/rpc/hrd_berkah_baca", (route) => {
        const p = route.request().postDataJSON().p_bulan ?? aktif;
        return route.fulfill({ json: {
          aktif, hari: aktif, bulan_tersedia: [aktif, lewat], outlet_diatur: true, audit: [],
          pengaturan: { bulan: p, nominal: 20000, jumlah_voucher: 1, salin_dari: null, revisi: 1 },
          outlet: [{ id: "01", nama: "Outlet Uji", dapat: true, bonus: true, aplikasi: "GoFood" }],
          voucher: [{ voucher: 1, tanggal: p.slice(0, 7) + "-11", mulai: p, nominal: 20000 }],
          hasil: Array.from({ length: jumlah }, (_, i) => ({
            id: i + 1, voucher: 1, karyawan_id: "P88-S-" + i, nama: "Crew Berkah " + (i + 1),
            outlet_id: "01", dompet: "GoPay", status: "alpa", kejadian: [{ tanggal: p, jendela: "ini", status: "alpa" }],
            dibayar_pada: null, tujuan_lengkap: true, review: null,
          })),
        } });
      });
      for (jumlah of [25, 26, 117]) {
        await page.goto("/head-office/komponen-gaji/?tab=seblak-berkah");
        await expect(page.getByRole("table", { name: "Seblak Berkah" }).getByText("Crew Berkah 1", { exact: true })).toBeVisible();
        await periksaAmbang(page, info, jumlah, "seblak-aktif-" + peran + "-" + jumlah);
        await page.getByRole("button", { name: "Bulan Seblak Berkah", exact: true }).click();
        await page.getByRole("button", { name: "November 2026", exact: true }).click();
        await expect(page.getByRole("table", { name: "Riwayat penerima" }).getByText("Crew Berkah 1", { exact: true })).toBeVisible();
        await periksaAmbang(page, info, jumlah, "seblak-riwayat-" + peran + "-" + jumlah);
        await page.getByRole("tab", { name: "Status outlet", exact: true }).click();
        await expect(page.getByRole("table", { name: "Status Outlet" }).getByText(/Outlet Uji/)).toBeVisible();
        await expect(page.getByRole("navigation", { name: judulNav })).toHaveCount(0);
      }
    } finally {
      await konteks.close();
    }
  });

test("P88 BUG-44 kategori Wallet dalam kartu · owner", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran("owner") });
  try {
    const page = await konteks.newPage();
    const lebar = page.viewportSize()!.width;
    await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
    let jumlah = 25;
    await page.route("**/rest/v1/rpc/fin_pengaturan_wallet", (r) => r.fulfill({ json: {
      status: "tersambung", ada_token: true, terputus_pada: null,
      akun: [{ id: "akun-uji", nama: "Akun Uji", diizinkan: true }],
    } }));
    await page.route("**/rest/v1/rpc/fin_ringkasan_wallet", (r) => r.fulfill({ json: { menunggu: 0 } }));
    await page.route("**/rest/v1/rpc/hrd_m2_wallet_pengaturan", (r) => r.fulfill({ json: [
      { outlet: "00", nama: "Central Kitchen", akun: null },
    ] }));
    await page.route("**/rest/v1/rpc/fin_kategori_wallet_pengaturan", (r) => r.fulfill({ json: {
      pilihan: [{ id: "kategori-uji", nama: "Kategori Uji" }],
      supplier: Array.from({ length: jumlah }, (_, i) => ({
        id: "P88-W-" + i, nama: "Supplier Uji " + (i + 1), kategori_id: "kategori-uji", kategori_nama: "Kategori Uji",
      })),
      transfer: [{ jenis: "kompensasi", kategori_id: null, kategori_nama: "Beban Karyawan" }],
    } }));
    for (jumlah of [25, 26, 117]) {
      await page.goto("/head-office/pengaturan-wallet/");
      await page.getByRole("tab", { name: "Kategori", exact: true }).click();
      await expect(page.getByRole("tab", { name: "Supplier", exact: true })).toHaveAttribute("aria-selected", "true");
      await expect(page.getByRole("table", { name: "Kategori Wallet" }).getByText("Supplier Uji 1", { exact: true })).toBeAttached();
      const nav = page.getByRole("navigation", { name: judulNav });
      const nama = "wallet-kategori-" + jumlah;
      if (jumlah === 25) await expect(nav).toHaveCount(0);
      else {
        await bukti(nav, info, nama + "-awal", false);
        await gulirSampaiBawah(nav);
        expect((await bukti(nav, info, nama + "-bawah")).jarak).toBeGreaterThanOrEqual(15.5);
        if (jumlah === 117) await pindahHalaman(page, nav, info, nama, true);
      }
    }
  } finally {
    await konteks.close();
  }
});

const tglUji = "2026-11-20";
const waktuUji = tglUji + "T02:00:00Z";
const pengelolaHrd = ["owner", "manager", "hrd"] as const;
const pengelolaOperasional = ["owner", "manager"] as const;
const rpcUkur = (page: Page, nama: string, isi: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (r) => r.fulfill({ json: isi }));
const barisUji = <T,>(jumlah: number, buat: (i: number) => T) => Array.from({ length: jumlah }, (_, i) => buat(i + 1));
const tanggalUnik = (i: number) => new Date(Date.UTC(2026, 10, i)).toISOString().slice(0, 10);
const tempatUji = { id: "01", nama: "Outlet Uji" };
for (const [rute, nama] of [["stok-opname", "Stok Opname"], ["stok-terbuang", "Stok Terbuang"]] as const) {
  test("P88 dialog Atur Barang " + nama + " menjaga tombol dan pagination · inventory", async ({ browser }, info) => {
    const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran("inventory") });
    try {
      const page = await konteks.newPage();
      page.setDefaultTimeout(8000);
      await contohPagination(page, rute, 0);
      const bahan = barisUji(117, (i) => ({
        id: "P88-opname-" + i, nama: "Bahan Uji " + String(i).padStart(2, "0"), sku: "OP-" + i,
        status: "aktif", monitor: false, min_stok: null, kategori_id: "p88",
      }));
      let jumlah = 10;
      await page.route(/\/rest\/v1\/(?:rpc\/)?ck_(bahan|bahan_satuan|produk|kategori|daftar_stok|rekap_stok|stok_saldo)\b/, (route) => {
        const data: Record<string, unknown> = {
          ck_bahan: bahan.slice(0, jumlah), ck_produk: [], ck_kategori: [{ id: "p88", nama: "Kategori Uji" }],
          ck_bahan_satuan: bahan.map(({ id }) => ({ bahan_id: id, satuan: "g", urutan: 1, konversi_ke_dasar: 1, status: "aktif" })),
        };
        return route.fulfill({ json: data[new URL(route.request().url()).pathname.split("/").at(-1)!] ?? [] });
      });
      const atur = page.getByRole("button", { name: "Atur Barang", exact: true });
      const dialog = page.getByRole("dialog");
      const tabel = dialog.getByRole("table", { name: "Pilihan barang" });
      const nav = dialog.getByRole("navigation", { name: judulNav });
      const terapkan = dialog.getByRole("button", { name: "Terapkan (1)", exact: true });
      for (const kasus of [{ jumlah: 10, akhir: false }, { jumlah: 11, akhir: true }, { jumlah: 117, akhir: true }]) {
        jumlah = kasus.jumlah;
        await page.goto("/central-kitchen/" + rute + "/");
        await page.getByRole("button", { name: "Buat dokumen", exact: true }).click();
        await atur.click();
        await expect(tabel.getByRole("row")).toHaveCount(11);
        if (kasus.akhir) {
          await bukti(nav, info, "Atur-Barang-" + jumlah + "-awal");
          await nav.getByRole("button", { name: "Halaman terakhir" }).click();
          await expect(tabel.getByRole("row")).toHaveCount(jumlah % 10 + 1);
          await bukti(nav, info, "Atur-Barang-" + jumlah + "-akhir");
        } else {
          await expect(nav).toHaveCount(0);
        }
        await tabel.locator("tbody tr").last().scrollIntoViewIfNeeded();
        await expect(tabel.getByRole("columnheader").first()).toBeInViewport({ ratio: 1 });
        const pilih = tabel.locator("tbody").getByRole("checkbox").first();
        if (await pilih.isChecked()) await pilih.uncheck();
        await pilih.check();
        const posisi = await terapkan.evaluate((tombol) => {
          const popup = tombol.closest("[role=dialog]")!;
          const wadah = popup.querySelector("[data-slot=table-container]")!;
          const b = tombol.getBoundingClientRect();
          const d = popup.getBoundingClientRect();
          const w = wadah.getBoundingClientRect();
          const diTengah = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
          return { viewport: [innerWidth, innerHeight], tombol: b.toJSON(), dialog: d.toJSON(),
            tabel: w.toJSON(), lapisan: diTengah?.closest("[data-slot]")?.getAttribute("data-slot"),
            kena: tombol.contains(diTengah) };
        });
        await info.attach("Kotak-Atur-Barang-" + jumlah, {
          body: JSON.stringify(posisi), contentType: "application/json",
        });
        expect.soft(posisi.kena, "Titik tengah Terapkan harus mengenai tombol").toBe(true);
        expect.soft(posisi.tabel.bottom).toBeLessThanOrEqual(posisi.tombol.top);
        await terapkan.click({ timeout: 3000 });
        await expect(dialog).toHaveCount(0);
      }
    } finally { await konteks.close(); }
  });
}

const laporanMaintenance = (i: number) => ({
  id: "P88-M-" + i, nomor: "M-P88-" + i, outlet_id: "01", outlet: "Outlet Uji", lokasi: "Dapur",
  aset: "Kompor Uji " + i, dibuat: waktuUji, status: "Belum dikerjakan", revisi: 1, tingkat: "Ringan",
  pelaksana: "Tim Maintenance", validasi: "Valid", mulai: null, selesai: null, verifikasi: null,
  jatuh_tempo: "2026-11-23T02:00:00Z", nominal: null,
});
type PeranUkur = "owner" | "manager" | "hrd" | "logistik" | "finance" | "inventory" | "purchasing" | "crew";
type DaftarTambahan = {
  tataLetak?: "panjang";
  rute: string; judul: string; peran: readonly PeranUkur[]; area?: "outlet"; panjang?: number;
  respons: (jumlah: number, peran: PeranUkur) => Record<string, unknown>;
  buka?: (page: Page) => Promise<void>;
};

const pengajuanUji = (jumlah: number) => ({ hrd_m2_daftar: barisUji(jumlah, (i) => ({
  id: String(i), nomor: "BD-P88-" + i, jenis: "banding", rincian: "lupa_absen",
  status: "Menunggu HRD", tanggal: tanggalUnik(1 + i % 29), nama: "Crew Uji P88", outlet: "Outlet Uji", bukti: [],
})) });

const daftarTambahan: DaftarTambahan[] = [
  { rute: "verifikasi-pengajuan/", judul: "Verifikasi pengajuan", peran: pengelolaHrd, respons: pengajuanUji },
  {
    rute: "broadcast/", judul: "Broadcast", peran: pengelolaHrd,
    respons: (jumlah) => ({ hrd_daftar_broadcast: barisUji(jumlah, (i) => ({
      id: String(i), judul: "Briefing Uji " + i, target: "semua", sasaran: [], wajib: false,
      dikirim: waktuUji, total: 2, konfirmasi: 0,
    })) }),
  },
  {
    rute: "dokumen/", judul: "Dokumen", peran: pengelolaHrd,
    respons: (jumlah) => ({ hrd_sumber_dokumen: [], hrd_daftar_dokumen: { folder_url: null,
      dokumen: barisUji(jumlah, (i) => ({
        id: String(i), judul: "Dokumen Uji " + i, kategori: "Panduan", target: "semua", wajib: false,
        diperbarui: waktuUji, status: "Tampil", kategori_id: "uji",
      })),
    } }),
  },
  {
    rute: "dokumen/?kelola=kategori", judul: "Kategori dokumen", peran: pengelolaHrd, tataLetak: "panjang",
    respons: (jumlah) => ({ hrd_sumber_dokumen: barisUji(jumlah, (i) => ({
      id: String(i), nama: "Kategori Uji " + i, target: "semua", aktif: true, wajib: false,
      drive_id: null, sync_pada: null, jumlah_dokumen: 0,
    })) }),
  },
  {
    rute: "pengantaran-barang/", judul: "Tugas pengantaran terbuka", peran: ["owner", "manager", "purchasing", "logistik"],
    respons: (jumlah, peran) => ({
      hrd_daftar_ambil: {
        hari_ini: tglUji, akun_id: "p88-akun", koreksi: peran === "owner" || peran === "manager",
        lapor: peran !== "manager", konfirmasi: peran !== "logistik",
        daftar: barisUji(jumlah, (i) => ({
          id: String(i), nomor: "FP-UJI-" + i, tanggal: tglUji, supplier: "Pemasok Uji",
          barang: [{ nama: "Bahan Uji", jumlah: 2, satuan: "kg" }], tujuan: "00", antar_ke: "CK",
          status: "Menunggu", status_sistem: "Menunggu", boleh_lapor: peran !== "manager",
          riwayat: [],
        })),
      },
    }),
  },
  {
    rute: "atur-rute/", judul: "Jadwal Khusus", peran: pengelolaOperasional, tataLetak: "panjang",
    respons: (jumlah) => ({ hrd_atur_rute: {
      lokasi: [tempatUji],
      rutin: barisUji(7, (hari) => ({ hari, outlet: [tempatUji.id], tiba: ["10:00"] })),
      pengecualian: barisUji(jumlah, (i) => ({
        tanggal: tanggalUnik(i), jenis: "Tidak jalan", keterangan: "Pengecualian Uji " + i, outlet: [], tiba: [],
      })),
    } }),
    buka: async (page) => {
      await expect(page.getByRole("table", { name: "Jadwal Reguler", exact: true }).locator("tbody tr")).toHaveCount(7);
      await expect(page.getByRole("navigation", { name: judulNav })).toHaveCount(0);
      await page.getByRole("tab", { name: "Jadwal Khusus", exact: true }).click();
    },
  },
  {
    rute: "laporan-checkpoint/", judul: "Laporan CheckPoint", peran: pengelolaOperasional,
    respons: (jumlah) => ({ hrd_laporan_checkpoint: {
      bulan: bulan + "-01", bulan_ini: bulan + "-01", bulan_tersedia: [bulan + "-01"], boleh_sampling: false,
      baris: barisUji(jumlah, (i) => ({
        id: String(i), tanggal: tanggalUnik(1 + i % 29), jenis: "Tiba", outlet: "Outlet Uji " + (i % 5),
        outlet_id: "0" + (1 + i % 5), waktu: waktuUji, batas: "10:00", jam_server: waktuUji,
        offline: false, jarak_meter: 5, status: "Tepat", status_waktu: "Tepat",
      })),
    } }),
  },
  ...[
    { rute: "maintenance/", judul: "Maintenance", peran: pengelolaOperasional },
    { rute: "tugas-maintenance/", judul: "Tugas maintenance", peran: ["logistik"] as const },
  ].map((item): DaftarTambahan => ({
    ...item, respons: (jumlah) => ({ hrd_daftar_maintenance: {
      sekarang: waktuUji, outlet: "01", aturan: null, bulan: [], laporan: barisUji(jumlah, (i) => ({
        ...laporanMaintenance(i), status: item.judul === "Maintenance" ? "Perlu verifikasi" : "Belum dikerjakan",
      })),
    } }),
  })),
  {
    rute: "data-karyawan/", judul: "Data Karyawan", peran: pengelolaHrd,
    respons: (jumlah) => ({ hrd_daftar_karyawan: {
      sudah_impor: true, pengajuan: [], pengelola: [],
      karyawan: barisUji(jumlah, (i) => ({ id: "P88-K-" + i, nama_lengkap: "Karyawan Uji " + i,
        outlet_id: "01", outlet: "Outlet Uji", jabatan: "Staff", akun: "Belum ada akun", tampil_di_web: true, wajib_absen: true })),
    }, hrd_outlet: [tempatUji], hrd_terakhir_masuk: [] }),
  },
  {
    rute: "komponen-gaji/?tab=seblak-berkah", judul: "Status Outlet", peran: pengelolaHrd, tataLetak: "panjang",
    respons: (jumlah) => ({ hrd_berkah_baca: {
      aktif: "2026-12-01", hari: "2026-12-20", bulan_tersedia: ["2026-12-01", bulan + "-01"], outlet_diatur: true, audit: [],
      pengaturan: { bulan: bulan + "-01", nominal: 20000, jumlah_voucher: 1, salin_dari: null, revisi: 1 },
      outlet: barisUji(jumlah, (i) => ({
        id: String(i).padStart(2, "0"), nama: "Outlet Uji " + i, dapat: true, bonus: true, aplikasi: "GoFood",
      })), voucher: [{ voucher: 1, tanggal: "2026-11-13", mulai: bulan + "-01", nominal: 20000 }], hasil: [],
    } }),
    buka: async (page) => {
      await page.getByRole("button", { name: "Bulan Seblak Berkah", exact: true }).click();
      await page.getByRole("button", { name: "November 2026", exact: true }).click();
      await page.getByRole("tab", { name: "Status outlet", exact: true }).click();
    },
  },
  {
    rute: "komponen-gaji/?tab=seblak-berkah", judul: "Pengaturan per Outlet", peran: pengelolaHrd, tataLetak: "panjang",
    respons: (jumlah) => ({ hrd_berkah_baca: {
      aktif: bulan + "-01", hari: tglUji, bulan_tersedia: [bulan + "-01"], outlet_diatur: true, audit: [],
      pengaturan: { bulan: bulan + "-01", nominal: 20000, jumlah_voucher: 1, salin_dari: null, revisi: 1 },
      outlet: barisUji(jumlah, (i) => ({
        id: String(i).padStart(2, "0"), nama: "Outlet Uji " + i, dapat: true, bonus: true, aplikasi: "GoFood",
      })), voucher: [], hasil: [],
    } }),
    buka: async (page) => {
      await page.getByRole("button", { name: "Pengaturan", exact: true }).click();
    },
  },
  {
    rute: "dashboard-hrd/", judul: "Absensi hari ini per Outlet", peran: pengelolaHrd, tataLetak: "panjang",
    respons: (jumlah) => ({
      hrd_p86_beranda: {
        hari: tglUji, dimuat: waktuUji, foto: { jumlah: 0, sejak: null }, pengajuan: {}, freelance: 0,
        aktif: 3 * jumlah, pengganti: 0, onboarding: { berjalan: 0, menunggu_hrd: 0 },
        gaji: { bulan: bulan + "-01", ditutup: false, temuan: 0, tf1: 0, tf2: 0 }, celah: [],
        outlet: barisUji(jumlah, (i) => ({
          id: String(i).padStart(2, "0"), nama: "Outlet Uji " + i, versi: 1, berikutnya: null,
          anggota_jadwal: 3, terjadwal: 3, masuk: 3, telat: 0, belum: 0, lokasi: 0,
          jam_masuk: "07:00", jam_pulang: "15:00", belum_jam_masuk: false,
        })),
      },
      hrd_baca_pengaturan_jadwal: { kebutuhan: { aturan: { tangga: [{ omzet: 0, orang: 3 }], pengali_merah: 1 } } },
      hrd_baca_bulan_jadwal: { omzet: [], abaikan: [], tanggal_merah: [] },
    }),
  },
  {
    rute: "komponen-gaji/?tab=tarif-gaji", judul: "Per karyawan", peran: pengelolaHrd, tataLetak: "panjang",
    respons: (jumlah, peran) => ({ hrd_baca_tarif_gaji: {
      periode: bulan + "-01", boleh_ubah: peran !== "manager", umum: null, per_karyawan: {},
      karyawan: barisUji(jumlah, (i) => ({
        id: "P88-G-" + i, nama: "Karyawan Uji " + i, outlet_id: "01", outlet: "Outlet Uji", jabatan: "Staff",
      })),
    } }),
    buka: async (page) => {
      const tarif = page.getByRole("table", { name: "Tarif umum", exact: true });
      await expect(tarif.locator("tbody tr").first()).toBeVisible();
      await expect(page.getByRole("navigation", { name: judulNav })).toHaveCount(0);
      await page.getByRole("tab", { name: "Per karyawan", exact: true }).click();
    },
  },
];

async function gambarTinjauan(page: Page, info: TestInfo, nama: string) {
  const ambil = process.env.P88_GAMBAR_TINJAUAN;
  if (!ambil || (ambil !== "1" && !ambil.split(",").includes(nama))
    || !info.project.name.startsWith("chromium")
    || (!info.title.endsWith(" · owner") && !info.title.endsWith(" · logistik") && !info.title.endsWith(" · crew"))) return;
  const folder = "docs/modul/hrd/qa-screenshot/p88";
  await mkdir(folder, { recursive: true });
  const awal = await page.locator("html").evaluate((el) => el.classList.contains("dark"));
  try {
    for (const tema of ["terang", "gelap"]) {
      await page.locator("html").evaluate((el, gelap) => el.classList.toggle("dark", gelap), tema === "gelap");
      await page.screenshot({
        path: folder + "/" + nama + "-" + page.viewportSize()!.width + "-" + tema + ".png",
        animations: "disabled", scale: "css",
      });
    }
  } finally {
    await page.locator("html").evaluate((el, gelap) => el.classList.toggle("dark", gelap), awal);
  }
}

async function ukurDaftarTambahan(page: Page, lingkup: Page | Locator, judul: string, jumlah: number,
  info: TestInfo, tataLetak?: DaftarTambahan["tataLetak"]) {
  const tabel = lingkup.getByRole("table", { name: judul, exact: true });
  const baris = tabel.locator("tbody tr:has(td:not([colspan]))");
  await expect(tabel).not.toHaveAttribute("aria-busy", "true");
  await expect(baris).toHaveCount(25);
  const nav = lingkup.getByRole("navigation", { name: judulNav, exact: true });
  if (jumlah === 25) {
    await expect(nav).toHaveCount(0);
    await info.attach(judul + "-25", { body: JSON.stringify({ jumlah, kontrol: 0 }), contentType: "application/json" });
    return;
  }
  await expect(nav.getByText("1 dari " + Math.ceil(jumlah / 25), { exact: true })).toHaveCount(1);
  await bukti(nav, info, judul + "-" + jumlah + "-awal", tataLetak !== "panjang");
  await gulirSampaiBawah(nav);
  const bawah = await bukti(nav, info, judul + "-" + jumlah + "-bawah");
  expect(bawah.jarak).toBeGreaterThanOrEqual(15.5);
  const layarGambar: Record<string, string> = {
    "Absensi hari ini per Outlet": "beranda-hrd-pagination",
    "Snapshot versi jadwal": "snapshot-jadwal-pagination",
    "Pilih teman": "pilih-teman-pagination",
    "Verifikasi pengajuan": "verifikasi-pengajuan-pagination",
    "Pengajuan saya": "pengajuan-saya-pagination",
    "Pengaturan per Outlet": "pengaturan-seblak-pagination",
  };
  if (jumlah === 117 && layarGambar[judul]) await gambarTinjauan(page, info, layarGambar[judul]);
  if (jumlah === 117) await pindahHalaman(page, nav, info, judul, tataLetak === "panjang");
  else {
    await nav.getByRole("button", { name: "Halaman terakhir" }).click();
    await expect(baris).toHaveCount(jumlah - 25);
    await gulirSampaiBawah(nav);
    expect((await bukti(nav, info, judul + "-" + jumlah + "-akhir")).jarak).toBeGreaterThanOrEqual(15.5);
    await nav.getByRole("button", { name: "Halaman pertama" }).click();
    await expect(baris).toHaveCount(25);
    await gulirSampaiBawah(nav);
    expect((await bukti(nav, info, judul + "-" + jumlah + "-kembali")).jarak).toBeGreaterThanOrEqual(15.5);
  }
}

async function sesiCrewPagination() {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api)
    throw new Error("Fixture Crew P88 memakai Supabase lokal.");
  const kode = randomUUID().slice(0, 8);
  const alias = "qa-" + kode;
  const id = "P88-QA-" + kode;
  const sesi = await sesiUji(alias, "inventory", true);
  const akun = String(sesi.user.id);
  if (!/^[a-f0-9-]{36}$/.test(akun)) throw new Error("Akun sintetis P88 tidak valid.");
  const sql = (input: string) => execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id,
    "psql", "-Xq", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], { input, stdio: ["pipe", "pipe", "pipe"] });
  sql(`begin;
    update public.undangan u set peran='crew' from public.profil p where p.id='${akun}' and p.undangan_id=u.id;
    insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,akun_id)
    values ('${id}','01','Crew Uji P88','Staff',true,'${akun}');
    commit;`);
  return { storage: storageUji(sesi), hapus: () => {
    sql(`delete from hrd.karyawan where id='${id}' and akun_id='${akun}';`);
    hapusAkunSkenario(alias);
  } };
}

for (const { tab, judul, panjang } of [
  { tab: "Jam kerja", judul: "Jam kerja per Outlet", panjang: 117 },
  { tab: "Butuh per hari", judul: "Butuh per hari", panjang: 117 },
  { tab: "Omzet Majoo", judul: "Omzet harian", panjang: 30 },
  { tab: "Tanggal merah", judul: "Tanggal merah", panjang: 30 },
] as const) {
  daftarTambahan.push({
    rute: "pengaturan-jadwal/", judul, panjang, peran: pengelolaHrd,
    respons: (jumlah, peran) => {
      const outlet = barisUji(jumlah, (i) => ({ id: String(i).padStart(2, "0"), nama: "Outlet Uji " + i }));
      const boleh_ubah = peran !== "manager";
      return {
        hrd_baca_pengaturan_jadwal: {
          hari_ini: tglUji, boleh_ubah, outlet, bulan_omzet: ["2026-10-01"],
          denda: { revisi: 1, aturan: { jenjang: [{ menit: 1, nominal: 1000 }], lebih_dari: 5, pengali: 1 } },
          kebutuhan: { revisi: 1, aturan: { tangga: [{ omzet: 0, orang: 3 }], pengali_merah: 1 } },
        },
        hrd_baca_jam_kerja_jadwal: { hari_ini: tglUji, boleh_ubah,
          outlet: outlet.map((o) => ({ ...o, aktif: null, mendatang: [] })) },
        hrd_baca_bulan_jadwal: {
          bulan: bulan + "-01", abaikan: [],
          omzet: barisUji(Math.min(jumlah, 30), (i) => ({
            outlet_id: "01", tanggal: "2026-10-" + String(i).padStart(2, "0"), transaksi: 10, omzet: 1000000,
          })),
          tanggal_merah: barisUji(Math.min(jumlah, 30), (i) => ({
            tanggal: tanggalUnik(i), keterangan: "Hari Merah Uji " + i, sumber: "google",
          })),
        },
      };
    },
    buka: async (page) => {
      if (tab === "Jam kerja") {
        for (const [pilihTab, tabel] of [["Denda telat", "Denda telat"], ["Kebutuhan orang", "Tangga kebutuhan orang"]]) {
          await page.getByRole("tab", { name: pilihTab, exact: true }).click();
          await expect(page.getByRole("table", { name: tabel, exact: true })).toBeVisible();
          await expect(page.getByRole("navigation", { name: judulNav })).toHaveCount(0);
        }
      }
      await page.getByRole("tab", { name: tab, exact: true }).click();
    },
  });
}

const daftarOutlet: DaftarTambahan[] = [
  {
    area: "outlet", rute: "absen/", judul: "Pilih teman", peran: ["crew"], tataLetak: "panjang",
    respons: (jumlah) => ({ hrd_absen_hari: {
      sekarang: waktuUji, tanggal: tglUji, id: "P88", nama: "Crew Uji", outlet: "Outlet Uji", outlet_id: "01",
      jam_kerja: { jam_masuk: "10:00", jam_pulang: "22:00", batas_pulang_cepat_menit: 10 },
      titik: null, pengumuman: 0, masuk: null, pulang: null,
      teman: barisUji(jumlah, (i) => ({ id: "Teman-" + i, nama: "Teman Uji " + i, jabatan: "Staff", jenis: "masuk" })),
    } }),
    buka: async (page) => { await page.getByRole("button", { name: "Absenkan teman / freelance", exact: true }).click(); },
  },
  {
    area: "outlet", rute: "jadwal/", judul: "Jadwal Outlet", peran: ["crew"],
    respons: (jumlah) => ({ hrd_jadwal_crew: {
      outlet_id: "01", outlet: "Outlet Uji", berlaku_mulai: tglUji, jam: null,
      anggota: barisUji(jumlah, (i) => ({ id: i, nama: "Crew Uji " + i, jabatan: "Staff", pola: "1111100" })),
    } }),
  },
  {
    area: "outlet", rute: "freelance/", judul: "Freelance", peran: ["crew"], tataLetak: "panjang",
    respons: (jumlah) => ({ hrd_cari_freelance: barisUji(jumlah, (i) => ({
      id: "P88-FL-" + i, nama: "Freelance Uji " + i, outlet_daftar_id: "01", outlet_daftar: "Outlet Uji",
      tanggal_daftar: tglUji, shift_id: null, aksi: null,
    })) }),
    buka: async (page) => { await page.getByRole("button", { name: "Sudah pernah terdaftar", exact: true }).click(); },
  },
  {
    area: "outlet", rute: "lapor-kerusakan/", judul: "Laporan outlet ini", peran: ["crew"], tataLetak: "panjang",
    respons: (jumlah) => ({ hrd_daftar_maintenance: {
      sekarang: waktuUji, outlet: "01", aturan: null, bulan: [], laporan: barisUji(jumlah, laporanMaintenance),
    } }),
  },
  {
    area: "outlet", rute: "panduan/", judul: "Panduan", peran: [...pengelolaHrd, "crew"],
    respons: (jumlah) => ({ hrd_panduan: barisUji(jumlah, (i) => ({
      id: String(i), judul: "Panduan Uji " + i, kategori: "Panduan", perlu_konfirmasi: false,
      versi_id: "Versi-" + i, isi: [], diperbarui: waktuUji, dikonfirmasi: null,
    })) }),
  },
  {
    area: "outlet", rute: "pengajuan-saya/", judul: "Pengajuan saya", peran: ["crew"],
    respons: pengajuanUji,
  },
  {
    area: "outlet", rute: "pengumuman/", judul: "Pengumuman", peran: [...pengelolaHrd, "crew"],
    respons: (jumlah) => ({ hrd_pengumuman: barisUji(jumlah, (i) => ({
      id: String(i), judul: "Pengumuman Uji " + i, isi: "Teks uji", wajib: false, dikirim: waktuUji,
      dibaca: waktuUji, pengirim_peran: "hrd",
    })) }),
  },
  {
    area: "outlet", rute: "payslip-saya/", judul: "Payslip saya", peran: [...pengelolaHrd, "crew", "finance", "inventory", "logistik", "purchasing"],
    respons: (jumlah, peran) => ({
      // Owner tanpa tautan melihat pesan sebelum halaman meminta payslip.
      ...(peran === "owner" ? { hrd_team_outlet: true } : {}),
      hrd_p58_slip_saya: barisUji(jumlah, (i) => ({
        bulan: new Date(Date.UTC(2026, 11 - i, 1)).toISOString().slice(0, 10), versi: 1, terbit_pada: waktuUji,
        isi: { id: "P88", nama: "Crew Uji P88", outlet: "Outlet Uji", jabatan: "Staff", hasil: null, terlambat: [] },
      })),
    }),
  },
  {
    area: "outlet", rute: "riwayat-absen/", judul: "Riwayat absen", peran: ["crew"], tataLetak: "panjang", panjang: 30,
    respons: (jumlah) => ({ hrd_riwayat_absen: {
      bulan, hari_ini: "2026-12-01", pilihan_bulan: [bulan],
      baris: barisUji(jumlah, (i) => ({ ...hariDasar, tanggal: tanggalUnik(i), fase_banding: "lewat" })),
    } }),
  },
];

for (const daftar of [...daftarTambahan, ...daftarOutlet])
  for (const peran of daftar.peran)
    test("P88 tambahan · " + daftar.judul + " · " + peran, async ({ browser }, info) => {
      test.setTimeout(45_000);
      const crew = peran === "crew" ? await sesiCrewPagination() : undefined;
      const storageState = peran === "crew" ? crew!.storage : await storagePeran(peran);
      const konteks = await browser.newContext({ ...info.project.use, storageState });
      try {
        const page = await konteks.newPage();
        page.setDefaultTimeout(8000);
        const lebar = page.viewportSize()!.width;
        await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
        for (const jumlah of [25, 26, daftar.panjang ?? 117]) {
          await page.unrouteAll();
          for (const [rpc, isi] of Object.entries(daftar.respons(jumlah, peran))) await rpcUkur(page, rpc, isi);
          await page.goto("/" + (daftar.area ?? "head-office") + "/" + daftar.rute);
          await daftar.buka?.(page);
          await ukurDaftarTambahan(page, page, daftar.judul, jumlah, info, daftar.tataLetak);
          if (jumlah === 117 && ["Maintenance", "Tugas maintenance"].includes(daftar.judul)) {
            const maintenance = daftar.judul === "Maintenance";
            const judulKartu = maintenance ? "Perlu verifikasi" : "Perlu dikerjakan";
            const kartu = page.getByRole("region", { name: judulKartu, exact: true });
            await kartu.getByRole("button", { name: judulKartu, exact: true }).first().click();
            const rincian = kartu.getByRole("table", { name: maintenance ? "Perlu verifikasi Maintenance" : "Tugas perlu dikerjakan" });
            const terlihat = rincian.filter({ visible: true });
            await expect(terlihat.locator("tbody tr")).toHaveCount(117);
            await expect(kartu.getByRole("navigation", { name: judulNav })).toHaveCount(0);
            await terlihat.locator("tbody tr").last().scrollIntoViewIfNeeded();
            await bukti(page.getByRole("navigation", { name: judulNav }), info, daftar.judul + "-kartu-terbuka-awal", false);
            const nav = page.getByRole("navigation", { name: judulNav });
            await gulirSampaiBawah(nav);
            expect((await bukti(nav, info, daftar.judul + "-kartu-terbuka-bawah")).jarak).toBeGreaterThanOrEqual(15.5);
            await gambarTinjauan(page, info, maintenance ? "maintenance-kartu-terbuka" : "tugas-maintenance-kartu-terbuka");
          }
        }
      } finally { await konteks.close(); crew?.hapus(); }
    });

for (const peran of pengelolaHrd) {
  test("P88 tambahan · Riwayat dan dialog Jadwal · " + peran, async ({ browser }, info) => {
    test.setTimeout(60_000);
    const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran(peran) });
    try {
      const page = await konteks.newPage();
      page.setDefaultTimeout(8000);
      const lebar = page.viewportSize()!.width;
      await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
      for (const jumlah of [25, 26, 117]) {
        await page.unrouteAll();
        const calon = barisUji(jumlah + 1, (i) => ({
          id: "P88-J-" + i, nama: "Crew Jadwal Uji " + i, jabatan: "Staff",
          outlet_asal: "01", jenis_kelamin: null, tampil: true, pola: "1111100",
        }));
        const versi = {
          id: 1, berlaku_mulai: tglUji, peran_penyimpan: "hrd", alasan: "Jadwal uji",
          disimpan_pada: waktuUji, perubahan: [], status: "Aktif",
        };
        await rpcUkur(page, "hrd_jadwal_pengelola", {
          hari_ini: tglUji, paling_cepat: tglUji, boleh_ubah: true, outlet_id: "01",
          outlet: [tempatUji], versi, versi_berikutnya: null, revisi: 1, anggota: [calon[0]], calon, jam: null,
        });
        await rpcUkur(page, "hrd_baca_pengaturan_jadwal", {
          kebutuhan: { aturan: { tangga: [{ omzet: 0, orang: 3 }], pengali_merah: 1 } },
        });
        await rpcUkur(page, "hrd_baca_bulan_jadwal", { omzet: [], abaikan: [], tanggal_merah: [] });
        await rpcUkur(page, "hrd_jadwal_lintas", []);
        await page.route("**/rest/v1/rpc/hrd_jadwal_riwayat", (route) => {
          const json = route.request().postDataJSON()?.p_versi
            ? { ...versi, anggota: calon.slice(1) }
            : barisUji(jumlah, (i) => ({ ...versi, id: i, berlaku_mulai: tanggalUnik(i), status: i === 1 ? "Aktif" : "Berakhir" }));
          return route.fulfill({ json });
        });
        await page.goto("/head-office/jadwal/?outlet=01");
        await page.getByRole("button", { name: "Tambah orang", exact: true }).first().click();
        const tambah = page.getByRole("dialog", { name: "Tambah orang", exact: true });
        await ukurDaftarTambahan(page, tambah, "Karyawan aktif", jumlah, info, "panjang");
        await page.keyboard.press("Escape");
        await expect(tambah).toHaveCount(0);
        if (jumlah === 25) {
          await page.getByRole("button", { name: "Pakai pola contoh", exact: true }).click();
          const pola = page.getByRole("dialog", { name: "Pakai pola contoh", exact: true });
          await expect(pola.getByRole("table", { name: "Pratinjau pola contoh" })).toBeVisible();
          await expect(pola.getByRole("navigation", { name: judulNav })).toHaveCount(0);
          await pola.getByRole("button", { name: "Batal", exact: true }).click();
        }
        await page.getByRole("button", { name: "Riwayat versi", exact: true }).click();
        await ukurDaftarTambahan(page, page, "Riwayat versi", jumlah, info);
        const riwayat = page.getByRole("table", { name: "Riwayat versi", exact: true });
        await riwayat.getByRole("button", { name: /Lihat versi/ }).first().click();
        const snapshot = page.getByRole("dialog", { name: /Versi #1/ });
        await ukurDaftarTambahan(page, snapshot, "Snapshot versi jadwal", jumlah, info, "panjang");
      }
    } finally { await konteks.close(); }
  });
}

const peranCk = ["owner", "manager", "inventory", "purchasing", "finance"] as const;
const idDokCk = "08800000-0000-4000-8000-000000000001";
const dokCk = { id: idDokCk, tanggal: tglUji, dibuat_pada: waktuUji, catatan: "", barang: [], total: 120000 };
const bahanCk = (i: number) => ({ id: "P88-B-" + i, kode: "B-P88-" + i, sku: "B-P88-" + i, nama: "Bahan Uji " + i, status: "aktif" });
const viewUkur = (page: Page, nama: string, isi: unknown) =>
  page.route("**/rest/v1/" + nama + "?*", (r) => r.fulfill({ json: isi }));

const rincianCk = [
  {
    rute: "purchase-order/?id=" + idDokCk, judul: "Purchase Order",
    async fixture(page: Page, jumlah: number) {
      await viewUkur(page, "ck_purchase_order", [{ ...dokCk, nomor: "PO-P88", status: "Menunggu", supplier_id: "P88-S" }]);
      await viewUkur(page, "ck_supplier", [{ id: "P88-S", nama: "Pemasok Uji" }]);
      await viewUkur(page, "ck_purchase_order_baris", barisUji(jumlah, (i) => ({
        id: "PO-UJI-" + i, bahan_id: bahanCk(i).id, nama_bahan: bahanCk(i).nama, bahan_aktif: true,
        satuan: "kg", qty: 1, qty_dasar: 1, konversi: 1, harga_satuan: 12000,
      })));
      await viewUkur(page, "ck_sisa_po", []);
    },
    tabel(page: Page) { return page.getByRole("table").filter({ has: page.getByRole("columnheader", { name: "Harga Satuan (Rp)", exact: true }) }); },
  },
  {
    rute: "faktur-pembelian/?id=" + idDokCk, judul: "Faktur Pembelian",
    async fixture(page: Page, jumlah: number) {
      await viewUkur(page, "ck_faktur", [{ ...dokCk, nomor: "FP-P88", status: "Diterima",
        status_bayar: "siap_bayar", supplier_id: "P88-S", sumber: "Tanpa PO" }]);
      await viewUkur(page, "ck_supplier", [{ id: "P88-S", nama: "Pemasok Uji" }]);
      await viewUkur(page, "ck_bahan", barisUji(jumlah, bahanCk));
      await viewUkur(page, "ck_faktur_baris", barisUji(jumlah, (i) => ({
        id: "FP-UJI-" + i, bahan_id: bahanCk(i).id, satuan: "kg",
        qty_diterima: 1, qty_dasar: 1, konversi: 1, harga_satuan: 12000, subtotal: 12000,
      })));
    },
    tabel(page: Page) { return page.getByRole("table").filter({ has: page.getByRole("columnheader", { name: "Harga Beli (Rp)", exact: true }) }); },
  },
  {
    rute: "penjualan-ke-outlet/?id=" + idDokCk, judul: "Penjualan",
    async fixture(page: Page, jumlah: number) {
      await viewUkur(page, "ck_penjualan", [{ ...dokCk, nomor: "PJ-P88", status: "Final", pembeli_id: "P88-P",
        pembeli_nama: "Pembeli Uji", pembeli_telepon: "", total_barang: jumlah, peran_pembuat: "inventory" }]);
      await viewUkur(page, "ck_penjualan_baris", barisUji(jumlah, (i) => ({
        item_id: bahanCk(i).id, jenis_item: "bahan", nama_barang: bahanCk(i).nama, satuan: "kg",
        qty: 1, harga: 12000, harga_jual_master: 12000, harga_diubah: false,
      })));
      await viewUkur(page, "ck_riwayat_status", []);
    },
    tabel(page: Page) { return page.getByRole("table", { name: "Barang Dijual", exact: true }); },
  },
  {
    rute: "rencana-produksi/", judul: "Rencana Produksi",
    async fixture(page: Page, jumlah: number) {
      const baris = barisUji(jumlah, (i) => ({
        id: "P88-BRS-" + i, produk_id: "P88-PROD-" + i, versi_id: "P88-VERSI-" + i, batch: 1,
        batch_void: 0, packing: [], sisa_belum_dikemas: 0,
      }));
      await rpcUkur(page, "ck_rencana", [{ ...dokCk, nomor: "RP-P88", status: "Aktif", baris, kebutuhan: [] }]);
      await rpcUkur(page, "ck_log_produksi", []);
      await rpcUkur(page, "ck_data_produksi", { versi: [], barang: baris.map((b, i) => ({
        id: b.produk_id, nama: "Produk Uji " + (i + 1), satuan: "kg", harga: 0, saldo: 0,
      })) });
    },
    async buka(page: Page) { await page.getByRole("button", { name: /^Lihat rencana / }).click(); },
    tabel(page: Page) { return page.getByRole("table", { name: "Produk yang Dimasak", exact: true }); },
  },
  ...[
    { judul: "Pergerakan Stok", kolom: "Stok Setelah", harga: false },
    { judul: "Riwayat Harga Beli", kolom: "Harga faktur", harga: true },
  ].map(({ judul, kolom, harga }) => ({
    rute: "inventori-stok/?stok=P88-B-1", judul,
    async fixture(page: Page, jumlah: number) {
      await viewUkur(page, "ck_bahan", [bahanCk(1)]);
      await viewUkur(page, "ck_bahan_satuan", [{ bahan_id: bahanCk(1).id, satuan: "kg", urutan: 1, konversi_ke_dasar: 1, status: "aktif" }]);
      await viewUkur(page, "ck_kartu_stok", barisUji(harga ? 0 : jumlah, (i) => ({
        urutan_simpan: i, tanggal: tanggalUnik(i), kolom_daftar: "Masuk", jenis_mutasi: "masuk",
        perubahan: 1, stok_setelah: i, dibuat_pada: waktuUji, dokumen_id: "P88-MUT-" + i,
      })));
      await page.route("**/rest/v1/ck_daftar_stok?*", (route) => route.fulfill({
        json: new URL(route.request().url()).searchParams.has("item_id")
          ? { harga_modal: 10000 } : [{ item_id: "P88-B-1", saldo: 1000 }],
      }));
      await viewUkur(page, "ck_riwayat_harga_bahan", barisUji(harga ? jumlah : 0, (i) => ({
        id: i, tanggal: tanggalUnik(i), harga_faktur_per_dasar: 10000, harga_modal_sesudah: 10000,
        void: false, faktur_id: "P88-FP-" + i,
      })));
    },
    tabel(page: Page) { return page.getByRole("table").filter({ has: page.getByRole("columnheader", { name: kolom }) }); },
  })),
  {
    rute: "stok-opname/?id=" + idDokCk, judul: "Stok Opname",
    async fixture(page: Page, jumlah: number) {
      await viewUkur(page, "ck_bahan", barisUji(jumlah, bahanCk));
      await viewUkur(page, "ck_bahan_satuan", barisUji(jumlah, (i) => ({
        bahan_id: bahanCk(i).id, satuan: "kg", urutan: 1, konversi_ke_dasar: 1, status: "aktif",
      })));
      await viewUkur(page, "ck_stok_opname", [{ ...dokCk, nomor: "SO-P88", status: "Final", peran_pembuat: "inventory" }]);
      await viewUkur(page, "ck_stok_opname_baris", barisUji(jumlah, (i) => ({
        item_id: bahanCk(i).id, jenis_item: "bahan", stok_fisik: 10, stok_sistem: 9, selisih: 1,
        rincian_satuan: { kg: 10 }, catatan: "",
      })));
      await viewUkur(page, "ck_kartu_stok", []);
      await viewUkur(page, "ck_riwayat_status", []);
    },
    tabel(page: Page) {
      return page.getByRole("table", {
        name: page.viewportSize()!.width === 360 ? /^Barang, Stok Fisik, Stok Sistem/ : /^Barang, Stok Sistem, Stok Fisik/,
      });
    },
  },
];

for (const rincian of rincianCk)
  for (const peran of peranCk)
    test("P88 rincian CK · " + rincian.judul + " · " + peran, async ({ browser }, info) => {
      test.setTimeout(45_000);
      const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran(peran) });
      try {
        const page = await konteks.newPage();
        page.setDefaultTimeout(8000);
        const lebar = page.viewportSize()!.width;
        await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
        for (const jumlah of [10, 11, 117]) {
          await page.unrouteAll();
          await rincian.fixture(page, jumlah);
          await page.goto("/central-kitchen/" + rincian.rute);
          await rincian.buka?.(page);
          const tabel = rincian.tabel(page);
          const nav = page.getByRole("main").getByRole("navigation", { name: judulNav, exact: true });
          const item = rincian.judul === "Stok Opname"
            ? tabel.locator("tbody[data-opname-barang]")
            : tabel.locator("tbody tr:has(td:not([colspan]))");
          await expect(item).toHaveCount(10);
          if (jumlah === 10) {
            await expect(nav).toHaveCount(0);
            await info.attach("Rincian-10", { body: '{"jumlah":10,"kontrol":0}', contentType: "application/json" });
          } else {
            await expect(nav.getByRole("combobox", { name: "Baris per halaman" })).toContainText("10");
            await bukti(nav, info, "Rincian-" + jumlah + "-awal", false);
            await gulirSampaiBawah(nav);
            await bukti(nav, info, "Rincian-" + jumlah + "-bawah");
            if (jumlah === 117 && rincian.judul === "Riwayat Harga Beli") {
              await gambarTinjauan(page, info, "detail-harga-beli-pagination");
            }
            if (jumlah === 117) await pindahHalaman(page, nav, info, "Rincian", true);
            else {
              await nav.getByRole("button", { name: "Halaman terakhir", exact: true }).click();
              await expect(item).toHaveCount(1);
              await gulirSampaiBawah(nav);
              await bukti(nav, info, "Rincian-11-akhir");
              await nav.getByRole("button", { name: "Halaman pertama", exact: true }).click();
              await expect(item).toHaveCount(10);
              await gulirSampaiBawah(nav);
              await bukti(nav, info, "Rincian-11-kembali");
            }
          }
        }
      } finally { await konteks.close(); }
    });

for (const peran of pengelolaHrd)
  test("P88 riwayat karyawan dan akses · " + peran, async ({ browser }, info) => {
    test.setTimeout(45_000);
    const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran(peran) });
    try {
      const page = await konteks.newPage();
      page.setDefaultTimeout(8000);
      const lebar = page.viewportSize()!.width;
      await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
      const orang = { id: "P88-K-1", nama_lengkap: "Karyawan Uji Riwayat", outlet_id: "01", outlet: "Outlet Uji",
        jabatan: "Staff", akun: "Aktif", tampil_di_web: true, wajib_absen: true };
      let jumlah = 5;
      await rpcUkur(page, "hrd_daftar_karyawan", { sudah_impor: true, pengajuan: [], pengelola: [], karyawan: [orang] });
      await rpcUkur(page, "hrd_outlet", [tempatUji]);
      await rpcUkur(page, "hrd_terakhir_masuk", peran === "manager" ? [] : [{
        undangan_id: "P88-UNDANGAN-UJI", karyawan_id: orang.id, alamat_samar: "Akun Uji", terakhir_masuk: null, peran: "crew",
      }]);
      await page.route("**/rest/v1/rpc/hrd_detail_karyawan", (r) => r.fulfill({ json: { ...orang,
        riwayat: barisUji(jumlah, (i) => ({ id: i, aksi: "Ubah data", waktu: waktuUji })),
      } }));
      const menu = page.getByRole("button", { name: "Aksi " + orang.nama_lengkap, exact: true });
      for (jumlah of [5, 6, 117]) {
        await page.goto("/head-office/pengguna/");
        await expect(page).toHaveURL(/\/head-office\/data-karyawan\//);
        if (peran === "manager") await page.getByRole("button", { name: "Lihat detail " + orang.nama_lengkap, exact: true }).click();
        else {
          await menu.click();
          await page.getByRole("menuitem", { name: "Lihat detail", exact: true }).click();
        }
        const tabel = page.getByRole("table", { name: "Riwayat", exact: true });
        await expect(tabel.locator("tbody tr")).toHaveCount(5);
        const nav = page.getByRole("navigation", { name: judulNav, exact: true });
        if (jumlah === 5) await expect(nav).toHaveCount(0);
        else {
          await expect(nav.getByRole("combobox", { name: "Baris per halaman" })).toContainText("5");
          const awal = await ukuran(nav);
          await info.attach("Riwayat-" + jumlah + "-awal", { body: JSON.stringify(awal), contentType: "application/json" });
          expect(awal.kontrol).toHaveLength(5);
          expect(awal.kontrol.map((k) => k.keadaan)).not.toContain("terpotong");
          await gulirSampaiBawah(nav);
          for (const [aksi, baris] of [["Halaman terakhir", jumlah % 5], ["Halaman pertama", 5]] as const) {
            const hasil = await ukuran(nav);
            await info.attach("Riwayat-" + jumlah + "-" + aksi, { body: JSON.stringify(hasil), contentType: "application/json" });
            expect(hasil.kontrol.map((k) => k.keadaan)).toEqual(Array(5).fill("utuh"));
            await nav.getByRole("button", { name: aksi, exact: true }).click();
            await expect(tabel.locator("tbody tr")).toHaveCount(baris);
            await gulirSampaiBawah(nav);
          }
        }
      }
      if (peran !== "manager") {
        await page.route("**/rest/v1/hrd_riwayat_akses?*", (r) => r.fulfill({
          json: barisUji(jumlah, (i) => ({ id: i, waktu: waktuUji, aksi: "diaktifkan", peran_pelaku: "hrd" })),
        }));
        for (jumlah of [25, 26, 117]) {
          await page.goto("/head-office/pengguna/");
          await menu.click();
          await page.getByRole("menuitem", { name: "Akses akun", exact: true }).click();
          const dialog = page.getByRole("dialog", { name: "Akses akun", exact: true });
          await ukurDaftarTambahan(page, dialog, "Riwayat akses", jumlah, info, "panjang");
        }
      }
    } finally { await konteks.close(); }
  });
