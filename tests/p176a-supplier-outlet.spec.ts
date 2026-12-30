import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";

const outlet = "/outlet/supplier/";
const ck = "/central-kitchen/supplier/";
const tabel = (p: Page) => p.getByRole("table", { name: "Supplier", exact: true });
const tombol = (p: Page, name: string) => p.getByRole("button", { name, exact: true });
const pagination = (p: Page) => p.getByRole("navigation", { name: "Pagination tabel", exact: true });
const row = (p: Page, nama: string) => tabel(p).getByRole("row").filter({ has: p.getByText(nama, { exact: true }) });
const kode = () => randomUUID().slice(0, 8);
const folder = "docs/modul/outlet/qa-screenshot/p176-a";
const sistem = { id: "CK", sumber: "CK", nama: "Central Kitchen", status: "aktif", kota: null, telepon: null,
  alamat: null, keterangan: null, termin_hari: null, kategori_wallet_id: null, kategori_wallet: null, ada_metode_bayar: null };
const pemasok = Array.from({ length: 116 }, (_, n) => ({
  ...sistem, id: "P176A-" + (n + 1), sumber: "supplier_luar",
  nama: n === 0 ? "[C#1] Supplier dengan nama panjang untuk cek tabel HP" : "[C#1] Supplier " + String(n + 1).padStart(3, "0"),
  status: n % 4 === 2 ? "nonaktif" : "aktif", kota: n % 2 ? "Cimahi" : "Bandung", telepon: "Uji",
  termin_hari: n % 4, ada_metode_bayar: n % 2 === 0,
}));
const contoh = [sistem, ...pemasok];

async function ukur(page: Page) {
  const width = page.viewportSize()!.width;
  await page.setViewportSize({ width, height: width === 360 ? 800 : 720 });
  await page.addInitScript(() => {
    localStorage.setItem("ssn-theme", "light");
    localStorage.setItem("ssn-outlet-aktif", "02");
  });
}

async function bukti(page: Page, nama: string) {
  if (!process.env.P176A_GAMBAR || !test.info().project.name.startsWith("chromium")) return;
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + ".png",
    scale: "css", animations: "disabled", mask: [page.getByRole("button", { name: /Menu akun/ })], maskColor: "#888888" });
}

async function buktiDuaTema(page: Page, nama: string) {
  if (!process.env.P176A_GAMBAR || !test.info().project.name.startsWith("chromium")) return;
  const html = page.locator("html");
  await bukti(page, nama + "-terang");
  await html.evaluate((el) => el.classList.add("dark"));
  try {
    await bukti(page, nama + "-gelap");
  } finally {
    await html.evaluate((el) => el.classList.remove("dark"));
  }
}

async function layout(page: Page) {
  await expect(tabel(page)).not.toHaveAttribute("aria-busy", "true");
  await expect(pagination(page)).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const [judul, cari, isi, kaki] = await Promise.all([
    page.getByRole("heading", { level: 1, name: "Supplier", exact: true }),
    page.getByRole("searchbox"), tabel(page), pagination(page),
  ].map(async (el) => (await el.boundingBox())!));
  return { kiri: [judul.x, cari.x, isi.x, kaki.x].map(Math.round), posisi: [judul.y, kaki.y].map(Math.round), lebarCari: Math.round(cari.width) };
}

async function cekKontrolHalaman(page: Page) {
  const kontrol = pagination(page).getByRole("button").or(pagination(page).getByRole("combobox"));
  await expect(kontrol).toHaveCount(5);
  const kotak = await kontrol.evaluateAll((elemen) => elemen.map((el) => {
    const b = el.getBoundingClientRect();
    let kiri = 0, atas = 0, kanan = innerWidth, bawah = innerHeight;
    for (let p = el.parentElement; p; p = p.parentElement) {
      const gaya = getComputedStyle(p), r = p.getBoundingClientRect();
      if (/^(auto|scroll|hidden|clip)$/.test(gaya.overflowX)) {
        kiri = Math.max(kiri, r.left);
        kanan = Math.min(kanan, r.right);
      }
      if (/^(auto|scroll|hidden|clip)$/.test(gaya.overflowY)) {
        atas = Math.max(atas, r.top);
        bawah = Math.min(bawah, r.bottom);
      }
    }
    return b.width > 0 && b.left >= kiri - 1 && b.top >= atas - 1 && b.right <= kanan + 1 && b.bottom <= bawah + 1;
  }));
  expect(kotak).toEqual([true, true, true, true, true]);
}

test.describe("Owner", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("kolom, tema, filter, gulir HP dan pagination Supplier", async ({ page }) => {
    await ukur(page);
    const layar = page.viewportSize()!.width;
    let jumlah = 5;
    await page.route("**/rpc/outlet_daftar_supplier", (r) => r.fulfill({ json: contoh.slice(0, jumlah) }));
    await page.route("**/rest/v1/ck_supplier?*", (r) => r.fulfill({ json: pemasok.slice(0, 26) }));
    await page.route("**/rpc/hrd_pengumuman", (r) => r.fulfill({ json: [] }));
    await page.goto("/outlet/inventori-stok/");
    await expect(page.getByRole("button", { name: "Pilih outlet" })).toContainText(/02/);
    const bukaMenu = tombol(page, "Buka atau tutup menu");
    if (await bukaMenu.getAttribute("aria-expanded") !== "true") await bukaMenu.click();
    const menuOutlet = page.getByRole("navigation", { name: "Menu Outlet", exact: true });
    await menuOutlet.getByRole("link", { name: "Supplier", exact: true }).click();
    await expect(page).toHaveURL(/\/outlet\/supplier\/$/);
    if (await bukaMenu.getAttribute("aria-expanded") === "true") await bukaMenu.click();
    await expect(row(page, "[C#1] Supplier 004")).toBeVisible();
    await expect(pagination(page)).toHaveCount(0);
    await expect(tabel(page).getByRole("columnheader")).toHaveText(["Nama", "Kota", "Telepon", "Termin", "Metode bayar", "Status", "Aksi"]);
    await expect(page.getByRole("button", { name: "Pilih outlet" })
      .or(page.getByRole("combobox", { name: "Pilih outlet" }))).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(layar);
    await bukti(page, "daftar-terang");
    await tombol(page, "Ganti tema terang atau gelap").click();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await bukti(page, "daftar-gelap");

    jumlah = 25;
    await page.reload();
    await expect(row(page, "[C#1] Supplier 024")).toBeVisible();
    await expect(pagination(page)).toHaveCount(0);

    const cari = page.getByRole("searchbox", { name: "Cari supplier" });
    await expect(tombol(page, "Metode bayar kosong")).toHaveCount(0);
    await expect(row(page, "[C#1] Supplier 002")).toBeVisible();
    await cari.fill("[C#1] supplier 002");
    await expect(tabel(page).locator("tbody tr")).toHaveCount(1);
    await page.getByRole("button", { name: /^Filter Status/ }).click();
    await page.getByRole("option", { name: /Nonaktif/ }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByText("Tidak ada hasil yang cocok")).toBeVisible();
    await tombol(page, "Hapus pencarian dan filter").click();

    await tombol(page, "Kolom").click();
    await page.getByRole("option", { name: "Telepon" }).click();
    await page.keyboard.press("Escape");
    await expect(tabel(page).getByRole("columnheader", { name: "Telepon" })).toHaveCount(0);

    jumlah = 26;
    await page.reload();
    await expect(pagination(page)).toContainText("1 dari 2");
    await cekKontrolHalaman(page);
    const outletLayout = await layout(page);
    await page.goto(ck);
    const ckLayout = await layout(page);
    expect(ckLayout.kiri).toEqual(outletLayout.kiri);
    expect(ckLayout.lebarCari).toBe(outletLayout.lebarCari);
    expect(ckLayout.posisi[1]).toBe(outletLayout.posisi[1]);
    expect(Math.abs(ckLayout.posisi[0] - outletLayout.posisi[0])).toBeLessThanOrEqual(layar === 360 ? 4 : 0);
    await tombol(page, "Metode bayar kosong").click();
    await expect(row(page, "[C#1] Supplier 002")).toBeVisible();
    await expect(row(page, "[C#1] Supplier 001")).toHaveCount(0);

    jumlah = contoh.length;
    await page.goto(outlet);
    await expect(pagination(page)).toContainText("1 dari 5");
    if (layar === 360) {
      const gulir = tabel(page).locator("..");
      const kolomNama = tabel(page).getByRole("columnheader", { name: "Nama", exact: true });
      const kolomAksi = tabel(page).getByRole("columnheader", { name: "Aksi", exact: true });
      const kiri = (await kolomNama.boundingBox())!.x, kanan = (await kolomAksi.boundingBox())!.x;
      expect(await gulir.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(0);
      await gulir.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
      await expect.poll(async () => (await kolomNama.boundingBox())!.x).toBe(kiri);
      await expect.poll(async () => Math.abs((await kolomAksi.boundingBox())!.x - kanan)).toBeLessThanOrEqual(1);
    }
    await cekKontrolHalaman(page);
    await tombol(page, "Halaman terakhir").click();
    await expect(pagination(page)).toContainText("5 dari 5");
    await expect(row(page, "[C#1] Supplier 116")).toBeVisible();
    await pagination(page).getByRole("combobox", { name: "Baris per halaman" }).click();
    await page.getByRole("option", { name: "50", exact: true }).click();
    await expect(pagination(page)).toContainText("1 dari 3");
    await tombol(page, "Halaman terakhir").click();
    await expect(pagination(page)).toContainText("3 dari 3");
    await cekKontrolHalaman(page);
  });

  test("memuat, mencoba ulang saat gagal, dan daftar kosong", async ({ page }) => {
    await ukur(page);
    let lanjut!: () => void;
    const tunggu = new Promise<void>((resolve) => { lanjut = resolve; });
    let jumlah = 0;
    await page.route("**/rpc/outlet_daftar_supplier", async (r) => {
      if (jumlah++ > 0) return r.fulfill({ json: [] });
      await tunggu;
      return r.fulfill({ status: 403, json: { code: "42501", message: "AKSES_DITOLAK" } });
    });
    await page.goto(outlet);
    try {
      await expect(tabel(page)).toHaveAttribute("aria-busy", "true");
      await expect(tombol(page, "Buat supplier")).toBeDisabled();
    } finally {
      lanjut();
    }
    await expect(tombol(page, "Coba lagi")).toBeVisible();
    await tombol(page, "Coba lagi").click();
    await expect(page.getByText("Belum ada supplier")).toBeVisible();
    await expect(pagination(page)).toHaveCount(0);
  });
});

async function bukaAksi(p: Page, nama: string, aksi: "Lihat" | "Ubah" | "Hapus") {
  const baris = row(p, nama);
  await expect(baris).toBeVisible();
  const menu = baris.getByRole("button", { name: "Aksi " + nama, exact: true });
  if (await menu.count()) {
    await menu.click();
    await p.getByRole("menuitem", { name: aksi, exact: true }).click();
  } else {
    await baris.getByRole("button", { name: aksi + " " + nama, exact: true }).click();
  }
}

test("Purchasing dan CK memakai ID yang sama, Manager mendapat rujukan Draf", async ({ browser, viewport }) => {
  const nama = "[C#1] Supplier uji " + kode();
  const akun = await sesiUji("qa-p176a-p-" + kode(), "purchasing", true);
  const api = aksesProduksi(akun.access_token);
  const purchasing = await browser.newContext({ storageState: storageUji(akun), viewport });
  const manager = await browser.newContext({ storageState: await storagePeran("manager"), viewport });
  try {
    const p = await purchasing.newPage();
    await ukur(p);
    await p.goto(outlet);
    await expect(row(p, "Central Kitchen")).toContainText("Aktif");
    await bukaAksi(p, "Central Kitchen", "Lihat");
    await expect(p.getByRole("heading", { level: 1, name: "Supplier" })).toBeVisible();
    await expect(tombol(p, "Ubah")).toHaveCount(0);
    await expect(tombol(p, "Hapus")).toHaveCount(0);
    await p.getByRole("link", { name: "Kembali ke Supplier" }).click();
    await tombol(p, "Buat supplier").click();
    await expect(tombol(p, "Tambah metode")).toBeEnabled();
    await buktiDuaTema(p, "form");
    await tombol(p, "Simpan").click();
    await expect(p.getByRole("alert").filter({ hasText: "Nama supplier wajib diisi" })).toBeVisible();
    await p.getByLabel("Nama supplier", { exact: true }).fill(nama);
    await p.getByLabel("Telepon", { exact: true }).fill("Uji");
    await p.getByText("2 hari", { exact: true }).click();
    await tombol(p, "Tambah metode").click();
    await p.getByRole("combobox", { name: "Metode bayar" }).click();
    await p.getByRole("option", { name: "Tunai", exact: true }).click();
    await tombol(p, "Terapkan").click();
    await tombol(p, "Simpan").click();
    await expect(p.getByText("Supplier tersimpan.")).toHaveCount(1);
    const [s] = await (await api.permintaan("ck_supplier?select=id,nama&nama=eq." + encodeURIComponent(nama))).json();
    expect(s.id).toMatch(/^[0-9a-f-]{36}$/);
    await p.goto(ck);
    await p.getByRole("searchbox", { name: "Cari", exact: true }).fill(nama);
    await expect(row(p, nama)).toContainText("2 hari");
    await expect(row(p, nama)).toContainText("Terisi");
    await row(p, nama).getByRole("button", { name: "Ubah " + nama, exact: true }).click();
    await p.getByLabel("Kota *", { exact: true }).fill("Cimahi");
    await tombol(p, "Simpan").click();
    await expect(p.getByText("Supplier tersimpan.")).toHaveCount(1);
    await p.goto(outlet);
    await p.getByRole("searchbox", { name: "Cari supplier" }).fill(nama);
    await expect(row(p, nama)).toContainText("Cimahi");
    await expect(row(p, nama).getByRole("button", { name: /Hapus/ })).toHaveCount(0);
    await bukaAksi(p, nama, "Ubah");
    await p.getByLabel("Kota *", { exact: true }).fill("Bandung");
    await tombol(p, "Batal").click();
    await expect(p.getByRole("alertdialog")).toContainText("Buang perubahan?");
    await tombol(p, "Buang").click();
    await expect(p.getByText("Cimahi", { exact: true })).toBeVisible();

    const po = await api.rpc<{ nomor: string }>("ck_simpan_po", {
      supplier_id: s.id, tanggal: hariProduksi, draf: true, baris: [],
    });
    const m = await manager.newPage();
    await ukur(m);
    await m.goto(outlet);
    await m.getByRole("searchbox", { name: "Cari supplier" }).fill(nama);
    await bukaAksi(m, nama, "Hapus");
    const dialog = m.getByRole("alertdialog");
    await expect(dialog).toContainText("Hapus supplier?");
    await tombol(m, "Ya, hapus").click();
    await expect(dialog).toContainText("PO Draf " + po.nomor);
    await expect(dialog.getByRole("link", { name: "Buka PO" })).toHaveAttribute("href", /^\/central-kitchen\//);
    await expect(tombol(m, "Ya, hapus")).toHaveCount(0);
    await buktiDuaTema(m, "hapus-ditolak");
  } finally {
    await purchasing.close();
    await manager.close();
  }
});

test("Finance hanya melihat detail umum dan Inventory hanya punya jalur CK", async ({ browser, viewport }) => {
  const owner = await sesiUji("qa-p176a-o-" + kode(), "owner", true);
  const api = aksesProduksi(owner.access_token);
  const nama = "[C#1] Supplier untuk Finance " + kode();
  const id = await api.rpc<string>("ck_simpan_supplier", { nama, telepon: "Uji", metode_bayar: [{ jenis: "tunai" }] });
  const finance = await browser.newContext({ storageState: await storagePeran("finance"), viewport });
  const inventory = await browser.newContext({ storageState: await storagePeran("inventory"), viewport });
  try {
    const p = await finance.newPage();
    await ukur(p);
    let bocor = 0;
    p.on("request", (r) => { if (r.url().includes("rincian_metode_supplier")) bocor++; });
    await p.goto(outlet);
    await p.getByRole("searchbox", { name: "Cari supplier" }).fill(nama);
    await expect(row(p, nama)).toContainText("Terisi");
    await expect(tombol(p, "Buat supplier")).toHaveCount(0);
    await bukaAksi(p, nama, "Lihat");
    await expect(p.getByText("Terisi", { exact: true })).toBeVisible();
    await expect(p.getByRole("heading", { name: "Metode pembayaran supplier" })).toHaveCount(0);
    await expect(tombol(p, "Ubah")).toHaveCount(0);
    await expect(tombol(p, "Hapus")).toHaveCount(0);
    expect(bocor).toBe(0);
    await buktiDuaTema(p, "detail-finance");

    const i = await inventory.newPage();
    await i.goto(outlet);
    await expect(i.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
    await i.goto(ck);
    await i.getByRole("searchbox", { name: "Cari", exact: true }).fill(nama);
    await expect(row(i, nama)).toBeVisible();
  } finally {
    await finance.close();
    await inventory.close();
    await api.permintaan("rpc/ck_hapus_supplier", { id });
  }
});

test("akun baru tidak melihat data detail akun sebelumnya saat sesi berganti", async ({ browser, viewport }) => {
  const context = await browser.newContext({ storageState: await storagePeran("owner"), viewport });
  try {
    const page = await context.newPage();
    const [supplier] = pemasok;
    let diganti = false;
    let lanjut!: () => void;
    const tunggu = new Promise<void>((resolve) => { lanjut = resolve; });
    await page.route("**/rpc/outlet_daftar_supplier", async (r) => {
      if (!diganti) return r.fulfill({ json: [sistem, supplier] });
      await tunggu;
      return r.fulfill({ json: [sistem] });
    });
    await page.route("**/rpc/outlet_rincian_metode_supplier", (r) => r.fulfill({
      json: { revisi: 1, metode: [{ jenis: "tunai" }], riwayat: [] },
    }));
    await page.goto(outlet);
    await bukaAksi(page, supplier.nama, "Lihat");
    await expect(page.getByRole("heading", { name: "Metode pembayaran supplier" })).toBeVisible();

    const finance = await storagePeran("finance");
    diganti = true;
    try {
      await page.evaluate(({ name, value }) => {
        localStorage.setItem(name, value);
        const kanal = new BroadcastChannel(name);
        kanal.postMessage({ event: "SIGNED_IN", session: JSON.parse(value) });
        kanal.close();
      }, finance.origins[0].localStorage[0]);
      await expect(page.getByRole("heading", { name: "Metode pembayaran supplier" })).toHaveCount(0);
      await expect(page.getByText(supplier.nama, { exact: true })).toHaveCount(0);
      await expect(tabel(page)).toHaveAttribute("aria-busy", "true");
    } finally {
      lanjut();
    }
    await expect(row(page, "Central Kitchen")).toBeVisible();
    await expect(tombol(page, "Buat supplier")).toHaveCount(0);
  } finally {
    await context.close();
  }
});
