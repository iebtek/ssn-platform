import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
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

async function pindahHalaman(page: Page, nav: Locator, info: TestInfo, nama: string) {
  await nav.getByRole("combobox", { name: "Baris per halaman" }).click();
  await page.getByRole("option", { name: "50", exact: true }).click();
  await expect(nav.getByRole("combobox", { name: "Baris per halaman" })).toContainText("50");
  await bukti(nav, info, nama + "-ukuran-50");
  await nav.getByRole("button", { name: "Halaman terakhir" }).click();
  await expect(nav.getByText("3 dari 3", { exact: true })).toBeVisible();
  await bukti(nav, info, nama + "-halaman-terakhir");
  await nav.getByRole("button", { name: "Halaman pertama" }).click();
  await expect(nav.getByText("1 dari 3", { exact: true })).toBeVisible();
  await bukti(nav, info, nama + "-halaman-pertama");
}

test("P88 BUG-44 kontrol utuh saat daftar utama dibuka, sebelum klik", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran("manager") });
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
        if (jumlah === 117) await tangkapTema(page, info, "rekap-panjang");
        await gulirSampaiBawah(nav);
        const ujung = await bukti(nav, info, "Rekap-orang-" + jumlah + "-bawah");
        expect(ujung.jarak).toBeGreaterThanOrEqual(15.5);
        if (jumlah === 117) await pindahHalaman(page, nav, info, "Rekap-orang");
      }
      await page.getByRole("tab", { name: /Perlu dicek/ }).click();
      await expect(page.getByRole("table", { name: "Perlu dicek" }).getByText("Crew Contoh 1", { exact: true })).toBeVisible();
      if (jumlah === 25) await expect(nav).toHaveCount(0);
      else await bukti(nav, info, "Rekap-temuan-" + jumlah + "-awal");
      await page.unroute("**/rest/v1/rpc/hrd_p48_rekap");
    }

    await contohRekap(page, 30);
    await page.goto("/head-office/rekap-absen/?bulan=" + bulan + "&karyawan=P88-0");
    const nav = page.getByRole("navigation", { name: judulNav });
    await expect(page.getByRole("table", { name: "Rincian per hari" })).toHaveAttribute("data-slot", "table");
    await expect(nav).toHaveCount(1);
    await bukti(nav, info, "Rincian-bulan-penuh-awal", false);
    await tangkapTema(page, info, "rincian-bulan-penuh");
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

for (const kasus of [
  { slug: "supplier", tabel: "Supplier" },
  { slug: "inventori-stok", tabel: "Inventori Stok" },
  { slug: "purchase-order", tabel: "Purchase Order" },
  { slug: "acuan-packing", tabel: "Acuan Packing" },
  { slug: "acuan-produksi", tabel: "Acuan Produksi" },
  { slug: "rencana-produksi", tabel: "Rencana Produksi" },
  { slug: "log-produksi", tabel: "Log Produksi" },
]) test("P88 BUG-44 daftar CK " + kasus.slug, async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran("inventory") });
  try {
    const page = await konteks.newPage();
    const lebar = page.viewportSize()!.width;
    await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
    await contohPagination(page, kasus.slug);
    await page.goto("/central-kitchen/" + kasus.slug + "/");
    const nav = page.getByRole("navigation", { name: judulNav, exact: true });
    await expect(nav).toHaveCount(1);
    await bukti(nav, info, kasus.tabel + "-26-awal");
    await gulirSampaiBawah(nav);
    expect((await bukti(nav, info, kasus.tabel + "-26-bawah")).jarak).toBeGreaterThanOrEqual(15.5);
    await nav.getByRole("button", { name: "Halaman terakhir" }).click();
    await expect(nav.getByText("2 dari 2", { exact: true })).toBeVisible();
    await bukti(nav, info, kasus.tabel + "-26-terakhir");
    await nav.getByRole("button", { name: "Halaman pertama" }).click();
    await expect(nav.getByText("1 dari 2", { exact: true })).toBeVisible();
  } finally {
    await konteks.close();
  }
});

test("P88 BUG-44 Finance memakai tabel horizontal dan halaman tetap terjangkau", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran("finance") });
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
