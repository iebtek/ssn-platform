import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";
import { contohPagination } from "./p21f-fixture-pagination";

const bulan = "2026-11-01";
const id = "P58-UJI";
const komponen = {
  hadir: 8, jamReguler: 64, hariLembur: 1, menitLemburCK: 30, gajiBruto: 256000, kejadianTelat: 1,
  dendaTelat: 5000, kejadianAtribut: 0, dendaAtribut: 0, gajiPokokBersih: 251000,
  tf1: 251000, transport: 32000, makan: 80000, tunjanganJabatan: 0, tunjanganLembur: 10000,
  setorTunai: 0, rewardCheckpoint: 0, loyalitas: 0, bonus: 0, sisaGajiPokok: 0,
  selisihStok: 0, potonganLain: 0, tf2: 122000, total: 373000,
};
const nominal = { tf1: 251000, tf2: 122000, total: 373000 };
const orang = { id, nama: "Crew Uji P58", outlet_id: "01", outlet: "Outlet Uji", jabatan: "Staff",
  hasil: { skema: "normal", komponen }, alasan: null, terlambat: [] as { tanggal: string; menit: number }[],
  nominal, nominalTercatat: nominal, bolehRinci: true };
const ck = { ...orang, outlet_id: "00", outlet: "Central Kitchen", mode: "CK",
  hasil: { skema: "normal", komponen: { ...komponen, makan: 0, dendaAtribut: 0 } } };
const slip = { bulan, versi: 2, terbit_pada: "2026-12-13T08:00:00Z", isi: { ...orang, tanggalTf2: "2026-12-13" } };
const resmi = { karyawan_id: id, tahap: 2, status: "dibayar", pada: "2026-12-13T08:00:00Z", nominal: 122000 };

const rpc = (page: Page, nama: string, json: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (r) => r.fulfill({ json }));

function rekap(page: Page, publikasi: boolean, modeCK = false, slipTerbit = slip) {
  return page.route("**/functions/v1/periode-gaji", (r) => r.fulfill({ json: {
    bulan, orang: [modeCK ? ck : orang], bayar: publikasi ? [resmi] : [],
    slip: publikasi ? { [id]: slipTerbit } : {}, tf1Beku: {}, seblak: null,
    temuan: { perluDicek: 0, fotoBelum: 0, absenKosong: 0, izinMenunggu: 0, bandingMenunggu: 0 },
  } }));
}

async function foto(page: Page, layar: string) {
  const folder = process.env.P58_GAMBAR;
  if (!folder || page.context().browser()?.browserType().name() !== "chromium") return;
  await page.screenshot({ path: folder + "/" + layar + "-" + page.viewportSize()?.width + ".png",
    animations: "disabled", fullPage: true });
}

test.beforeEach(async ({ page }) => { await page.emulateMedia({ colorScheme: "light" }); });

test.describe("P58 · Rincian gaji", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("TF 1 beku menampilkan nominal tersimpan tanpa rincian hitung ulang yang berbeda", async ({ page }) => {
    const hitung = { ...nominal, tf1: 221000, total: 343000 };
    const isi = { ...slip.isi, tf1Dibekukan: true, nominalTercatat: hitung };
    const slipBeku = { ...slip, isi };
    await rekap(page, true, false, slipBeku);
    await rpc(page, "hrd_p58_riwayat", [slipBeku]);
    await page.goto("/head-office/periode-gaji/?bulan=2026-11&karyawan=" + id);
    const format = page.getByRole("region", { name: "Format gaji" });
    const tf1 = format.locator("section").filter({ has: page.getByRole("heading", { name: "Transfer 1", exact: true }) });
    await expect(tf1).toContainText("Nominal transfer sudah dibekukan.");
    await expect(tf1).toContainText("Rp221.000");
    await expect(tf1).not.toContainText("Rp251.000");
    await expect(format).toContainText("Rp122.000");
    await expect(format).toContainText("Rp343.000");
  });

  test("tampilan dan PDF revisi membawa rincian TF 1 beku dan bagian denda lama di TF 2", async ({ page }) => {
    const rincianTf1Beku = { gajiBruto: 300001, dendaTelat: 5000, dendaAtribut: 10000, gajiPokokBersih: 285001, tf1: 199501 };
    const isi = { ...slip.isi, rincianTf1Beku, tf1Dibekukan: true,
      nominalTercatat: { tf1: 199501, tf2: 149500, total: 349001 },
      hasil: { skema: "probation", komponen: { ...komponen, gajiBruto: 305001,
        dendaAtribut: 10000, gajiPokokBersih: 290001, tf1: 203001,
        sisaGajiPokok: 87000, transport: 61000, makan: 0, tunjanganLembur: 0, bonus: 1500, tf2: 149500 } } };
    const revisi = { ...slip, isi };
    await page.addInitScript(() => {
      const catat = window as typeof window & { teksPdf: Set<string> };
      catat.teksPdf = new Set();
      const gambar = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (teks, x, y, lebar) {
        const m = this.getTransform();
        const kiri = m.a * x + m.c * y + m.e;
        const atas = m.b * x + m.d * y + m.f;
        if (kiri >= 0 && kiri < this.canvas.width && atas >= 0 && atas < this.canvas.height) catat.teksPdf.add(teks);
        return gambar.call(this, teks, x, y, lebar);
      };
    });
    await rekap(page, true, false, revisi);
    await rpc(page, "hrd_p58_riwayat", [revisi]);
    await page.goto("/head-office/periode-gaji/?bulan=2026-11&karyawan=" + id);
    const format = page.getByRole("region", { name: "Format gaji" });
    const tf1 = format.locator("section").filter({ has: page.getByRole("heading", { name: "Transfer 1", exact: true }) });
    const tf2 = format.locator("section").filter({ has: page.getByRole("heading", { name: "Transfer 2", exact: true }) });
    await expect(tf1).toContainText("Rp300.001");
    await expect(tf1).toContainText("Rp285.001");
    await expect(tf1).toContainText("Rp199.501");
    await expect(tf1).not.toContainText("Rp305.001");
    await expect(format.getByText("Potongan denda atribut")).toHaveCount(1);
    await expect(tf2).toContainText("Rp87.000");
    await expect(tf2).toContainText("Rp1.500");
    await expect(tf2).toContainText("Rp149.500");
    await expect(format).toContainText("Rp349.001");

    const unduh = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh PDF" }).click();
    const berkas = await unduh;
    expect((await readFile((await berkas.path())!)).subarray(0, 5).toString()).toBe("%PDF-");
    expect(await page.evaluate(() => [...(window as typeof window & { teksPdf: Set<string> }).teksPdf]))
      .toEqual(expect.arrayContaining(["Potongan denda atribut", "−Rp10.000", "Rp199.501", "+Rp87.000", "+Rp1.500", "Rp149.500", "Rp349.001"]));
  });

  test("PDF dari tema gelap memakai warna periode dan total versi terang", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("ssn-theme", "dark");
      const buatGambar = HTMLCanvasElement.prototype.toDataURL;
      HTMLCanvasElement.prototype.toDataURL = function (this: HTMLCanvasElement, ...args: Parameters<typeof buatGambar>) {
        const lembar = document.querySelector("[data-ekspor-pdf]");
        const periode = lembar?.querySelector("[data-periode]");
        const total = [...(lembar?.querySelectorAll("dl") ?? [])]
          .find((el) => el.querySelector("dt")?.textContent === "TOTAL GAJI DITERIMA");
        if (periode && total) {
          document.documentElement.dataset.warnaPdf = JSON.stringify({
            periode: getComputedStyle(periode).color,
            teksTotal: getComputedStyle(total).color,
            latarTotal: getComputedStyle(total).backgroundColor,
          });
        }
        return buatGambar.apply(this, args);
      };
    });
    await rekap(page, true);
    await rpc(page, "hrd_p58_riwayat", [slip]);
    await page.goto("/head-office/periode-gaji/?bulan=2026-11&karyawan=" + id);
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.getByRole("region", { name: "Format gaji" }).getByText("Total gaji diterima"))
      .toHaveCSS("color", "rgb(255, 255, 255)");
    const unduh = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh PDF" }).click();
    const berkas = await unduh;
    expect((await readFile((await berkas.path())!)).subarray(0, 5).toString()).toBe("%PDF-");
    expect(JSON.parse((await page.locator("html").getAttribute("data-warna-pdf"))!)).toEqual({
      periode: "rgb(255, 255, 255)", teksTotal: "rgb(255, 255, 255)", latarTotal: "rgb(200, 16, 46)",
    });
  });

  test("PDF yang diunduh memuat semua 10 baris keterlambatan", async ({ page }) => {
    const terlambat = Array.from({ length: 10 }, (_, i) => ({
      tanggal: "2026-11-" + String(i + 1).padStart(2, "0"), menit: 71 + i,
    }));
    const slipTerlambat = { ...slip, isi: { ...slip.isi, terlambat } };
    await page.addInitScript(() => {
      const catat = window as typeof window & { menitTercetak: Set<string> };
      catat.menitTercetak = new Set();
      const gambar = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (teks, x, y, lebar) {
        if (/^(7[1-9]|80) mnt$/.test(teks) && document.querySelector("[data-ekspor-pdf] [data-payslip-keterlambatan]")) {
          const m = this.getTransform();
          const kiri = m.a * x + m.c * y + m.e;
          const atas = m.b * x + m.d * y + m.f;
          if (kiri >= 0 && kiri < this.canvas.width && atas >= 0 && atas < this.canvas.height) {
            catat.menitTercetak.add(teks);
          }
        }
        return gambar.call(this, teks, x, y, lebar);
      };
    });
    await rekap(page, true, false, slipTerlambat);
    await rpc(page, "hrd_p58_riwayat", [slipTerlambat]);
    await page.goto("/head-office/periode-gaji/?bulan=2026-11&karyawan=" + id);
    await expect(page.getByRole("region", { name: "Rincian keterlambatan", exact: true }))
      .toHaveCSS("max-height", "238px");
    const tombol = page.getByRole("button", { name: "Unduh PDF" });
    const unduh = page.waitForEvent("download", { timeout: 12_000 });
    void unduh.catch(() => undefined);
    await tombol.click();
    await expect(tombol).toBeEnabled();
    await expect(page.getByText("PDF belum bisa dibuat. Coba lagi.")).toHaveCount(0);
    const berkas = await unduh;
    expect((await readFile((await berkas.path())!)).subarray(0, 5).toString()).toBe("%PDF-");
    const tercetak = await page.evaluate(() => [...(window as typeof window & { menitTercetak: Set<string> }).menitTercetak].sort());
    expect(tercetak, "Nilai keterlambatan di dalam halaman PDF").toEqual(terlambat.map(({ menit }) => menit + " mnt"));
  });

  test("format resmi dan PDF memuat angka versi yang dipilih, CK draf belum dapat diunduh", async ({ page }) => {
    await page.addInitScript(() => {
      const catat = window as typeof window & { teksPdf: string[] };
      catat.teksPdf = [];
      const gambar = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (teks, x, y, lebar) {
        catat.teksPdf.push(teks);
        return gambar.call(this, teks, x, y, lebar);
      };
    });
    await rekap(page, true);
    await rpc(page, "hrd_p58_riwayat", [slip, { ...slip, versi: 1, isi: { ...slip.isi, nama: "Crew Uji Versi Awal" } }]);
    const alamat = "/head-office/periode-gaji/?bulan=2026-11&karyawan=" + id;
    await page.goto(alamat);
    const format = page.getByRole("region", { name: "Format gaji" });
    await expect(format).toContainText("SLIP GAJI KARYAWAN");
    await expect(format).toContainText("Revisi 1");
    await expect(format.getByText("dibayar Min, 13 Des 2026", { exact: true })).toHaveCount(1);
    await expect(format.getByText("Rp122.000", { exact: true })).toBeVisible();
    await foto(page, "payslip");
    const unduh = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh PDF" }).click();
    const berkas = await unduh;
    expect(berkas.suggestedFilename()).toBe("payslip-2026-11-revisi-1.pdf");
    expect((await readFile((await berkas.path())!)).subarray(0, 5).toString()).toBe("%PDF-");
    expect(await page.evaluate(() => (window as typeof window & { teksPdf: string[] }).teksPdf))
      .toEqual(expect.arrayContaining(["SLIP GAJI KARYAWAN", "Crew Uji P58", "Rp122.000"]));
    await page.getByRole("combobox", { name: "Versi payslip" }).click();
    await page.getByRole("option", { name: "Terbit pertama" }).click();
    await expect(format).toContainText("Crew Uji Versi Awal");

    await page.unroute("**/functions/v1/periode-gaji");
    await rekap(page, false, true);
    await page.goto(alamat);
    await expect(format).toContainText("Draf perhitungan");
    await expect(format).toContainText("0 j 30 m");
    await expect(format.getByText("Uang makan", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Unduh PDF" })).toBeDisabled();
    await foto(page, "payslip-ck");
  });
});

test("P58 · Payslip saya memuat mode CK dan keadaan kosong", async ({ browser }, info) => {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api) {
    throw new Error("Fixture P58 hanya untuk Supabase lokal.");
  }
  const kode = randomUUID();
  const sesi = await sesiUji("qa-p58-" + kode, "inventory", true);
  const akun = String(sesi.user.id);
  if (!/^[a-f\d-]{36}$/.test(akun)) throw new Error("Akun uji P58 tidak valid.");
  const sql = "update public.undangan u set peran='crew' from public.profil p where p.id='" + akun + "' and p.undangan_id=u.id;"
    + " insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,akun_id) values ('P58-" + kode
    + "','00','Crew Contoh P58','Staff',true,'" + akun + "');";
  execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-Xq", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: sql, stdio: ["pipe", "pipe", "pipe"],
  });
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(sesi), colorScheme: "light" });
  try {
    const page = await context.newPage();
    await rpc(page, "hrd_p58_slip_saya", [{ ...slip, isi: ck }]);
    await page.goto("/outlet/payslip-saya/");
    const tabel = page.getByRole("table", { name: "Payslip saya" });
    await expect(tabel.getByRole("columnheader")).toHaveText(["Periode", "Status", "Aksi"]);
    await expect(tabel.getByText("Revisi 1", { exact: true })).toBeVisible();
    await expect(tabel.getByRole("button", { name: "Unduh PDF November 2026" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Format gaji" })).toContainText("0 j 30 m");
    await expect(page.getByRole("main").evaluate((el) => el.scrollWidth <= el.clientWidth)).resolves.toBe(true);
    await foto(page, "payslip-saya");
    await page.unroute("**/rest/v1/rpc/hrd_p58_slip_saya");
    await rpc(page, "hrd_p58_slip_saya", []);
    await page.reload();
    await expect(tabel.getByText("Belum ada payslip")).toBeVisible();
    await expect(tabel.getByText("Payslip muncul setelah TF 2 gajimu dibayar.")).toBeVisible();
    await expect(page.getByRole("region", { name: "Format gaji" })).toHaveCount(0);
    await foto(page, "payslip-saya-kosong");

    if (info.project.name.startsWith("chromium")) {
      await page.unroute("**/rest/v1/rpc/hrd_p58_slip_saya");
      await rpc(page, "hrd_p58_slip_saya", Array.from({ length: 26 }, (_, i) => ({
        ...slip, isi: ck, bulan: new Date(Date.UTC(2026, 10 - i, 1)).toISOString().slice(0, 10),
      })));
      await page.reload();
      const pembanding = await browser.newContext({ ...info.project.use, storageState: await storagePeran("owner") });
      try {
        const supplier = await pembanding.newPage();
        await contohPagination(supplier, "supplier");
        await supplier.goto("/central-kitchen/supplier/");
        for (const layar of [supplier, page]) await expect(layar.getByRole("navigation", { name: "Pagination tabel" })).toBeVisible();
        for (const nama of ["heading", "table"] as const) {
          const a = await page.getByRole("main").getByRole(nama).first().boundingBox();
          const b = await supplier.getByRole("main").getByRole(nama).first().boundingBox();
          expect(Math.abs(a!.x - b!.x)).toBeLessThanOrEqual(2);
        }
      } finally { await pembanding.close(); }
    }
  } finally { await context.close(); }
});

test.describe("P58 · WhatsApp", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("finance")) });

  test("pratinjau WA merapikan nama panggilan tanpa mengirim", async ({ page }) => {
    const templat = "Kak {nama}, pembayaran gaji {periode} sudah tercatat. {tautan}";
    await page.addInitScript(() => {
      window.open = () => {
        document.documentElement.dataset.waTerbuka = "ya";
        return null;
      };
    });
    await rekap(page, true);
    await rpc(page, "hrd_p57_baca", { rekening: [{ id, bank: "Bank Contoh", akhir: null, lengkap: true, akun: null }],
      voucher: [], transfer: [] });
    await rpc(page, "hrd_p57_kompensasi", []);
    await rpc(page, "hrd_p58_wa_tersedia", [id]);
    await rpc(page, "hrd_p58_wa", { nama: orang.nama, panggilan: "  m.   BUDI-UJI  ", telepon: "", templat });
    await page.goto("/head-office/transfer-karyawan/?bulan=2026-11&tab=tf2");
    await page.getByRole("button", { name: "Aksi " + orang.nama }).click();
    await page.getByRole("menuitem", { name: "Kirim ke WA" }).click();
    const dialog = page.getByRole("dialog", { name: "Kirim payslip ke WA" });
    await expect(dialog.getByRole("textbox", { name: "Pesan" })).toHaveValue(
      /^Kak M\. Budi-Uji, pembayaran gaji November 2026 sudah tercatat\. .*outlet\/payslip-saya\/\?bulan=2026-11$/,
    );
    await expect(page.locator("html")).not.toHaveAttribute("data-wa-terbuka");
  });

  test("menu TF 2 membuka WhatsApp dengan pesan suntingan dan tautan tanpa mengunduh PDF", async ({ page }) => {
    const telepon = "0" + "1".repeat(10);
    await page.addInitScript(() => {
      Object.defineProperty(window, "open", { value: (url: string) => {
        document.documentElement.dataset.ujiWa = url;
        return null;
      } });
    });
    await rekap(page, true);
    await rpc(page, "hrd_p57_baca", { rekening: [{ id, bank: "Bank Contoh", akhir: null, lengkap: true, akun: null }],
      voucher: [], transfer: [] });
    await rpc(page, "hrd_p57_kompensasi", []);
    await rpc(page, "hrd_p58_wa_tersedia", [id]);
    await rpc(page, "hrd_p58_wa", { nama: orang.nama, panggilan: "Crew Uji", telepon,
      templat: "Kak {nama}, pembayaran gaji {periode} sudah tercatat. {tautan}" });
    await page.goto("/head-office/transfer-karyawan/?bulan=2026-11&tab=tf2");
    const aksi = page.getByRole("button", { name: "Aksi " + orang.nama });
    await aksi.click();
    const kirim = page.getByRole("menuitem", { name: "Kirim ke WA" });
    await expect(kirim).toBeVisible();
    await foto(page, "transfer-menu");
    await kirim.click();
    const dialog = page.getByRole("dialog", { name: "Kirim payslip ke WA" });
    await expect(dialog.getByRole("textbox", { name: /Penerima/ })).toHaveValue(telepon);
    await expect(dialog.getByText("PDF", { exact: true })).toHaveCount(0);
    if (page.viewportSize()?.width === 360) {
      const kotak = (await dialog.boundingBox())!;
      expect(kotak.x).toBeLessThanOrEqual(1);
      expect(Math.abs(kotak.y + kotak.height - page.viewportSize()!.height)).toBeLessThanOrEqual(2);
    }
    const pesan = dialog.getByRole("textbox", { name: "Pesan" });
    await expect(pesan).toHaveValue(/pembayaran gaji November 2026 sudah tercatat.*outlet\/payslip-saya/);
    await foto(page, "transfer-wa");
    await pesan.fill("Pesan uji yang sudah disunting");
    await dialog.getByRole("button", { name: "Kirim ke WA" }).click();
    await expect(dialog).toHaveCount(0);
    const alamat = new URL((await page.locator("html").getAttribute("data-uji-wa"))!);
    expect(alamat.searchParams.get("text")).toBe("Pesan uji yang sudah disunting");
    expect(alamat.searchParams.get("phone") ?? alamat.pathname.slice(1)).toBe("62" + telepon.slice(1));
  });
});
