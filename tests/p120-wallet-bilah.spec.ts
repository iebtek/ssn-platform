import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const pilihan = { id: "p120-kategori", nama: "Kategori uji", kategori_nama: "Kategori uji" };
const supplier = (i: number) => "Pemasok uji " + String(i).padStart(3, "0");
const akun = (i: number) => "Akun uji " + String(i).padStart(2, "0");
const simpanWallet = "**/rpc/hrd_m2_wallet_simpan";
const simpanKategori = "**/rpc/fin_simpan_kategori_wallet";

async function fixture(page: Page) {
  const tersimpan: unknown[] = [];
  const rekam = (pola: string) => page.route(pola, (r) => {
    tersimpan.push(r.request().postDataJSON().data);
    return r.fulfill({ status: 204 });
  });
  await Promise.all([
    rekam(simpanWallet),
    rekam(simpanKategori),
    page.route("**/rpc/fin_pengaturan_wallet", (r) => r.fulfill({ json: {
      status: "tersambung", ada_token: true, terputus_pada: null,
      akun: Array.from({ length: 48 }, (_, i) => ({ id: "a" + i, nama: akun(i), diizinkan: false })),
    } })),
    page.route("**/rpc/fin_ringkasan_wallet", (r) => r.fulfill({ json: { menunggu: 0 } })),
    page.route("**/rpc/hrd_m2_wallet_pengaturan", (r) => r.fulfill({ json:
      ["00", "01", "02", "03", "04", "05", "HO"].map((outlet) => ({ outlet, nama: "Outlet uji " + outlet, akun: null })),
    })),
    page.route("**/rpc/fin_kategori_wallet_pengaturan", (r) => r.fulfill({ json: {
      pilihan: [pilihan],
      supplier: Array.from({ length: 117 }, (_, i) => ({
        id: "s" + (i + 1), nama: supplier(i + 1), kategori_id: null, kategori_nama: "Kategori lama uji",
      })),
      transfer: ["gaji", "freelance", "seblak_berkah", "kompensasi"].map((jenis) => ({
        jenis, kategori_id: null, kategori_nama: "Kategori lama uji",
      })),
    } })),
  ]);
  return tersimpan;
}

function ukur(tombol: Locator) {
  return tombol.evaluate((el) => {
    const bilah = el.closest("[data-bilah-aksi]")!;
    const kartu = bilah.closest("[data-slot=card]")!;
    const kotak = el.getBoundingClientRect();
    const kotakBilah = bilah.getBoundingClientRect();
    const kotakKartu = kartu.getBoundingClientRect();
    const batas = { kiri: 0, atas: 0, kanan: document.documentElement.clientWidth, bawah: window.innerHeight };
    const wadah = [];
    for (let induk = el.parentElement; induk; induk = induk.parentElement) {
      const gaya = getComputedStyle(induk);
      const x = /^(auto|scroll|hidden|clip|overlay)$/.test(gaya.overflowX);
      const y = /^(auto|scroll|hidden|clip|overlay)$/.test(gaya.overflowY);
      if (!x && !y) continue;
      const r = induk.getBoundingClientRect();
      const kiri = r.left + induk.clientLeft;
      const atas = r.top + induk.clientTop;
      const kanan = kiri + induk.clientWidth;
      const bawah = atas + induk.clientHeight;
      wadah.push({ kiri, atas, kanan, bawah, gulir: induk.scrollTop,
        scrollHeight: induk.scrollHeight, clientHeight: induk.clientHeight });
    }
    const potong = Math.max(0, batas.kiri - kotak.left, kotak.right - batas.kanan, batas.atas - kotak.top, kotak.bottom - batas.bawah);
    const titik = { x: (kotak.left + kotak.right) / 2, y: (kotak.top + kotak.bottom) / 2 };
    const titikKlik = [
      [titik.x, titik.y], [kotak.left + 8, kotak.top + 8], [kotak.right - 8, kotak.top + 8],
      [kotak.left + 8, kotak.bottom - 8], [kotak.right - 8, kotak.bottom - 8],
    ].map(([x, y]) => el.contains(document.elementFromPoint(x, y)));
    const bisaDiklik = titikKlik.every(Boolean);
    const dokumen = document.scrollingElement;
    return { kotak: kotak.toJSON(), kotakBilah: kotakBilah.toJSON(), kotakKartu: kotakKartu.toJSON(), batas, wadah, potong, titik, bisaDiklik, posisi: getComputedStyle(bilah).position,
      dokumen: dokumen ? { gulir: dokumen.scrollTop, scrollHeight: dokumen.scrollHeight, clientHeight: dokumen.clientHeight } : null,
      jarakKartu: kartu.getBoundingClientRect().bottom - bilah.getBoundingClientRect().bottom };
  });
}

async function ukurDanGulir(page: Page, info: TestInfo, tahap: string) {
  const tombol = page.locator("[data-bilah-aksi]:visible").getByRole("button", { name: "Simpan", exact: true });
  await expect(tombol).toHaveCount(1);
  const ambil = async (saat: string) => {
    const hasil = await ukur(tombol);
    await info.attach(tahap + "-" + saat, { body: JSON.stringify(hasil, null, 2), contentType: "application/json" });
    if (process.env.P120_BILAH_GAMBAR && info.project.name.startsWith("chromium")) {
      await mkdir("docs/modul/finance/qa-screenshot/p120", { recursive: true });
      for (const gelap of [false, true]) {
        await page.locator("html").evaluate((el, nilai) => el.classList.toggle("dark", nilai), gelap);
        await page.screenshot({
          path: `docs/modul/finance/qa-screenshot/p120/bilah-${tahap}-${saat}-${page.viewportSize()!.width}-${gelap ? "gelap" : "terang"}.png`,
          animations: "disabled",
        });
      }
      await page.locator("html").evaluate((el) => el.classList.remove("dark"));
    }
    expect(hasil.posisi).toBe("fixed");
    expect(hasil.kotak.bottom).toBeLessThanOrEqual(hasil.batas.bawah);
    expect(hasil.kotak.bottom).toBeGreaterThan(hasil.batas.bawah - 120);
    expect(hasil.potong).toBeLessThanOrEqual(0.5);
    expect(Math.abs(hasil.kotakBilah.left - hasil.kotakKartu.left)).toBeLessThanOrEqual(1);
    expect(Math.abs(hasil.kotakBilah.right - hasil.kotakKartu.right)).toBeLessThanOrEqual(1);
    if (await tombol.isEnabled()) expect(hasil.bisaDiklik).toBe(true);
    return hasil;
  };
  const awal = await ambil("awal");
  const wadahDapatDigulir = awal.wadah.some((w) =>
    w.scrollHeight > w.clientHeight + 1 && w.gulir < w.scrollHeight - w.clientHeight - 1);
  const dokumenDapatDigulir = !!awal.dokumen &&
    awal.dokumen.scrollHeight > awal.dokumen.clientHeight + 1 &&
    awal.dokumen.gulir < awal.dokumen.scrollHeight - awal.dokumen.clientHeight - 1;
  if (wadahDapatDigulir || dokumenDapatDigulir) {
    await tombol.evaluate((el) => {
      const kartu = el.closest("[data-slot=card]")!;
      for (let wadah = kartu.parentElement; wadah; wadah = wadah.parentElement) {
        if (/^(auto|scroll)$/.test(getComputedStyle(wadah).overflowY) && wadah.scrollHeight > wadah.clientHeight) {
          wadah.scrollTo({ top: wadah.scrollHeight, behavior: "instant" });
        }
      }
      const dokumen = document.scrollingElement;
      if (dokumen && dokumen.scrollHeight > dokumen.clientHeight) {
        dokumen.scrollTo({ top: dokumen.scrollHeight, behavior: "instant" });
      }
    });
  }
  const akhir = await ambil("setelah-gulir");
  let benarBerubah = false;
  if (wadahDapatDigulir || dokumenDapatDigulir) {
    const wadahBerubah = akhir.wadah.some((w, i) => w.gulir > (awal.wadah[i]?.gulir ?? 0));
    const dokumenBerubah = !!awal.dokumen && !!akhir.dokumen && akhir.dokumen.gulir > awal.dokumen.gulir;
    benarBerubah = wadahBerubah || dokumenBerubah;
    expect(benarBerubah).toBe(true);
  }
  return { tombol, awal, akhir, benarBerubah, ambil };
}

async function ciutkanSidebar(page: Page) {
  const sidebar = page.locator("[data-sidebar=sidebar]");
  const pembungkus = sidebar.locator("..");
  let lebarAwal = 0;
  await expect.poll(async () => {
    lebarAwal = (await pembungkus.boundingBox())?.width ?? 0;
    return lebarAwal;
  }).toBeGreaterThan(0);
  if (lebarAwal > 100)
    await page.locator("header").getByRole("button", { name: "Buka atau tutup menu" }).click();
  await expect.poll(async () => (await pembungkus.boundingBox())?.width ?? Infinity).toBeLessThanOrEqual(100);
}

async function assertDiAtasBilah(page: Page, ...sasaran: Locator[]) {
  const bilah = await page.locator("[data-bilah-aksi]:visible").boundingBox();
  expect(bilah).not.toBeNull();
  for (const sasaranSatu of sasaran) {
    const kotak = await sasaranSatu.boundingBox();
    expect(kotak).not.toBeNull();
    expect(kotak!.y + kotak!.height).toBeLessThanOrEqual(bilah!.y + 1);
  }
}

async function klikSimpan(page: Page, info: TestInfo, tahap: string, tersimpan: unknown[], jumlah: number) {
  const tombol = page.locator("[data-bilah-aksi]:visible").getByRole("button", { name: "Simpan", exact: true });
  await expect(tombol).toBeEnabled();
  const { akhir, ambil } = await ukurDanGulir(page, info, tahap);
  await page.mouse.click(akhir.titik.x, akhir.titik.y);
  await expect.poll(() => tersimpan.length).toBe(jumlah);
  await expect(page.getByText("Pengaturan Wallet tersimpan.", { exact: true })).toBeVisible();
  await expect(tombol).toBeDisabled();
  await ambil("sesudah-klik");
  await ukurDanGulir(page, info, tahap + "-sesudah-klik");
}

async function aturViewport(page: Page, tinggiLaptop = 720, tinggiHP = 800) {
  const width = page.viewportSize()!.width;
  const tinggiScreenshot = process.env.P120_BILAH_GAMBAR && (width === 360 ? 800 : 720);
  await page.setViewportSize({ width, height: tinggiScreenshot || (width === 360 ? tinggiHP : tinggiLaptop) });
}

async function gulirKeAtas(tombol: Locator) {
  await tombol.evaluate((el) => {
    for (let wadah = el.parentElement; wadah; wadah = wadah.parentElement) {
      if (/^(auto|scroll)$/.test(getComputedStyle(wadah).overflowY)) wadah.scrollTop = 0;
    }
  });
}

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });

test("subtab Akun langsung memilih Supplier dan seragam di HP", async ({ page }) => {
  await fixture(page);
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/head-office/pengaturan-wallet/");
    await tab(page, "Akun").click();
    const supplier = tab(page, "Pembayaran Supplier");
    const karyawan = tab(page, "Pembayaran Karyawan");
    const daftarTab = page.getByRole("tablist", { name: "Jenis akun pembayaran" });
    await expect(supplier).toHaveAttribute("aria-selected", "true");
    const [kotakDaftar, kotakSupplier, kotakKaryawan] = await Promise.all([
      daftarTab.boundingBox(), supplier.boundingBox(), karyawan.boundingBox(),
    ]);
    expect(kotakDaftar).not.toBeNull();
    expect(kotakSupplier).not.toBeNull();
    expect(kotakKaryawan).not.toBeNull();
    expect(Math.abs(kotakSupplier!.width - kotakKaryawan!.width)).toBeLessThanOrEqual(1);
    const lebarAcuan = ({ 320: 123, 360: 143, 390: 158 } as Record<number, number>)[width];
    expect(Math.abs(kotakSupplier!.width - lebarAcuan)).toBeLessThanOrEqual(1);
    expect(kotakSupplier!.x).toBeGreaterThanOrEqual(kotakDaftar!.x - 1);
    expect(kotakKaryawan!.x + kotakKaryawan!.width).toBeLessThanOrEqual(kotakDaftar!.x + kotakDaftar!.width + 1);
    expect(kotakSupplier!.height).toBe(50);
    expect(kotakKaryawan!.height).toBe(50);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(supplier).toHaveCSS("font-size", "14px");
    const bilah = page.locator("[data-bilah-aksi]:visible").getByRole("button", { name: "Simpan", exact: true });
    const ukuranBilah = await ukur(bilah);
    expect(Math.abs(ukuranBilah.kotakBilah.left - ukuranBilah.kotakKartu.left)).toBeLessThanOrEqual(1);
    expect(Math.abs(ukuranBilah.kotakBilah.right - ukuranBilah.kotakKartu.right)).toBeLessThanOrEqual(1);
    await supplier.focus();
    await page.keyboard.press("ArrowRight");
    await expect(karyawan).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("ArrowLeft");
    await expect(supplier).toHaveAttribute("aria-selected", "true");
    await karyawan.click();
    await tab(page, "Sambungan").click();
    await tab(page, "Akun").click();
    await expect(karyawan).toHaveAttribute("aria-selected", "true");
  }
});

test("Sambungan mengukur Simpan sebelum gulir lalu menyimpan dari dasar kartu", async ({ page }, info) => {
  await aturViewport(page, 400, 520);
  const tersimpan = await fixture(page);
  await page.goto("/head-office/pengaturan-wallet/");
  await expect(tab(page, "Sambungan")).toHaveAttribute("aria-selected", "true");
  const token = page.getByLabel("Token Wallet", { exact: true });
  await expect(token).toHaveValue("");
  await token.evaluate((el: HTMLInputElement) => { el.value = "nilai-uji-sintetis"; });
  await expect(page.locator("[data-bilah-aksi]:visible").getByRole("button", { name: "Simpan", exact: true })).toBeEnabled();
  const { akhir, ambil } = await ukurDanGulir(page, info, "sambungan");
  const sebelum = await ambil("sebelum-klik");
  expect(sebelum.potong).toBeLessThanOrEqual(0.5);
  expect(sebelum.bisaDiklik).toBe(true);
  expect(sebelum.titik).toEqual(akhir.titik);
  await page.mouse.click(sebelum.titik.x, sebelum.titik.y);
  await expect.poll(() => tersimpan.length).toBe(1);
  await expect(page.getByText("Token Wallet tersimpan.", { exact: true })).toBeVisible();
  await ukurDanGulir(page, info, "sambungan-sesudah-klik");
});

test("Akun Supplier dan Karyawan menyimpan dari bilah dasar kartu", async ({ page }, info) => {
  await aturViewport(page, 480, 600);
  const tersimpan = await fixture(page);
  await page.goto("/head-office/pengaturan-wallet/");
  await tab(page, "Akun").click();
  await tab(page, "Pembayaran Supplier").click();
  await page.getByRole("switch", { name: akun(0), exact: true }).click();
  await klikSimpan(page, info, "akun-supplier", tersimpan, 1);
  expect(tersimpan[0]).toEqual({ aksi: "simpan", akun: ["a0"] });
  await tab(page, "Pembayaran Karyawan").click();
  await page.getByRole("button", { name: "Wallet outlet 00" }).click();
  await page.getByRole("option", { name: akun(1), exact: true }).click();
  await klikSimpan(page, info, "akun-karyawan", tersimpan, 2);
  expect(tersimpan[1]).toMatchObject({ aksi: "outlet", outlet: { "00": "a1" } });
});

test("Kategori menyimpan dari bilah setelah ganti ukuran dan dari halaman Supplier terakhir", async ({ page }, info) => {
  await aturViewport(page);
  const tersimpan = await fixture(page);
  await page.goto("/head-office/pengaturan-wallet/");
  if (page.viewportSize()!.width !== 360) await ciutkanSidebar(page);
  await tab(page, "Kategori").click();
  const tabel = page.getByRole("table", { name: "Kategori Wallet" });
  const nav = page.getByRole("navigation", { name: "Pagination tabel" });
  const ukuran = nav.getByRole("combobox", { name: "Baris per halaman" });
  await expect(nav.getByText("1 dari 5", { exact: true })).toBeVisible();
  const kategori25 = await ukurDanGulir(page, info, "kategori-25");
  expect(kategori25.benarBerubah).toBe(true);
  await assertDiAtasBilah(page, nav);
  await ukuran.click();
  await page.getByRole("option", { name: "50", exact: true }).click();
  await expect(nav.getByText("1 dari 3", { exact: true })).toBeVisible();
  await gulirKeAtas(page.locator("[data-bilah-aksi]:visible"));
  const kategori50 = await ukurDanGulir(page, info, "kategori-50");
  expect(kategori50.benarBerubah).toBe(true);
  await assertDiAtasBilah(page, nav);
  await nav.getByRole("button", { name: "Halaman terakhir" }).click();
  await expect(nav.getByText("3 dari 3", { exact: true })).toBeVisible();
  await expect(tabel.getByRole("cell", { name: supplier(117), exact: true })).toBeVisible();
  const baris = tabel.getByRole("row", { name: new RegExp(supplier(101)) });
  await expect(baris.getByText("Tidak ada di Wallet", { exact: true })).toBeVisible();
  await tabel.getByRole("row").last().scrollIntoViewIfNeeded();
  await assertDiAtasBilah(page, nav, tabel.getByRole("row").last());
  await baris.getByRole("button", { name: "Kategori Wallet " + supplier(101) }).click();
  await page.getByRole("option", { name: pilihan.nama, exact: true }).click();
  await gulirKeAtas(page.locator("[data-bilah-aksi]:visible"));
  await klikSimpan(page, info, "kategori-supplier-halaman-terakhir", tersimpan, 1);
  expect(tersimpan[0]).toEqual({ tab: "supplier", perubahan: { s101: pilihan.id } });
  await aturViewport(page, 420, 520);
  await tab(page, "Karyawan").click();
  const kompensasi = tabel.getByRole("row", { name: /Kompensasi/ });
  await expect(kompensasi.getByText("Tidak ada di Wallet", { exact: true })).toBeVisible();
  const pemilihKategori = kompensasi.getByRole("button", { name: /^Kategori Kompensasi(?::|$)/ });
  await pemilihKategori.click();
  await page.getByRole("option", { name: pilihan.nama, exact: true }).click();
  await expect(pemilihKategori).toContainText(pilihan.nama);
  await gulirKeAtas(page.locator("[data-bilah-aksi]:visible"));
  await klikSimpan(page, info, "kategori-karyawan", tersimpan, 2);
  expect(tersimpan[1]).toEqual({ tab: "transfer", perubahan: { kompensasi: pilihan.id } });
});
