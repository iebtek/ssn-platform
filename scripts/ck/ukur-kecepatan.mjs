import { chromium } from "@playwright/test";
import { spawn, execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { portJalur } from "../lokal/port.mjs";

const jalur = portJalur();
if (jalur.id !== "ssn-ck-jalur-2") throw Error("Gunakan SSN_JALUR=2.");
const alamat = "http://127.0.0.1:" + jalur.tes;
const api = "http://127.0.0.1:" + jalur.api;
const ck = "/central-kitchen/";
const out = resolve(process.env.SSN_QA_OUT || "apps/web/out");
const require = createRequire(import.meta.url);
const serve = resolve(require.resolve("serve/package.json"), "../build/main.js");
const menus = [
  ["", "Beranda Central Kitchen", null],
  ["bahan-baku", "Bahan Baku", "Data Utama"],
  ["supplier", "Supplier", "Data Utama"],
  ["inventori-stok", "Inventori Stok", "Stok"],
  ["purchase-order", "Purchase Order", "Pembelian"],
  ["faktur-pembelian", "Faktur Pembelian", "Pembelian"],
  ["stok-opname", "Stok Opname", "Stok"],
  ["stok-terbuang", "Stok Terbuang", "Stok"],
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

const temp = process.env.P6K_WORKDIR;
if (!temp) throw Error("Isi P6K_WORKDIR dengan direktori konfigurasi Supabase lokal jalur 2.");
const meta = JSON.parse(
  execFileSync("pnpm", ["exec", "supabase", "status", "--workdir", temp, "-o", "json"], {
    stdio: ["ignore", "pipe", "ignore"],
  }),
);
if (meta.API_URL !== api) throw Error("Konfigurasi Supabase harus menunjuk jalur 2.");
process.env.NEXT_PUBLIC_SUPABASE_URL = api;
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = meta.PUBLISHABLE_KEY ?? meta.ANON_KEY;
const { sesiUji, storageUji } = await import("../../tests/local-auth.mjs");
const sesi = await sesiUji("qa-p6k-kecepatan", "owner", true);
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
  if (!response.ok) throw Error(rute.split("?")[0] + " gagal (" + response.status + ").");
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
}

if (await fetch(alamat).then(() => true, () => false)) throw Error("Port tes jalur 2 sedang dipakai.");
const server = spawn(
  process.execPath,
  [serve, out, "--listen", "tcp://127.0.0.1:" + jalur.tes, "--no-clipboard"],
  {
    stdio: ["ignore", "ignore", "inherit"],
  },
);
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
  const ukurImpor = process.argv.includes("--impor");
  if (ukurImpor) {
    const { page, context } = await halaman();
    await page.goto(alamat + path("bahan-baku"));
    await tombol(page, "Import data awal").click();
    await page.locator('input[type=file][aria-label="Berkas stok (.xlsx)"]').setInputFiles(process.env.P6K_XLSX);
    await page.locator('input[type=file][aria-label="Berkas supplier (.csv)"]').setInputFiles(process.env.P6K_CSV);
    const mulaiPeriksa = performance.now();
    await tombol(page, "Periksa berkas").click();
    const dialog = page.getByRole("dialog");
    await dialog
      .getByRole("status")
      .filter({ hasText: /122 bahan.*52 produk.*28 supplier/ })
      .waitFor();
    const periksaMs = detik(mulaiPeriksa);
    const konfirmasi = tombol(page, "Konfirmasi import");
    if (await konfirmasi.isDisabled()) {
      console.log(JSON.stringify({ periksaMs, bahan: 122, produk: 52, supplier: 28, tersimpan: false }));
      throw Error("Konfirmasi impor ditahan oleh validasi nama di database berisi data.");
    }
    const mulaiImpor = performance.now();
    await konfirmasi.click();
    const ringkasan = dialog.getByText(/Dibuat [\d.]+ · Diperbarui [\d.]+ · Dilewati [\d.]+/);
    await ringkasan.waitFor();
    const simpanMs = detik(mulaiImpor);
    const ringkasanImpor = await ringkasan.textContent();
    for (const slug of ["bahan-baku", "supplier", "inventori-stok"]) {
      await page.goto(alamat + path(slug));
      await siap(page, slug);
    }
    console.log(
      JSON.stringify({ periksaMs, simpanMs, bahan: 122, produk: 52, supplier: 28, hasil: ringkasanImpor }),
    );
    await context.close();
  } else {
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
        const js = new Set();
        let permintaan = 0;
        const catat = (request) => {
          if (request.url().startsWith(api + "/")) permintaan++;
          if (request.resourceType() === "script" && request.url().startsWith(alamat + "/_next/"))
            js.add(new URL(request.url()).pathname);
        };
        page.on("request", catat);
        let mulai = performance.now();
        await page.goto(alamat + path(slug), { waitUntil: "commit" });
        await siap(page, slug);
        const buka = detik(mulai);
        const jumlah = permintaan;
        const jsGzip = (
          await Promise.all([...js].map(async (url) => gzipSync(await readFile(out + url)).length))
        ).reduce((a, b) => a + b, 0);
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
          const mulai = performance.now();
          await nav.getByRole("link", { name: label, exact: true }).click();
          await siap(halamanMenu, tujuan);
          return detik(mulai);
        };
        const pindah = await pindahKe(slug, judul, grup);
        const lain = slug ? menus[0] : menus[4];
        await pindahKe(...lain);
        const ulang = await pindahKe(slug, judul, grup);
        samples.push({ buka, pindah, ulang, jsGzip, permintaan: jumlah });
        await navigasi.context.close();
      }
      const row = Object.fromEntries(
        Object.keys(samples[0]).map((key) => [key, median(samples.map((s) => s[key]))]),
      );
      console.log(JSON.stringify({ layar: slug || "beranda", ...row }));
    }
    for (const [slug, jenis] of hanyaLayar ? [] : simpan.filter(([slug]) => !target || slug === target)) {
      const times = [];
      for (let i = 0; i < 3; i++) {
        const { page, context } = await halaman();
        await page.goto(alamat + path(slug));
        await tombol(page, /Buat Dokumen/i).click();
        if (jenis === "po" || jenis === "faktur") {
          await page.getByRole("combobox", { name: "Supplier", exact: true }).click();
          await page.getByRole("option", { name: pemasok, exact: true }).click();
        }
        await tombol(page, "Atur Barang").click();
        const dialog = page.getByRole("dialog");
        await dialog.getByRole("textbox", { name: /Cari/ }).fill(nama);
        await dialog.getByRole("checkbox", { name: new RegExp("P6k Bahan 001") }).check();
        await tombol(page, "Terapkan").click();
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
        const mulai = performance.now();
        await tombol(page, /Ya, simpan/i).click();
        await page.getByText(/(?:PO|FP|SO|ST)-\d+-\d+ tersimpan\./).waitFor();
        times.push(detik(mulai));
        await context.close();
      }
      console.log(JSON.stringify({ layar: slug, simpan: median(times) }));
    }
  }
} finally {
  await browser?.close();
  server.kill();
}

async function siap(page, slug) {
  await page.waitForURL(alamat + path(slug));
  const isi = slug
    ? page.locator("main tbody tr:not([data-kerangka]) > td:not([colspan])").first()
    : page.getByText("Faktur terakhir", { exact: true });
  await isi.waitFor();
}
