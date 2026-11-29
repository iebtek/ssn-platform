import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { centralKitchen, menuItems } from "../../apps/web/app/gaya/workspaces.ts";
import { portJalur } from "../lokal/port.mjs";

const jalur = portJalur();
if (jalur.id !== "ssn-ck-jalur-3") throw Error("Gunakan SSN_JALUR=3.");
const alamat = "http://127.0.0.1:" + jalur.tes;
const api = "http://127.0.0.1:" + jalur.api;
const ck = "/central-kitchen/";
const out = resolve(process.env.SSN_QA_OUT || "apps/web/out");
const require = createRequire(import.meta.url);
const serve = resolve(require.resolve("serve/package.json"), "../build/main.js");
// Adaptasi scripts/ck/ukur-kecepatan.mjs (P6k).
const menus = [
  ["", centralKitchen.home, null],
  ...menuItems(centralKitchen, false).map(({ path, name, group }) => [path.slice(ck.length, -1), name, group.name]),
];
const master = [
  ["bahan-baku", "Buat bahan baku", "Nama bahan", "Bahan baku tersimpan."],
  ["supplier", "Buat supplier", "Nama supplier", "Supplier tersimpan."],
  ["data-pembeli", "Tambah pembeli", "Nama pembeli", "Pembeli tersimpan."],
];
const simpan = [
  ["purchase-order", "po"],
  ["faktur-pembelian", "faktur"],
  ["stok-opname", "opname"],
  ["stok-terbuang", "terbuang"],
];
const pemasok = "[C#2] P6k Supplier 01";
const nama = "[C#2] P6k Bahan 001";
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const tombol = (page, name) => page.getByRole("button", { name, exact: true });
const detik = (awal) => Math.round(performance.now() - awal);
const path = (slug) => ck + (slug ? slug + "/" : "");

if (process.env.NEXT_PUBLIC_SUPABASE_URL !== api || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  throw Error("Jalankan melalui scripts/ukur/jalur-p9h.mjs ukur.");
}
const { sesiUji, storageUji } = await import("../../tests/local-auth.mjs");
const sesi = await sesiUji("qa-p9h-kecepatan", "owner", true);
const stamp = Date.now().toString(36);
async function panggil(rute, data) {
  const response = await fetch(api + "/rest/v1/" + rute, {
    headers: {
      apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      Authorization: "Bearer " + sesi.access_token,
      "Content-Type": "application/json",
    },
    method: data ? "POST" : "GET",
    body: data && JSON.stringify(data),
  });
  if (!response.ok) {
    const masalah = await response.json();
    throw Error(rute.split("?")[0] + " gagal (" + response.status + ", " + (masalah.code || "tanpa kode") + ").");
  }
  return response.json();
}
const rpc = (fungsi, data) => panggil("rpc/ck_" + fungsi, { data });

async function seed() {
  const buat = (n, panjang, awal) =>
    Array.from({ length: n }, (_, i) => awal + String(i + 1).padStart(panjang, "0"));
  await rpc("impor_awal", {
    bahan: buat(120, 3, "[C#2] P6k Bahan ").map((nama, i) => ({
      nama,
      sku: "P6K-B" + i,
      kategori: "Uji P6k",
      satuan: [{ satuan: "g", konversi_ke_dasar: 1, harga_beli: 100 }],
    })),
    supplier: buat(30, 2, "[C#2] P6k Supplier ").map((nama) => ({ nama })),
    produk: [],
  });
  const [supplier] = await panggil("ck_supplier?nama=eq." + encodeURIComponent(pemasok));
  const [bahan] = await panggil("ck_bahan?nama=eq." + encodeURIComponent(nama));
  const tanggal = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
  const baris = [{ bahan_id: bahan.id, satuan: "g", qty: 1000, harga_satuan: 100 }];
  const sumber = { tanggal, supplier_id: supplier.id, baris };
  const label = "[C#2] P6k seed";
  const views = { po: "purchase_order", faktur: "faktur", opname: "stok_opname", terbuang: "stok_terbuang" };
  for (const [, jenis] of simpan) {
    const ada = await panggil("ck_" + views[jenis] + "?select=id&catatan=eq." + encodeURIComponent(label));
    for (let i = ada.length; i < 50; i++) {
      await rpc("simpan_" + jenis, {
        ...(jenis === "po" || jenis === "faktur" ? sumber : { tanggal, baris: [] }),
        catatan: label,
        draf: jenis !== "faktur" || i > 0,
      });
    }
  }
  const jumlah = Object.fromEntries(await Promise.all([
    "bahan", "supplier", "pembeli", ...Object.values(views),
  ].map(async (tabel) => [tabel, (await panggil("ck_" + tabel + "?select=id")).length])));
  const target = { bahan: 120, supplier: 30, pembeli: 0, purchase_order: 50, faktur: 50, stok_opname: 50, stok_terbuang: 50 };
  for (const [tabel, jumlahTarget] of Object.entries(target)) {
    if (jumlah[tabel] !== jumlahTarget) throw Error("Fixture " + tabel + ": " + jumlah[tabel] + ", seharusnya " + jumlahTarget);
  }
  console.log(JSON.stringify({ fixture: jumlah }));
}

if (await fetch(alamat).then(() => true, () => false)) throw Error("Port tes jalur 3 sedang dipakai.");
const server = spawn(
  process.execPath,
  [serve, out, "--listen", "tcp://127.0.0.1:" + jalur.tes, "--no-clipboard"],
  {
    stdio: ["ignore", "ignore", "inherit"],
  },
);
const cacheBerkas = new Map();
let browser;
try {
  for (let i = 0; i < 50; i++) {
    if (
      await fetch(alamat + ck).then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    if (i === 49 || server.exitCode !== null) throw Error("Server statis gagal mulai.");
    await new Promise((r) => setTimeout(r, 100));
  }
  browser = await chromium.launch();
  async function halaman() {
    const context = await browser.newContext({
      storageState: storageUji(sesi),
      viewport: { width: 360, height: 800 },
      isMobile: true,
      hasTouch: true,
      serviceWorkers: "block",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 20,
      downloadThroughput: 9e6 / 8,
      uploadThroughput: 1.5e6 / 8,
      connectionType: "cellular4g",
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await context.route(api + "/**", async (route) => {
      await new Promise((r) => setTimeout(r, 150));
      await route.continue();
    });
    return { page, context };
  }
  if (process.argv.includes("--seed")) await seed();
  const hanyaSimpan = process.argv.includes("--simpan-saja");
  const hanyaLayar = process.argv.includes("--layar-saja");
  const target = process.argv.find((arg) => arg.startsWith("--menu="))?.slice(7);
  for (const [slug, judul, grup] of hanyaSimpan
    ? []
    : menus.filter(([slug]) => !target || slug === target)) {
    const samples = [];
    for (let i = 0; i < 3; i++) {
      const { page, context } = await halaman();
      const jejakBuka = catatJaringan(page);
      const mulai = performance.now();
      await page.goto(alamat + path(slug), { waitUntil: "commit" });
      await siap(page, slug);
      const buka = detik(mulai);
      const jaringanBuka = jejakBuka();
      const jumlah = jaringanBuka.api.length;
      const jsGzip = jaringanBuka.js.reduce((a, b) => a + b.gzip, 0);
      await context.close();
      const navigasi = await halaman();
      const halamanMenu = navigasi.page;
      await halamanMenu.goto(alamat + path(slug ? "" : "purchase-order"));
      await siap(halamanMenu, slug ? "" : "purchase-order");
      const nav = halamanMenu.getByRole("navigation", { name: "Menu Central Kitchen", exact: true });
      const pindahKe = async (tujuan, label, grupMenu) => {
        await tombol(halamanMenu, "Buka atau tutup menu").click();
        if (grupMenu) {
          const menu = nav.getByRole("button", { name: grupMenu, exact: true });
          if (await menu.getAttribute("aria-expanded") !== "true") await menu.click();
        }
        const jejak = catatJaringan(halamanMenu);
        const mulai = performance.now();
        await nav.getByRole("link", { name: label, exact: true }).click();
        await siap(halamanMenu, tujuan);
        return { ms: detik(mulai), ...jejak() };
      };
      const pindah = await pindahKe(slug, judul, grup);
      const lain = slug ? menus[0] : menus.find(([id]) => id === "purchase-order");
      await pindahKe(...lain);
      const ulang = await pindahKe(slug, judul, grup);
      samples.push({ buka, pindah: pindah.ms, ulang: ulang.ms, jsGzip, permintaan: jumlah,
        jaringanBuka, jaringanPindah: pindah, jaringanUlang: ulang });
      await navigasi.context.close();
    }
    const row = Object.fromEntries(
      ["buka", "pindah", "ulang", "jsGzip", "permintaan"].map((key) => [key, median(samples.map((s) => s[key]))]),
    );
    console.log(JSON.stringify({ layar: slug || "beranda", ...row, sampelLayar: samples }));
  }
  for (const [slug, jenis] of hanyaLayar ? [] : simpan.filter(([slug]) => !target || slug === target)) {
    const times = [];
    for (let i = 0; i < 3; i++) {
      const { page, context } = await halaman();
      await page.goto(alamat + path(slug));
      await siap(page, slug);
      await tombol(page, /^Buat Dokumen$/i).click();
      if (jenis === "po" || jenis === "faktur") {
        await page.getByRole("combobox", { name: "Supplier", exact: true }).click();
        await page.getByRole("option", { name: pemasok, exact: true }).click();
      }
      await tombol(page, "Atur Barang").click();
      const dialog = page.getByRole("dialog");
      await dialog.getByRole("textbox", { name: /Cari/ }).fill(nama);
      await dialog.getByRole("checkbox", { name: new RegExp("P6k Bahan 001") }).check();
      await tombol(page, "Terapkan").click();
      await dialog.waitFor({ state: "hidden" });
      if (jenis === "opname") await page.getByLabel("g", { exact: true }).fill("1000");
      else await page.getByLabel(jenis === "faktur" ? "Diterima" : "Jumlah", { exact: true }).fill("1");
      if (jenis === "po" || jenis === "faktur")
        await page.getByLabel(jenis === "po" ? "Harga satuan" : "Harga Beli", { exact: true }).fill("100");
      if (jenis === "terbuang") {
        await page.getByRole("combobox", { name: "Alasan", exact: true }).click();
        await page.getByRole("option", { name: "Rusak" }).click();
        await page.getByLabel("Ambil/Pilih foto " + nama).setInputFiles("tests/p5-foto-contoh.jpg");
        await tombol(page, "Perbesar foto " + nama).waitFor();
      }
      await tombol(page, "Simpan Final").click();
      times.push(await waktuSimpan(page, /^Ya, simpan$/i, /(?:PO|FP|SO|ST)-\d+-\d+ tersimpan\./));
      await context.close();
    }
    console.log(JSON.stringify({ layar: slug, simpan: median(times.map((s) => s.ms)), sampelSimpan: times }));
  }
  for (const [slug, buat, label, pesan] of hanyaLayar ? [] : master.filter(([slug]) => !target || slug === target)) {
    const samples = [];
    for (let i = 0; i < 3; i++) {
      const { page, context } = await halaman();
      await page.goto(alamat + path(slug));
      await siap(page, slug);
      await tombol(page, buat).click();
      await page.getByLabel(label, { exact: true }).fill("[Contoh] P9h " + stamp + " " + i);
      if (slug === "bahan-baku") {
        await page.getByLabel("SKU bahan", { exact: true }).fill("P9H-" + stamp + "-" + i);
        await page.getByLabel("Nama satuan", { exact: true }).fill("g");
      } else {
        await page.getByLabel("Telepon", { exact: true }).fill("uji");
      }
      samples.push(await waktuSimpan(page, "Simpan", pesan));
      await context.close();
    }
    console.log(JSON.stringify({ layar: slug, simpan: median(samples.map((s) => s.ms)), sampelSimpan: samples }));
  }
} finally {
  await browser?.close();
  server.kill();
}

async function siap(page, slug) {
  await page.waitForURL(alamat + path(slug));
  const isi = slug
    ? page.locator("main tbody tr:not([data-kerangka]) > td:not([colspan])")
      .or(page.locator("main tbody").getByText("Belum ada data yang sesuai.", { exact: true })).first()
    : page.locator("[data-beranda-siap]");
  await isi.waitFor();
}

async function waktuSimpan(page, label, pesan) {
  const jejak = catatJaringan(page);
  const mulai = performance.now();
  await tombol(page, label).click();
  await page.getByText(pesan).waitFor();
  return { ms: detik(mulai), ...jejak() };
}


function ukuranBerkas(path) {
  if (!cacheBerkas.has(path)) {
    const isi = readFileSync(out + path);
    const penanda = [
      ["React/Next", "Minified React error"],
      ["Supabase", "GoTrueClient"],
      ["grafik Beranda", "dotted-background-pattern-penjualan"],
      ["Recharts", "recharts-surface"],
      ["impor XLSX", "SheetNames"],
      ["PDF Nota/PO", "saveAsPDF"],
      ["form dokumen", "Atur Barang"],
      ["tabel CK", "Pagination tabel"],
    ].filter(([, tanda]) => isi.includes(tanda)).map(([nama]) => nama);
    cacheBerkas.set(path, { path, gzip: gzipSync(isi).length, penanda });
  }
  return cacheBerkas.get(path);
}

function catatJaringan(page) {
  const awal = performance.now();
  const js = new Set();
  const panggilan = new Map();
  function mulai(request) {
    const url = new URL(request.url());
    if (url.origin === api) {
      const nama = url.pathname.startsWith("/storage/") ? "/storage/v1/object" : url.pathname;
      panggilan.set(request, { rute: nama, metode: request.method(), mulai: detik(awal) });
    }
    if (url.origin === alamat && url.pathname.startsWith("/_next/") && url.pathname.endsWith(".js")) js.add(url.pathname);
  }
  function selesai(request) {
    const catatan = panggilan.get(request);
    if (catatan) catatan.selesai = detik(awal);
  }
  page.on("request", mulai);
  page.on("requestfinished", selesai);
  return () => {
    page.off("request", mulai);
    page.off("requestfinished", selesai);
    return { api: [...panggilan.values()], js: [...js].map(ukuranBerkas).sort((a, b) => b.gzip - a.gzip) };
  };
}
