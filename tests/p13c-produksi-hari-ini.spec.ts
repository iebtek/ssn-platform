import { periksaTabelKartuHP } from "./p35-tabel-kartu";
import { buktiKartu, cekTabelKartu } from "./p22c-bukti";
import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";
import { hariProduksi } from "./fixture-produksi-db";

const logPath = "/central-kitchen/log-produksi/";
const layarPath = logPath + "layar/";
const tangkapan = "docs/modul/produksi-ck/qa-screenshot/p13c/";
const hari = hariProduksi;
const lalu = (mundur: number) => new Date(Date.parse(hari + "T00:00:00Z") - mundur * 86_400_000).toISOString().slice(0, 10);
const produk = [
  ["saus", "Saus Sambal", 2], ["wonton", "Wonton Udang", 3], ["siomay", "Siomay Ikan", 2],
  ["kencur", "Bumbu Kencur", 1], ["dimsum", "Dimsum Ayam", 4], ["adonan", "Adonan Wonton", 1],
  ["chili", "Chili Oil Dimsum", 0], ["bakso", "Bakso Ayam", 0], ["minyak", "Minyak Bawang", 0],
] as const;
const susunLog = (id: string, no: number, produksi: string, batch: number, status: string, rencana: boolean, tanggal = hari) => ({
  id, nomor: "LP-" + tanggal.replaceAll("-", "") + "-" + String(no).padStart(3, "0"), tanggal,
  produk_id: produksi, rencana_baris_id: rencana ? "rp-" + produksi : null, batch, hasil_real: 10000,
  status, status_qc: null, alasan_void: status === "Void" ? "Koreksi" : null, versi_id: "v-" + produksi, sisa_belum_dikemas: 9900,
  packing: status === "Dipacking" ? [{ id: "packing-1", tanggal, pic: "Tim Uji", jumlah_terbuang: 0, catatan_qc: "",
    foto: [], stok_terbuang_id: null, stok_terbuang_nomor: null,
    baris: [{ varian_id: "kemasan", jumlah: 1, tidak_lolos: 0, modal_per_kemasan: 10 }] }] : [],
});

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

async function fixture(page: Page, banyak = false, adaRencana = true) {
  const katalog = [...produk, ...(banyak ? Array.from({ length: 25 }, (_, i) => ["tambahan-" + i, "Produk tambahan " + i, 1] as const) : [])];
  const logs = [
    susunLog("log-saus", 3, "saus", 1, "Dimasak", true), susunLog("log-wonton", 2, "wonton", 3, "Dipacking", true),
    susunLog("log-dimsum", 1, "dimsum", 4, "Selesai", true), susunLog("log-adonan", 4, "adonan", 1, "Selesai", true),
    susunLog("log-chili", 5, "chili", 1, "Dimasak", false), susunLog("log-void", 6, "saus", 1, "Void", true),
  ];
  const sisa = [["bakso", "Bakso Ayam", 2400, 1, 4], ["minyak", "Minyak Bawang", 5450, 2, 2]].map(([id, nama, sisa, umur, no]) => {
    const tanggal = lalu(Number(umur));
    const log = susunLog("log-" + id, Number(no), String(id), 1, "Dipacking", false, tanggal);
    logs.push(log);
    return { id: log.id, nomor: log.nomor, nama, satuan: "g", tanggal, sisa };
  });
  let berapaMuat = 0;
  await page.route("**/rest/v1/rpc/ck_beranda", (r) => {
    berapaMuat++;
    return r.fulfill({ json: { hari, waktu: new Date().toISOString(), produksi: { belumDikemas: sisa } } });
  });
  await page.route("**/rest/v1/rpc/ck_rencana", (r) => r.fulfill({ json: adaRencana ? [{
    id: "rencana-hari", tanggal: hari, nomor: "RP-UJI", status: "Aktif",
    baris: katalog.filter((p) => p[2]).map(([id, , batch]) => ({ id: "rp-" + id, batch, produk_id: id,
      versi_id: "v-" + id, pic: "Tim Uji", alasan_void: null, packing: [] })),
  }] : [] }));
  await page.route("**/rest/v1/rpc/ck_data_produksi", (r) => r.fulfill({ json: {
    barang: katalog.map(([id, nama]) => ({ id, nama, satuan: "g", saldo: 9999, harga: 1 })),
    versi: katalog.map(([id, nama]) => ({ id: "v-" + id, produk_id: id, nama, satuan: "g", jenis: id === "adonan" ? "Sub Produk" : "Produk",
      aktif: true, hasil_standar: 10000, toleransi: 5, biaya: 0, bahan: [],
      kemasan: [{ id: "kemasan", nama: "Kemasan Uji", satuan: "pcs", isi: 100, aktif: true, bahan: [] }] })),
  } }));
  await page.route("**/rest/v1/rpc/ck_simpan_packing", (r) => {
    const id = r.request().postDataJSON()?.data?.log_id;
    return r.fulfill({ json: { id, peringatan: [] } });
  });
  await page.route("**/rest/v1/rpc/ck_log_produksi", (r) => {
    const { tanggal, id } = r.request().postDataJSON()?.data ?? {};
    return r.fulfill({ json: logs.filter((l) => (!id || l.id === id) && (!tanggal || l.tanggal === tanggal)) });
  });
  return { muat: () => berapaMuat, logs };
}

test("P13c · kartu terlipat, aksi masak/packing, dan sisa rujuk Log yang tepat", async ({ page, viewport }) => {
  const data = await fixture(page);
  await page.goto(logPath);
  const kartu = page.getByRole("region", { name: "Produksi hari ini" });
  const lipat = kartu.getByRole("button", { name: /Buka atau tutup Produksi hari ini/i });
  await expect(lipat).toHaveAttribute("aria-expanded", "false");
  await expect(kartu).toContainText("69%");
  await expect(kartu.getByRole("img", { name: "5 selesai, 1 dipacking, 3 periksa, 4 belum dicatat" })).toBeVisible();
  if (viewport!.width === 1280) {
    const [garis, penuh, tombol] = await Promise.all([
      kartu.getByRole("img").boundingBox(), kartu.getByRole("link", { name: "Layar penuh" }).boundingBox(), lipat.boundingBox(),
    ]);
    expect(Math.abs(garis!.y - penuh!.y)).toBeLessThan(penuh!.height);
    expect(penuh!.x + penuh!.width).toBeLessThan(tombol!.x);
  } else {
    await expect(kartu.getByRole("link", { name: "Layar penuh" })).toHaveCount(0);
  }
  await buktiKartu(page, kartu, "produksi-tutup");
  const sebelumnya = data.muat();
  await kartu.getByRole("button", { name: "Segarkan" }).click();
  await expect.poll(data.muat).toBeGreaterThan(sebelumnya);
  await lipat.click();
  await expect(lipat).toHaveAttribute("aria-expanded", "true");
  await expect(kartu.getByRole("button", { name: "Catat hasil masak · Saus Sambal", exact: true })).toBeVisible();
  await expect(kartu.getByRole("button", { name: /Lihat LP-.*Dimsum Ayam/ })).toBeVisible();
  const sisa = kartu.getByRole("region", { name: "Belum dikemas dari hari sebelumnya", exact: true }).getByRole("table").filter({ visible: true });
  const rincianSisa = sisa;
  const umurSisa = rincianSisa.getByText("1 hari", { exact: true });
  await expect(umurSisa).toHaveClass(/\bbg-warning\b/);
  await expect(umurSisa.locator("svg.lucide-clock")).toBeVisible();
  if (viewport!.width === 1280) {
    const tabelSisa = sisa;
    await expect(tabelSisa.getByRole("columnheader", { name: "Batch", exact: true })).toBeVisible();
    const bakso = tabelSisa.getByRole("row").filter({ hasText: "Bakso Ayam" });
    await expect(bakso.getByRole("cell", { name: "2.400 g" })).toBeVisible();
    await expect(bakso.getByRole("cell", { name: data.logs.find((l) => l.id === "log-bakso")!.nomor, exact: true })).toBeVisible();
    await cekTabelKartu(tabelSisa);
    await cekTabelKartu(kartu.getByRole("table", { name: "Produksi hari ini" }));
  } else {
    await expect(sisa.getByRole("cell", { name: "2.400 g", exact: true })).toBeVisible();
  }
  if (viewport!.width === 360) {
    await expect(kartu.getByRole("button", { name: "Catat hasil masak · Saus Sambal", exact: true })
      .locator(":scope > svg")).toHaveClass(/lucide-plus/);
    await expect(kartu.getByRole("button", { name: /Lihat LP-.*Dimsum Ayam/ })
      .locator(":scope > svg")).toHaveClass(/lucide-eye/);
  }
  await periksaTabelKartuHP(page, kartu.getByRole("table", { name: "Produksi hari ini", exact: true }), "produksi", true);
  await periksaTabelKartuHP(page, sisa, "belum-dikemas");
  await buktiKartu(page, kartu, "produksi-buka");
  await kartu.getByRole("button", { name: "Tambah packing · Wonton Udang", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Packing ke-2 · Wonton Udang/ })).toBeVisible();
  await expect(page.locator("[data-kepala-detail]").getByText(data.logs[1].nomor + " · Wonton Udang", { exact: true })).toBeVisible();
  const muatSebelumSimpan = data.muat();
  await page.getByRole("textbox", { name: "Layak jual Kemasan Uji", exact: true }).fill("1");
  await page.getByRole("textbox", { name: "Catatan", exact: true }).fill("Catatan waste uji");
  await page.getByRole("button", { name: "Simpan packing", exact: true }).click();
  const konfirmasi = page.getByRole("alertdialog", { name: "Simpan packing?" });
  await expect(konfirmasi).toBeVisible();
  await konfirmasi.getByRole("button", { name: "Ya, Simpan", exact: true }).click();
  await expect(page.getByText("Packing ke-2 tersimpan. Periksa lalu selesaikan Log.", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Kembali ke Log Produksi" }).click();
  await expect.poll(data.muat).toBeGreaterThan(muatSebelumSimpan);
  await expect(lipat).toHaveAttribute("aria-expanded", "false");
  await lipat.click();
  await kartu.getByRole("button", { name: "Tambah packing · Bakso Ayam", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Packing ke-2 · Bakso Ayam/ })).toBeVisible();
  const lama = data.logs.find((l) => l.id === "log-bakso")!;
  await expect(page.locator("[data-kepala-detail]").getByText(lama.nomor + " · Bakso Ayam", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport!.width);
});

test("P13c · tanpa Rencana, Log luar rencana dan sisa masih dapat dibuka", async ({ page }) => {
  await fixture(page, false, false);
  await page.goto(logPath);
  const kartu = page.getByRole("region", { name: "Produksi hari ini" });
  await expect(kartu.getByText("belum ada rencana", { exact: true })).toBeVisible();
  await expect(kartu.getByText("0 batch", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Buka Rencana Produksi" })).toHaveCount(0);
  await expect(page.locator("[data-kartu-produksi] a[href*='/rencana-produksi']")).toHaveCount(0);
  await kartu.getByRole("button", { name: /Buka atau tutup Produksi hari ini/i }).click();
  await expect(kartu.getByRole("button", { name: "Tambah packing · Chili Oil Dimsum", exact: true })).toBeVisible();
  await expect(kartu.getByRole("button", { name: "Tambah packing · Bakso Ayam", exact: true })).toBeVisible();
  await page.goto(layarPath);
  const monitor = page.getByRole("main");
  await expect(monitor.getByText("Belum ada Rencana Produksi hari ini", { exact: true })).toBeVisible();
  await expect(monitor.locator("a[href*='/rencana-produksi']")).toHaveCount(0);
  await expect(monitor.getByRole("heading", { name: "Chili Oil Dimsum", exact: true })).toBeVisible();
  await expect(monitor.getByRole("heading", { name: "Bakso Ayam", exact: true })).toBeVisible();
});

test("P13c · Rencana Selesai tetap dihitung di kartu dan monitor", async ({ page }) => {
  const { logs } = await fixture(page);
  const pilih = logs.find((l) => l.id === "log-dimsum")!;
  const kepala = (status: string, id: string, batch: number) => ({
    id: "rencana-" + id, tanggal: hari, nomor: "RP-" + id, status,
    baris: [{ id: "rp-" + id, batch, produk_id: id, versi_id: "v-" + id, pic: "Tim Uji", alasan_void: null, packing: [] }],
  });
  await page.route("**/rest/v1/rpc/ck_rencana", (r) => r.fulfill({ json: [
    kepala("Selesai", "dimsum", 4), kepala("Draf", "siomay", 3), kepala("Void", "kencur", 2),
  ] }));
  await page.route("**/rest/v1/rpc/ck_log_produksi", (r) => r.fulfill({ json: [pilih] }));
  const namaSegmen = "4 selesai, 0 dipacking, 0 periksa, 0 belum dicatat";
  await page.goto(logPath);
  const kartu = page.getByRole("region", { name: "Produksi hari ini" });
  await expect(kartu).toContainText("100%");
  await expect(kartu.getByRole("img", { name: namaSegmen })).toBeVisible();
  await kartu.getByRole("button", { name: /Buka atau tutup Produksi hari ini/i }).click();
  await expect(kartu.getByRole("button", { name: "Lihat " + pilih.nomor + " · Dimsum Ayam", exact: true })).toBeVisible();
  await page.goto(layarPath);
  await expect(page.getByText("100%", { exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: namaSegmen })).toBeVisible();
  const ubin = page.locator("[data-ubin-produk]");
  await expect(ubin).toHaveCount(1);
  await expect(ubin.getByRole("heading", { name: "Dimsum Ayam" })).toBeVisible();
});

test("P13c · layar monitor segar tiap 15 menit, gulir otomatis bisa dijeda, Escape dan Keluar", async ({ page, viewport }) => {
  const data = await fixture(page, true);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.clock.install({ time: Date.now() });
  await page.goto(viewport!.width === 1280 ? logPath : layarPath);
  if (viewport!.width === 1280) await page.getByRole("link", { name: "Layar penuh" }).click();
  const area = page.getByRole("region", { name: /Daftar produk dan sisa belum dikemas/ });
  await expect(page).toHaveURL(layarPath);
  await expect(area.locator("[data-ubin-produk]")).toHaveCount(32);
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Catat hasil masak|Tambah packing/ })).toHaveCount(0);
  await expect(page.getByText(/diperbarui .* berikutnya/)).toBeVisible();
  const gulir = () => area.evaluate((el) => el.scrollTop);
  const judul = page.getByRole("heading", { name: "Produksi hari ini", exact: true });
  const { x, y } = (await judul.boundingBox())!;
  await page.clock.runFor(500);
  await expect.poll(gulir).toBeGreaterThan(0);
  await area.dispatchEvent("wheel", { deltaY: 50 });
  const awal = await gulir();
  await page.clock.runFor(2_000);
  expect(await gulir()).toBe(awal);
  await page.clock.fastForward(31_000);
  await page.clock.runFor(500);
  expect(await gulir()).toBeGreaterThan(awal);
  expect(await judul.boundingBox()).toMatchObject({ x, y });
  await expect(judul).toBeInViewport();
  const semula = data.muat();
  await page.clock.fastForward(15 * 60_000);
  await expect.poll(data.muat).toBeGreaterThan(semula);
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(logPath);
  await page.goto(layarPath);
  await page.getByRole("link", { name: "Keluar", exact: true }).click();
  await expect(page).toHaveURL(logPath);
});

test("P13c · preferensi pengurangan gerakan menonaktifkan gulir otomatis", async ({ page }) => {
  await fixture(page, true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install({ time: Date.now() });
  await page.goto(layarPath);
  const area = page.getByRole("region", { name: /Daftar produk dan sisa belum dikemas/ });
  await expect(area.locator("[data-ubin-produk]")).toHaveCount(32);
  expect(await area.evaluate((el) => el.scrollHeight)).toBeGreaterThan(await area.evaluate((el) => el.clientHeight));
  expect(await page.evaluate(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
  await page.clock.runFor(2_000);
  expect(await area.evaluate((el) => el.scrollTop)).toBe(0);
});

test("P13c · sesi berakhir menyembunyikan data dan login kembali menuju monitor", async ({ page, baseURL }, info) => {
  await fixture(page);
  const sesiBaru = await sesiUji("qa-p13c-masuk-kembali", "inventory", true);
  const masukBaru = storageUji(sesiBaru).origins[0].localStorage;
  await page.addInitScript((baru) => {
    if (location.search === "?p13c=selesai") {
      for (const { name, value } of baru) localStorage.setItem(name, value);
    } else if (!sessionStorage.getItem("p13c-sesi-uji")) {
      const auth = localStorage.getItem("sb-127-auth-token");
      if (!auth) return;
      const token = JSON.parse(auth).access_token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/");
      const { session_id } = JSON.parse(atob(token));
      localStorage.setItem("ssn:aktivitas-sesi", JSON.stringify({ sesi: session_id, waktu: Date.now() - 25 * 3_600_000 }));
      sessionStorage.setItem("p13c-sesi-uji", "ya");
    }
  }, masukBaru);
  await page.route("**/auth/v1/settings", (r) => r.fulfill({ json: { external: { google: true } } }));
  await page.route("**/auth/v1/authorize?**", (r) => r.fulfill({
    contentType: "text/html",
    body: "<script>location.replace(" + JSON.stringify(baseURL + "/masuk/?p13c=selesai") + ")</script>",
  }));
  await page.goto(layarPath);
  await expect(page.getByRole("heading", { name: "Sesi berakhir, silakan login lagi" })).toBeVisible();
  await expect(page.locator("[data-ubin-produk]")).toHaveCount(0);
  if (process.env.P13C_GAMBAR && info.project.name === "chromium-1280") {
    await page.setViewportSize({ width: 1536, height: 864 });
    for (const [tema, label] of [["light", "terang"], ["dark", "gelap"]]) {
      await page.locator("html").evaluate((el, nama) => el.classList.toggle("dark", nama === "dark"), tema);
      await banding(page, await page.getByRole("main").locator("[data-slot=card]").screenshot({ animations: "disabled" }), "sesi-1536", tema, label);
    }
  }
  await page.getByRole("button", { name: "Login dengan Google" }).click();
  await expect(page).toHaveURL(layarPath);
  await expect(page.locator("[data-ubin-produk]").first()).toBeVisible();
});

test("P13c · peran di luar CK tidak dapat membaca monitor", async ({ browser, baseURL, viewport }) => {
  const context = await browser.newContext({ baseURL, viewport, storageState: await storagePeran("hrd") });
  try {
    const page = await context.newPage();
    const data = await fixture(page);
    await page.goto(layarPath);
    await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
    expect(data.muat()).toBe(0);
  } finally { await context.close(); }
});

async function banding(page: Page, hasil: Buffer, keadaan: string, tema: string, label: string) {
  const contoh = await readFile("/tmp/p13c-mock-" + keadaan + "-" + tema + ".png");
  const galeri = await page.context().newPage();
  try {
    await galeri.setViewportSize({ width: keadaan.includes("360") ? 750 : 3900, height: 1300 });
    await galeri.setContent(`<style>body{margin:0;background:${tema === "dark" ? "#161616;color:white" : "#eee;color:black"};font:16px system-ui}main{display:flex;gap:12px;width:max-content;padding:8px}img{display:block}h2{font-size:16px;margin:0 0 6px}</style>
      <main>${[[contoh, "Mockup owner"], [hasil, "Aplikasi lokal"]].map(([gambar, judul]) => `<section><h2>${judul}</h2><img src="data:image/png;base64,${(gambar as Buffer).toString("base64")}"></section>`).join("")}</main>`);
    await galeri.locator("main").screenshot({ path: tangkapan + "banding-" + keadaan + "-" + label + ".png" });
  } finally { await galeri.close(); }
}

test("P13c · dua baris ubin utuh pada kedua ukuran LCD", async ({ page, viewport }, info) => {
  test.skip(viewport!.width !== 1280, "Ukuran LCD diperiksa pada proyek laptop.");
  await fixture(page);
  await page.goto(layarPath);
  for (const [width, height] of [[1536, 864], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    const ubin = page.locator("[data-ubin-produk]");
    await expect(ubin).toHaveCount(7);
    const kotak = await Promise.all((await ubin.all()).map((el) => el.boundingBox()));
    expect(new Set(kotak.map((k) => k!.y)).size).toBe(2);
    for (const k of kotak) {
      expect(k!.y + k!.height).toBeLessThanOrEqual(height);
      expect(k!.x + k!.width).toBeLessThanOrEqual(width);
    }
    if (process.env.P13C_GAMBAR && info.project.name.startsWith("chromium")) {
      for (const [tema, label] of [["light", "terang"], ["dark", "gelap"]]) {
        await page.locator("html").evaluate((el, nama) => el.classList.toggle("dark", nama === "dark"), tema);
        await banding(page, await page.screenshot({ animations: "disabled" }), "lcd-" + width, tema, label);
      }
    }
  }
});

test("P13c · tangkapan kartu untuk perbandingan mockup", async ({ page, viewport }, info) => {
  test.skip(!process.env.P13C_GAMBAR || !info.project.name.startsWith("chromium"), "Khusus pengambilan bukti lokal.");
  await fixture(page);
  await page.addInitScript((lebar) => {
    if (lebar === 1280) localStorage.setItem("ssn-sidebar-aplikasi", "terbuka");
  }, viewport!.width);
  await page.goto(logPath);
  const kartu = page.getByRole("region", { name: "Produksi hari ini" });
  const lipat = kartu.getByRole("button", { name: /Buka atau tutup Produksi hari ini/i });
  for (const keadaan of ["tutup", "buka"]) {
    if (keadaan === "buka") await lipat.click();
    for (const [tema, label] of [["light", "terang"], ["dark", "gelap"]]) {
      await page.locator("html").evaluate((el, nama) => el.classList.toggle("dark", nama === "dark"), tema);
      await banding(page, await kartu.screenshot({ animations: "disabled" }), keadaan + "-" + viewport!.width, tema, label);
    }
  }
});
