import { expect, test, type Page } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { storagePeran } from "./local-auth.mjs";

const bulan = "2026-11-01";
const id = "X-01";
const komponen = {
  hadir: 22, jamReguler: 258, hariLembur: 1, menitLemburCK: 0, gajiBruto: 1032000, kejadianTelat: 2,
  dendaTelat: 30000, kejadianAtribut: 1, dendaAtribut: 5000, gajiPokokBersih: 997000, fraksiTf1: 1,
  tf1: 997000, transport: 88000, makan: 220000, tunjanganJabatan: 300000, tunjanganLembur: 10000,
  setorTunai: 0, rewardCheckpoint: 25000, loyalitas: 50000, bonus: 100000, sisaGajiPokok: 0,
  selisihStok: 24000, potonganLain: 0, tf2: 769000, total: 1766000,
};
const nominal = { tf1: 997000, tf2: 769000, total: 1766000 };
const catatanBonus = "Juara kebersihan outlet";
const bagiTim = "dibagi tim outlet sesuai hari masuk";
const outlet = {
  id, nama: "Crew Contoh Outlet", outlet_id: "03", outlet: "03-Outlet Contoh", jabatan: "SPV", mode: "Outlet",
  hasil: { skema: "normal", komponen }, alasan: null, nominal, nominalTercatat: nominal, bolehRinci: true,
  terlambat: [{ tanggal: "2026-11-17", menit: 6 }, { tanggal: "2026-11-24", menit: 21 }],
  tanggalTf1: "2026-12-05", tanggalTf2: "2026-12-15",
  rincianSlip: { jamKerja: ["10.15–22.15"], catatan: catatanBonus, selisihDibagi: true,
    aturanTelat: { lebihDari: 5, pengali: 2 }, telat: [
    { tanggal: "2026-11-17", menit: 6, masuk: "10.21", denda: 5000, dibatalkan: false },
    { tanggal: "2026-11-24", menit: 21, masuk: "10.36", denda: 25000, dibatalkan: false },
    { tanggal: "2026-11-27", menit: 16, masuk: "10.31", denda: 0, dibatalkan: true },
  ] },
};
const nominalCK = { tf1: 960000, tf2: 262250, total: 1222250 };
const ck = {
  ...outlet, nama: "Crew Contoh Dapur", outlet_id: "00", outlet: "00-Central Kitchen", jabatan: "Staff", mode: "CK",
  terlambat: [], nominal: nominalCK, nominalTercatat: nominalCK, tanggalTf1: null, tanggalTf2: null,
  rincianSlip: { ...outlet.rincianSlip, jamKerja: ["07.00–15.00"], catatan: "koreksi TF 1 Oktober",
    selisihDibagi: false, telat: [] },
  hasil: { skema: "normal", komponen: { ...komponen, hadir: 24, jamReguler: 192, hariLembur: 0, menitLemburCK: 390,
    gajiBruto: 960000, kejadianTelat: 0, dendaTelat: 0, kejadianAtribut: 0, dendaAtribut: 0, gajiPokokBersih: 960000,
    tf1: 960000, transport: 180000, makan: 0, tunjanganJabatan: 0, tunjanganLembur: 42250, rewardCheckpoint: 0,
    bonus: 0, selisihStok: 0, potonganLain: 10000, tf2: 262250, total: 1222250 } },
};
const slip = { bulan, versi: 1, terbit_pada: "2026-12-15T08:00:00Z", isi: outlet };
const folder = process.env.P58B_GAMBAR;
const mockup = pathToFileURL(resolve("docs/modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html")).href;

const rpc = (page: Page, nama: string, json: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (r) => r.fulfill({ json }));

async function rincian(page: Page, orang: typeof outlet | typeof ck, terbit: boolean) {
  await page.unrouteAll();
  await page.route("**/functions/v1/periode-gaji", (r) => r.fulfill({ json: {
    bulan, orang: [orang], tf1Beku: {}, seblak: null, slip: terbit ? { [id]: slip } : {},
    bayar: terbit ? [1, 2].map((tahap) => ({ karyawan_id: id, tahap, status: "dibayar",
      nominal: tahap === 1 ? nominal.tf1 : nominal.tf2, pada: "2026-12-15T08:00:00Z" })) : [],
    temuan: { perluDicek: 0, fotoBelum: 0, absenKosong: 0, izinMenunggu: 0, bandingMenunggu: 0 },
  } }));
  await rpc(page, "hrd_p58_riwayat", terbit ? [slip] : []);
  await page.goto("/head-office/periode-gaji/?bulan=2026-11&karyawan=" + id);
  await expect(page.getByRole("region", { name: "Format gaji" })).toBeVisible();
}

// Gambar berdampingan: kiri mockup, kanan aplikasi (atau halaman PDF).
async function banding(page: Page, layar: string, app?: string[]) {
  if (!folder) return;
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width, height: 2600 });
  const kanan = app ?? ["data:image/png;base64," + (await page.screenshot({ fullPage: true, animations: "disabled" })).toString("base64")];
  const lain = await page.context().browser()!.newPage({ viewport: { width: 1280, height: 900 }, colorScheme: "light" });
  await lain.goto(mockup + "#" + layar.replace("-pdf", ""));
  const kiri = (await lain.locator("#" + layar.replace("-pdf", "") + " ." + (width < 768 ? "hp" : "desk")).first().screenshot())
    .toString("base64");
  await lain.setViewportSize({ width: width * 2 + 48, height: 900 });
  await lain.setContent('<body style="margin:0;display:flex;gap:16px;padding:16px;align-items:flex-start;background:#888;font:700 14px sans-serif">' +
    [["Mockup", ["data:image/png;base64," + kiri]], [app ? "PDF aplikasi" : "Aplikasi", kanan]].map(([judul, gambar]) =>
      "<div style=width:" + width + "px><p>" + judul + "</p>" +
      (gambar as string[]).map((src) => '<img style="width:100%;display:block;background:#fff" src="' + src + '">').join("") + "</div>").join(""));
  await mkdir(folder, { recursive: true });
  await lain.screenshot({ path: folder + "/banding-" + layar + "-" + width + ".png", fullPage: true });
  await lain.close();
  await page.setViewportSize({ width, height });
}

test.beforeEach(async ({ page }) => { await page.emulateMedia({ colorScheme: "light" }); });

test.describe("P58-B · Rincian gaji", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("slip Outlet terbit memuat keterangan hitungan, susunan mockup, dan PDF yang sama", async ({ page }) => {
    await page.addInitScript(() => {
      const catat = window as typeof window & { teksPdf: string[]; halamanPdf: string[]; logoPdf: boolean };
      catat.teksPdf = []; catat.halamanPdf = [];
      const gambar = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (...args) {
        catat.teksPdf.push(args[0]);
        return gambar.apply(this, args);
      };
      const foto = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (this: CanvasRenderingContext2D, ...args: unknown[]) {
        if (args[0] instanceof HTMLImageElement && args[0].src.includes("logo")) catat.logoPdf = true;
        return (foto as (...a: unknown[]) => void).apply(this, args);
      } as typeof foto;
      const data = HTMLCanvasElement.prototype.toDataURL;
      HTMLCanvasElement.prototype.toDataURL = function (this: HTMLCanvasElement, ...args) {
        const url = data.apply(this, args);
        catat.halamanPdf.push(url);
        return url;
      };
    });
    await rincian(page, outlet, true);
    const format = page.getByRole("region", { name: "Format gaji" });
    for (const teks of ["SLIP GAJI KARYAWAN", "Dokumen rahasia · tidak untuk disebarluaskan", "Mode Outlet",
      "TF 1 Sab, 5 Des · TF 2 Sel, 15 Des", "Status gaji", "258 jam × Rp4.000", "1 pelanggaran × Rp5.000",
      "10.15–22.15", "2 kali · Rp5.000 + Rp25.000 · tidak ×2 (maks. 5 kali)", "Dikenakan", "Dibatalkan banding",
      "lebih dari 5 kali sebulan = semua denda ×2", catatanBonus, bagiTim,
      "22 hari × Rp4.000", "22 hari × Rp10.000", "1 hari × Rp10.000", "TF 1 Rp997.000 + TF 2 Rp769.000"]) {
      await expect(format).toContainText(teks);
    }
    await expect(format.getByRole("img", { name: "Seblak Ngambek" })).toBeVisible();
    const lebar = page.viewportSize()!.width;
    const kolom = await format.locator("dl").first().evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
    expect(kolom).toBe(lebar < 768 ? 2 : 3);
    expect(await format.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await banding(page, "payslip");

    const unduh = page.waitForEvent("download");
    await page.getByRole("button", { name: "Unduh PDF" }).click();
    expect((await readFile((await (await unduh).path())!)).subarray(0, 5).toString()).toBe("%PDF-");
    const pdf = await page.evaluate(() => {
      const { teksPdf, halamanPdf, logoPdf } = window as unknown as { teksPdf: string[]; halamanPdf: string[]; logoPdf?: boolean };
      return { teksPdf, halamanPdf, logoPdf };
    });
    expect(pdf.logoPdf).toBe(true);
    expect(pdf.teksPdf).toEqual(expect.arrayContaining(["KEHADIRAN", "TRANSFER 1", "TOTAL GAJI DITERIMA", "258 jam × Rp4.000"]));
    for (const teks of ["Dibatalkan banding", catatanBonus, bagiTim]) {
      expect(pdf.teksPdf.join(" ").replace(/\s+/g, " ")).toContain(teks);
    }
    await banding(page, "payslip-pdf", pdf.halamanPdf);
  });

  test("draf CK memakai pita Draf; angka yang tidak habis dibagi tampil tanpa tarif", async ({ page }) => {
    await rincian(page, ck, false);
    const format = page.getByRole("region", { name: "Format gaji" });
    for (const teks of ["Draf perhitungan", "Mode CK", "192 jam × Rp5.000", "24 hari × Rp7.500", "6 j 30 m × Rp6.500 per jam"]) {
      await expect(format).toContainText(teks);
    }
    await expect(format).not.toContainText("dibayar Sab");
    await expect(format.getByText("Uang makan", { exact: true })).toHaveCount(0);
    await banding(page, "payslip-ck");

    await expect(format).toContainText("07.00–15.00");
    await expect(format).toContainText("koreksi TF 1 Oktober");
    await expect(format).not.toContainText(bagiTim);

    // Catatan HRD panjang tanpa spasi tidak boleh melebarkan slip.
    await rincian(page, { ...ck, rincianSlip: { ...ck.rincianSlip, catatan: "x".repeat(300) } }, false);
    expect(await format.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

    // Slip lama tanpa rincianSlip: tidak ada keterangan rekaan.
    await rincian(page, { ...ck, rincianSlip: undefined!,
      hasil: { ...ck.hasil, komponen: { ...ck.hasil.komponen, transport: 180001 } } }, false);
    await expect(format).toContainText("24 hari");
    await expect(format).not.toContainText("Jam kerja");
    await expect(format).not.toContainText("koreksi TF 1 Oktober");
    await expect(format).not.toContainText("24 hari ×");
  });
});

test.describe("P58-B · Payslip saya", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

  test("slip terpilih dan keadaan kosong", async ({ page }) => {
    await rpc(page, "hrd_p58_slip_saya", [slip]);
    await page.goto("/outlet/payslip-saya/");
    await expect(page.getByText("Slip terbit begitu TF 2 gajimu dibayar")).toBeVisible();
    await expect(page.getByRole("button", { name: "Unduh PDF", exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Format gaji" })).toContainText("Rp1.766.000");
    await expect(page.getByRole("region", { name: "Format gaji" })).toContainText(catatanBonus);
    await banding(page, "payslip-saya");

    // Layar pendek: slip yang tinggi tidak boleh menggencet atau menimpa tabel.
    const ukuran = page.viewportSize()!;
    await page.setViewportSize({ width: ukuran.width, height: 720 });
    const tabel = (await page.getByRole("table", { name: "Payslip saya" }).locator("..").boundingBox())!;
    const kartu = page.getByRole("region", { name: "Format gaji" });
    expect(tabel.height).toBeGreaterThanOrEqual(80);
    expect(tabel.y + tabel.height).toBeLessThanOrEqual((await kartu.boundingBox())!.y);
    expect(await kartu.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
    await page.setViewportSize(ukuran);

    await page.unrouteAll();
    await rpc(page, "hrd_p58_slip_saya", []);
    await page.reload();
    await expect(page.getByText("Belum ada payslip")).toBeVisible();
    await expect(page.getByRole("button", { name: "Unduh PDF", exact: true })).toHaveCount(0);
    await banding(page, "payslip-saya-kosong");
  });
});
