import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import type { ShiftHrd } from "../apps/web/app/head-office/freelance/data";
import type { FotoAbsen } from "../apps/web/app/head-office/periksa-foto/data";
import type { HariAbsen, RekapAbsen } from "../apps/web/app/head-office/rekap-absen/data";
import { mkdir } from "node:fs/promises";
import { contohPagination } from "./p21f-fixture-pagination";
import { storagePeran } from "./local-auth.mjs";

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
    await bukti(nav, info, nama + tahap);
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
      await nav.getByRole("button", { name: "Halaman pertama" }).click();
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
        await expect(tabel.getByRole("link", { name: "FP-P88-001" })).toBeVisible();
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
          await expect(page.getByRole("table", { name: tab === "kompensasi" ? "Kompensasi" : "Transfer karyawan" })
            .getByText("Karyawan Uji 1", { exact: true })).toBeVisible();
          await periksaAmbang(page, info, jumlah, "transfer-" + tab + "-" + peran + "-" + jumlah);
        }
      }
    } finally {
      await konteks.close();
    }
  });

for (const peran of ["owner", "manager", "hrd", "finance"] as const)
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
        await page.goto("/head-office/seblak-berkah/");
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
      await expect(page.getByRole("table", { name: "Kategori per supplier" }).getByText("Supplier Uji 1", { exact: true })).toBeAttached();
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
