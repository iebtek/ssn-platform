import { chromium } from "@playwright/test";
import { execFileSync, spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { setTimeout } from "node:timers/promises";
import { portJalur } from "../lokal/port.mjs";

const jalur = portJalur();
const api = "http://127.0.0.1:" + jalur.api;
const alamat = "http://127.0.0.1:" + jalur.tes;
const workdir = process.env.P11M_WORKDIR;
const proyek = process.env.P11M_DB_PROJECT ?? jalur.id;
if (jalur.id !== "ssn-ck-jalur-2" || !workdir || ![jalur.id, "ssn-ck-p11m-jalur-2"].includes(proyek)) {
  throw Error("Gunakan SSN_JALUR=2 dan P11M_WORKDIR untuk proyek ukur lokal.");
}
if (process.argv.includes("--start")) {
  if (proyek === jalur.id) throw Error("--start hanya untuk proyek ukur terpisah.");
  const folder = join(workdir, "supabase");
  mkdirSync(folder, { recursive: true });
  const config = readFileSync("supabase/config.jsonc", "utf8")
    .replace('"ssn-platform-local"', JSON.stringify(proyek))
    .replace(/\b5432\d\b/g, (p) => String(jalur.api + Number(p) - 54321))
    .replaceAll(":4173", ":" + jalur.preview).replaceAll(":4174", ":" + jalur.tes)
    .replaceAll(":3000", ":" + jalur.preview).replaceAll(":4175", ":" + jalur.preview);
  const configFile = join(folder, "config.jsonc");
  if (existsSync(configFile) && readFileSync(configFile, "utf8") !== config) {
    throw Error("P11M_WORKDIR sudah berisi konfigurasi berbeda.");
  }
  if (!existsSync(configFile)) writeFileSync(configFile, config, { flag: "wx" });
  cpSync("supabase/migrations", join(folder, "migrations"), { recursive: true });
  execFileSync("pnpm", ["exec", "supabase", "start", "--workdir", workdir, "-x",
    "studio,edge-runtime,imgproxy,realtime,logflare,vector,mailpit,postgres-meta"], { stdio: "ignore" });
  process.exit(0);
}
const meta = JSON.parse(execFileSync("pnpm", ["exec", "supabase", "status", "--workdir", workdir, "-o", "json"], {
  encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
}));
if (meta.API_URL !== api) throw Error("Alamat Supabase harus memakai jalur 2 lokal.");
process.env.NEXT_PUBLIC_SUPABASE_URL = api;
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = meta.PUBLISHABLE_KEY ?? meta.ANON_KEY;
if (proyek !== jalur.id) {
  // Fixture autentikasi tes mencari kontainer baku jalur 2. Alihkan hanya kontainer itu untuk proyek ukur.
  const docker = execFileSync("which", ["docker"], { encoding: "utf8" }).trim();
  const folder = mkdtempSync(join(tmpdir(), "ssn-p11m-docker-"));
  writeFileSync(join(folder, "docker"), `#!/usr/bin/env node
const { spawnSync } = require("node:child_process");
const args = process.argv.slice(2);
if (args[0] === "exec" && args[1] === "-i" && args[2] === "supabase_db_ssn-ck-jalur-2") {
  args[2] = "supabase_db_ssn-ck-p11m-jalur-2";
}
const child = spawnSync(${JSON.stringify(docker)}, args, { stdio: "inherit" });
process.exitCode = child.status ?? 1;
`, { mode: 0o700 });
  process.on("exit", () => rmSync(folder, { recursive: true, force: true }));
  process.env.PATH = folder + delimiter + process.env.PATH;
}
if (process.argv.includes("--build")) {
  execFileSync("pnpm", ["build"], { stdio: "inherit" });
  process.exit(0);
}
if (process.argv.includes("--e2e")) {
  execFileSync("pnpm", ["test:e2e", ...process.argv.slice(process.argv.indexOf("--e2e") + 1)], { stdio: "inherit" });
  process.exit(0);
}

const { sesiUji, storageUji } = await import("../../tests/local-auth.mjs");
const peran = ["owner", "inventory"];
const sesi = Object.fromEntries(await Promise.all(peran.map(async (p) => [p, await sesiUji("qa-p11m-" + p, p, true)])));
function sql(p, input) {
  const id = sesi[p].user.id;
  return execFileSync("docker", ["exec", "-i", "supabase_db_" + proyek, "psql", "-XqAt", "-v", "ON_ERROR_STOP=1",
    "-v", "aktor=" + id, "-U", "postgres"], { input, encoding: "utf8" }).trim();
}
if (process.argv.includes("--seed")) {
  sql("owner", await readFile(new URL("./ukur-kecepatan-p11m-seed.sql", import.meta.url), "utf8"));
  sql("owner", "analyze;");
}
if (process.argv.includes("--seed") || process.argv.includes("--sql")) {
  const jumlah = sql("owner", `select json_build_object(
    'bahan',(select count(*) from ck.bahan),'produk',(select count(*) from ck.produk where jenis_produk<>'Varian'),
    'varian',(select count(*) from ck.produk where jenis_produk='Varian'),'supplier',(select count(*) from ck.supplier),
    'po',(select count(*) from ck.purchase_order),'faktur',(select count(*) from ck.faktur),
    'rencana',(select count(*) from ck.rencana_produksi),'log',(select count(*) from ck.log_produksi),
    'penjualan',(select count(*) from ck.penjualan),'opname',(select count(*) from ck.stok_opname),
    'kartuStok',(select count(*) from ck.kartu_stok));`);
  console.log(jumlah);
  const kueri = {
    beranda: "select public.ck_beranda()",
    daftarStok: "select item_id,saldo,produk_induk_id,nama_varian from public.ck_daftar_stok order by item_id",
    rekapStok: "select * from public.ck_rekap_stok(date_trunc('month', current_date)::date,current_date)",
    log: `select public.ck_log_produksi('{"ringkas":true}')`,
    rencana: `select public.ck_rencana('{"ringkas":true}')`,
    katalogProduksi: "select public.ck_data_produksi()",
    penjualan: "select * from public.ck_penjualan order by tanggal desc,id",
  };
  for (const p of peran) {
    for (const [nama, query] of Object.entries(kueri)) {
      const samples = [];
      for (let i = 0; i < 3; i++) {
        const hasil = sql(p, `begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', :'aktor', true);
explain (analyze,buffers,format json) ${query};
rollback;`);
        const r = JSON.parse(hasil.slice(hasil.indexOf("[")))[0];
        samples.push(r["Execution Time"]);
      }
      console.log(JSON.stringify({ peran: p, sql: nama, samples }));
    }
    const byte = JSON.parse(sql(p, `begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', :'aktor', true);
select json_build_object('log',octet_length(public.ck_log_produksi('{"ringkas":true}')::text),
  'logPenuh',octet_length(public.ck_log_produksi()::text),
  'rencana',octet_length(public.ck_rencana('{"ringkas":true}')::text),
  'rencanaPenuh',octet_length(public.ck_rencana()::text));
rollback;`).split("\n").at(-1));
    console.log(JSON.stringify({ peran: p, byte }));
  }
  if (!process.argv.includes("--browser")) process.exit(0);
}

const namaBahan = "P11m Bahan 001";
const namaProduk = "P11m Produk 01";
const namaKemasan = "P11m Pouch 100 g";
const idBahan = sql("owner", "select id from ck.bahan where sku='P11M-B1';");
if (!idBahan) throw Error("Data ukur belum tersedia. Jalankan --seed.");
const ck = "/central-kitchen/";
const menus = [
  ["", "Beranda Central Kitchen", ""],
  ["rencana-produksi", "Rencana Produksi", "Produksi"],
  ["log-produksi", "Log Produksi", "Produksi"],
  ["penjualan-ke-outlet", "Penjualan", "Penjualan"],
  ["harga-produk", "Harga Produk", "Penjualan"],
  ["inventori-stok", "Inventori Stok", "Stok"],
  ["detail-stok", "Detail Stok", ""],
  ["acuan-produksi", "Acuan Produksi", "Produksi"],
];
const path = (slug) => slug === "detail-stok"
  ? ck + "inventori-stok/?stok=" + encodeURIComponent(idBahan)
  : ck + (slug ? slug + "/" : "");
const tombol = (page, name) => page.getByRole("button", { name, exact: true });
const timeout = { timeout: 25_000 };
const ms = (awal) => Math.round(performance.now() - awal);
const profilSesi = process.argv.includes("--profil-sesi");
const profil = profilSesi || process.argv.includes("--profil");
const jedaMenu = Number(process.argv.find((arg) => arg.startsWith("--jeda-menu="))?.split("=")[1] ?? 0);
if (!Number.isFinite(jedaMenu) || jedaMenu < 0) throw Error("--jeda-menu harus berupa milidetik non-negatif.");
const hemat = process.argv.find((arg) => arg.startsWith("--hemat="))?.split("=")[1];
if (hemat && !["save-data", "slow-2g", "2g"].includes(hemat)) throw Error("--hemat menerima save-data, slow-2g, atau 2g.");

async function tandaProfil(page, cdp) {
  const { metrics } = await cdp.send("Performance.getMetrics");
  return { mulai: await page.evaluate(() => performance.now()),
    js: metrics.find(({ name }) => name === "ScriptDuration")?.value ?? 0 };
}

async function profilJaringan(page, cdp, tanda) {
  const { metrics } = await cdp.send("Performance.getMetrics");
  const daftar = await page.evaluate((mulai) => performance.getEntriesByType("resource")
    .filter((r) => r.responseEnd > mulai)
    .map((r) => ({ url: r.name, awal: Math.max(r.fetchStart, mulai), akhir: r.responseEnd, byte: r.transferSize })), tanda.mulai);
  const ringkas = (masuk) => {
    const terpilih = daftar.filter(({ url }) => masuk(new URL(url)));
    let batas = 0;
    let sibuk = 0;
    for (const { awal, akhir } of terpilih.sort((a, b) => a.awal - b.awal)) {
      sibuk += Math.max(0, akhir - Math.max(batas, awal));
      batas = Math.max(akhir, batas);
    }
    return { ms: Math.round(sibuk), byte: terpilih.reduce((total, r) => total + r.byte, 0), jumlah: terpilih.length };
  };
  return {
    js: Math.round(((metrics.find(({ name }) => name === "ScriptDuration")?.value ?? 0) - tanda.js) * 1000),
    chunk: ringkas((u) => u.origin === alamat && /^\/_next\/.+\.js$/.test(u.pathname)),
    rute: ringkas((u) => u.origin === alamat && u.pathname.startsWith(ck) && u.pathname.endsWith(".txt")),
    db: ringkas((u) => u.origin === api && u.pathname.startsWith("/rest/v1/")),
    rpc: ringkas((u) => u.origin === api && u.pathname.startsWith("/rest/v1/rpc/")),
  };
}
async function siap(page, slug, nama) {
  if (!slug) return page.locator("[data-beranda-siap=true]").waitFor(timeout);
  if (slug === "detail-stok") return page.getByRole("heading", { name: "Pergerakan Stok", exact: true }).waitFor(timeout);
  await page.getByRole("heading", { name: nama, level: 1, exact: true }).waitFor(timeout);
  await page.getByRole("row").filter({ hasText: /P11m / }).first().waitFor(timeout);
}

if (await fetch(alamat).then(() => true, () => false)) throw Error("Port tes jalur 2 sedang dipakai.");
const require = createRequire(import.meta.url);
const serve = resolve(require.resolve("serve/package.json"), "../build/main.js");
const server = spawn(process.execPath, [
  serve, resolve(process.env.SSN_QA_OUT || "apps/web/out"), "--listen", "tcp://127.0.0.1:" + jalur.tes, "--no-clipboard",
], { stdio: ["ignore", "ignore", "inherit"] });
let browser;
try {
  for (let i = 0; !await fetch(alamat + ck).then((r) => r.ok, () => false); i++) {
    if (i === 49 || server.exitCode !== null) throw Error("Server statis gagal mulai.");
    await setTimeout(100);
  }
  browser = await chromium.launch();
  async function halaman(p, pakai) {
    const context = await browser.newContext({
      storageState: storageUji(sesi[p]), viewport: { width: 360, height: 800 },
      isMobile: true, hasTouch: true, serviceWorkers: "block",
    });
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(timeout.timeout);
      if (hemat) await page.addInitScript((mode) => Object.defineProperty(navigator, "connection", {
        value: Object.assign(new EventTarget(), { saveData: mode === "save-data", effectiveType: mode }),
      }), hemat);
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      if (profil) await cdp.send("Performance.enable");
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false, latency: 40, downloadThroughput: 9e6 / 8,
        uploadThroughput: 1.5e6 / 8, connectionType: "cellular4g",
      });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      return await pakai(page, cdp);
    } finally {
      await context.close();
    }
  }
  async function buka(page, menu) {
    const [slug, nama] = menu;
    const awal = performance.now();
    await page.goto(alamat + path(slug), { waitUntil: "commit" });
    await siap(page, slug, nama);
    return ms(awal);
  }
  async function pindah(page, menu, cdp) {
    const [slug, nama, grup] = menu;
    let aksi = tombol(page, "Lihat stok " + namaBahan);
    if (slug !== "detail-stok") {
      await tombol(page, "Buka atau tutup menu").click();
      const nav = page.getByRole("navigation", { name: "Menu Central Kitchen", exact: true });
      if (grup) {
        const folder = nav.getByRole("button", { name: grup, exact: true });
        if (await folder.getAttribute("aria-expanded") !== "true") await folder.click();
      }
      aksi = nav.getByRole("link", { name: nama, exact: true });
    }
    const tanda = cdp && await tandaProfil(page, cdp);
    const awal = performance.now();
    await aksi.click();
    await siap(page, slug, nama);
    const waktu = ms(awal);
    return tanda ? { waktu, profil: await profilJaringan(page, cdp, tanda) } : waktu;
  }
  async function simpan(page, tombolSimpan, pesan, rpc) {
    const awal = performance.now();
    const [hasil] = await Promise.all([
      page.waitForResponse((r) => new URL(r.url()).pathname === "/rest/v1/rpc/" + rpc, timeout),
      tombolSimpan.click(),
    ]);
    if (!hasil.ok()) throw Error(rpc + " ditolak (" + hasil.status() + ").");
    const rpcMs = ms(awal);
    await page.getByRole("status").filter({ hasText: pesan }).waitFor(timeout);
    return { ui: ms(awal), rpc: rpcMs };
  }
  async function dokumen(page) {
    await buka(page, menus[1]);
    await tombol(page, "Buat Rencana").click();
    await tombol(page, "Atur Produk").click();
    await page.getByRole("dialog", { name: "Atur Produk" }).getByRole("checkbox", { name: namaProduk, exact: true }).check();
    await tombol(page, "Terapkan").click();
    await page.getByRole("textbox", { name: "PIC " + namaProduk, exact: true }).fill("Tim ukur");
    const rencana = await simpan(page, tombol(page, "Simpan"), "Rencana produksi tersimpan", "ck_simpan_rencana");

    await buka(page, menus[2]);
    await tombol(page, "Di luar rencana").click();
    await page.getByRole("combobox", { name: "Produk", exact: true }).click();
    await page.getByRole("option", { name: namaProduk, exact: true }).click();
    await page.getByRole("textbox", { name: "Hasil Real", exact: true }).fill("1000");
    async function dialogSimpan(nama) {
      await tombol(page, nama).click();
      const dialog = page.getByRole("alertdialog", { name: nama + "?", exact: true });
      await dialog.waitFor(timeout);
      await dialog.getByText("Memeriksa patokan opname…", { exact: true }).waitFor({ ...timeout, state: "hidden" });
      return dialog.getByRole("button", { name: "Ya, Simpan", exact: true });
    }
    const masak = await simpan(page, await dialogSimpan("Simpan hasil masak"),
      "Hasil masak tersimpan sebagai Dimasak", "ck_simpan_log_masak");
    await page.getByRole("textbox", { name: "Dipacking " + namaKemasan, exact: true }).fill("10");
    const packing = await simpan(page, await dialogSimpan("Simpan packing"), "Packing ke-1 tersimpan", "ck_simpan_packing");

    await buka(page, menus[3]);
    await tombol(page, "Buat dokumen").click();
    await page.getByRole("combobox", { name: /Pembeli/ }).click();
    await page.getByRole("option", { name: "P11m Pembeli 1", exact: true }).click();
    await tombol(page, "Atur Barang").click();
    const pilih = page.getByRole("dialog", { name: "Atur Barang" });
    await pilih.getByRole("searchbox", { name: "Cari barang untuk dijual" }).fill(namaBahan);
    await pilih.getByRole("checkbox", { name: namaBahan, exact: true }).check();
    await tombol(page, "Terapkan").click();
    await page.getByRole("textbox", { name: "Jumlah " + namaBahan, exact: true }).fill("1");
    await tombol(page, "Simpan Final").click();
    const nota = await simpan(page, page.getByRole("alertdialog").getByRole("button", { name: "Ya, Simpan", exact: true }),
      /PJ-.* tersimpan\./, "ck_final_penjualan");
    return { rencana, masak, packing, nota };
  }
  const target = process.argv.find((arg) => arg.startsWith("--menu="))?.slice(7);
  const nomorPutaran = Number(process.argv.find((arg) => arg.startsWith("--putaran="))?.split("=")[1] ?? 0);
  const awalPutaran = nomorPutaran || 1;
  const akhirPutaran = nomorPutaran || (process.argv.includes("--cek") ? 1 : 3);
  for (let i = awalPutaran; i <= akhirPutaran; i++) {
    console.log(JSON.stringify({ putaran: i, uptime: execFileSync("uptime", { encoding: "utf8" }).trim() }));
    for (const p of peran) {
      if (profilSesi) {
        const sesi = await halaman(p, async (page, cdp) => {
          await buka(page, menus[0]);
          const tanda = await tandaProfil(page, cdp);
          await setTimeout(jedaMenu);
          return profilJaringan(page, cdp, tanda);
        });
        console.log(JSON.stringify({ putaran: i, peran: p, sesi, jedaMenu }));
        continue;
      }
      if (!process.argv.includes("--simpan-saja")) {
        for (const menu of menus.filter(([slug]) => target === undefined || target === slug)) {
          const [slug] = menu;
          const cold = await halaman(p, (page) => buka(page, menu));
          const { first, repeat, idle, pindahProfil } = await halaman(p, async (page, cdp) => {
            const asal = slug === "detail-stok" ? menus[5] : slug ? menus[0] : menus[1];
            await buka(page, asal);
            const tanda = profil && await tandaProfil(page, cdp);
            if (jedaMenu) await setTimeout(jedaMenu);
            const idle = tanda ? await profilJaringan(page, cdp, tanda) : undefined;
            const pertama = await pindah(page, menu, profil ? cdp : undefined);
            if (slug === "detail-stok") {
              await page.getByRole("link", { name: "Kembali ke Inventori Stok", exact: true }).click();
              await siap(page, asal[0], asal[1]);
            } else {
              await pindah(page, asal);
            }
            return { first: pertama.waktu ?? pertama, repeat: await pindah(page, menu), idle, pindahProfil: pertama.profil };
          });
          console.log(JSON.stringify({ putaran: i, peran: p, layar: slug || "beranda", cold, first, repeat, idle, pindahProfil }));
        }
      }
      if (!process.argv.includes("--layar-saja") && target === undefined) {
        console.log(JSON.stringify({ putaran: i, peran: p, simpan: await halaman(p, dokumen) }));
      }
    }
  }
} finally {
  await browser?.close();
  server.kill();
}
