import { readFile } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { batasiRincian, bekukanRekapGaji, tampilkanRekap, type OverlayGaji, type PegawaiTersaji, type PeriodeGajiTersaji, type SnapshotGaji } from "../packages/domain/src/hrd/rekap-gaji";
import { storagePeran } from "./local-auth.mjs";
import { contohPagination } from "./p21f-fixture-pagination";
import { periksaStatusKanan } from "./status-kanan";

const bulan = "2026-11-01";
const awal = "/head-office/periode-gaji/?bulan=2026-11";
const komponen = {
  hadir: 8, jamReguler: 64, hariLembur: 1, menitLemburCK: 0, gajiBruto: 256000, kejadianTelat: 1,
  dendaTelat: 5000, kejadianAtribut: 0, dendaAtribut: 0, totalDenda: 5000, gajiPokokBersih: 251000, fraksiTf1: 1,
  tf1: 251000, berhakTunjangan: 1, transport: 32000, makan: 80000, tunjanganJabatan: 0,
  tunjanganLembur: 10000, setorTunai: 0, rewardCheckpoint: 0, loyalitas: 0, bonus: 0, sisaGajiPokok: 0,
  selisihStok: 0, potonganLain: 0, tf2: 122000, total: 373000,
};
const orang: PegawaiTersaji[] = Array.from({ length: 28 }, (_, i) => {
  const nomor = String(i + 1).padStart(2, "0");
  return { id: "P54-" + nomor, nama: "Crew Uji " + nomor, outlet_id: "01", outlet: "Outlet Uji", jabatan: "Staff",
    hasil: { skema: "normal", labelTunjangan: null, komponen },
    nominal: { tf1: komponen.tf1, tf2: komponen.tf2, total: komponen.total },
    ringkasanHadir: komponen.hadir, bolehRinci: true, alasan: null,
    terlambat: [{ tanggal: "2026-11-02", menit: 8 }] };
});
function contoh(): PeriodeGajiTersaji {
  return {
    bulan, tanda: "0".repeat(32), ditutup: null, orang, tidakTampil: ["P54-tanpa-absen"],
    temuan: { perluDicek: 2, fotoBelum: 3, absenKosong: 1, izinMenunggu: 0, bandingMenunggu: 1 },
    bayar: orang.flatMap((o, i) => [{ karyawan_id: o.id, tahap: 1, status: "dibayar", nominal: komponen.tf1 },
      { karyawan_id: o.id, tahap: 2, status: i === 27 ? "belum_dibayar" : "menunggu",
        sebab: i % 2 ? "Perlu verifikasi" : "Rekening kosong" }]),
    tf1Beku: {}, slip: {}, seblak: { voucher: 2, selesai: 1 },
  };
}

async function gambar(page: Page, info: TestInfo, nama: string) {
  if (process.env.P54_GAMBAR && info.project.name.startsWith("chromium")) {
    await page.screenshot({ path: process.env.P54_GAMBAR + "/" + nama + "-" + page.viewportSize()!.width + ".png",
      animations: "disabled" });
  }
}

async function gambarPeriodeP119(page: Page, info: TestInfo, peran: string) {
  const folder = process.env.P57_GAMBAR;
  if (!folder || !info.project.name.startsWith("chromium")) return;
  const ukuran = page.viewportSize()!;
  await page.setViewportSize({ width: ukuran.width, height: ukuran.width === 360 ? 800 : 720 });
  try {
    for (const [bagian, nama] of [["region", "Langkah aktif"], ["table", "Temuan periode"]] as const) {
      await page.getByRole(bagian, { name: nama }).scrollIntoViewIfNeeded();
      for (const gelap of [false, true]) {
        await page.evaluate((nilai) => document.documentElement.classList.toggle("dark", nilai), gelap);
        const layar = bagian === "region" ? "langkah" : "temuan";
        await page.screenshot({ path: `${folder}/p119-periode-${peran}-${layar}-${ukuran.width}-${gelap ? "gelap" : "terang"}.png`,
          animations: "disabled" });
      }
    }
  } finally {
    await page.evaluate(() => document.documentElement.classList.remove("dark"));
    await page.setViewportSize(ukuran);
  }
}

test.describe("P54 · alur Owner", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("membaca temuan, mengekspor seluruh hasil filter, melihat draf, lalu menutup periode", async ({ page, context }, info) => {
    const lama = contoh();
    const baru = { ...contoh(), bulan: "2026-12-01", temuan: { ...lama.temuan, perluDicek: 0 } };
    // Orang terakhir sudah TF 1, tetapi belum mempunyai sumber status TF 2.
    lama.bayar = lama.bayar.filter((t) => t.karyawan_id !== "P54-28" || t.tahap !== 2);
    let tutup = 0;
    await page.emulateMedia({ colorScheme: "light" });
    await page.route("**/functions/v1/periode-gaji", (route) => {
      if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: {
        "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS",
        "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
      } });
      const aksi = route.request().postDataJSON();
      if (aksi.aksi === "tutup") {
        expect(aksi.bulan).toBe(bulan);
        expect(aksi.tanda).toBe(lama.tanda);
        tutup++;
        lama.ditutup = "2026-12-13T00:00:00Z";
        lama.tanda = null;
      }
      return route.fulfill({ json: aksi.bulan === bulan ? lama : baru });
    });
    await page.goto(awal);
    await expect(page.getByRole("heading", { name: "Periode gaji", exact: true })).toBeVisible();
    const langkah = page.getByRole("region", { name: "Langkah aktif" });
    await expect(langkah.getByText("Langkah 3 dari 4", { exact: true })).toBeVisible();
    await expect(langkah.getByText("Menunggu · Finance", { exact: true })).toBeVisible();
    await expect(langkah.getByRole("link", { name: "Buka Pembayaran karyawan" })).toHaveAttribute("href", /tahap=2/);
    await expect(page.getByText(/Peringatan, tidak menahan langkah/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Buka sumber Absen perlu dicek" })).toHaveAttribute("href", /bulan=2026-11&tab=perlu-dicek/);
    await expect(page.getByRole("region", { name: "Total TF 1" })).toContainText("Rp7.028.000");
    const angka = page.getByRole("region", { name: "Total TF 1" }).locator("p.tabular-nums");
    expect(await angka.evaluate((p) => p.scrollWidth <= p.clientWidth)).toBe(true);
    expect(await page.getByRole("main").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await gambar(page, info, "periode");
    await gambarPeriodeP119(page, info, "owner");
    if (process.env.P54_GAMBAR && info.project.name.startsWith("chromium")) {
      await langkah.scrollIntoViewIfNeeded();
      await gambar(page, info, "periode-langkah");
      await page.getByRole("table", { name: "Temuan periode" }).scrollIntoViewIfNeeded();
      await gambar(page, info, "periode-temuan");
    }
    await page.getByRole("button", { name: "Bulan periode", exact: true }).click();
    await expect(page.getByRole("group", { name: "Bulan 2026" }).getByRole("button")).toHaveCount(12);
    await page.getByRole("button", { name: "Oktober 2026", exact: true }).click();
    await expect(page).toHaveURL(/bulan=2026-10/);
    await page.goto(awal);
    await page.getByRole("link", { name: "Buka Rekap gaji" }).click();

    const tabel = page.getByRole("table", { name: "Rekap gaji" });
    const pagination = page.getByRole("navigation", { name: "Pagination tabel" });
    const nama = page.getByRole("link", { name: orang[0]!.nama, exact: true });
    const selNama = tabel.getByRole("cell").filter({ has: nama });
    const id = selNama.getByText(orang[0]!.id, { exact: true });
    await expect(id).toBeVisible();
    expect((await id.boundingBox())!.y).toBeGreaterThan((await selNama.getByText(orang[0]!.nama, { exact: true }).boundingBox())!.y);
    await expect(tabel.getByRole("columnheader", { name: "ID", exact: true })).toHaveCount(0);
    await periksaStatusKanan(tabel);
    await expect(pagination).toBeVisible();
    await gambar(page, info, "rekap");
    if (info.project.name.startsWith("chromium")) {
      const acuan = await context.newPage();
      const lepas = await contohPagination(acuan, "supplier");
      try {
        await acuan.goto("/central-kitchen/supplier/");
        await expect(acuan.getByRole("navigation", { name: "Pagination tabel" })).toBeVisible();
        const ukur = async (target: Page) => target.getByRole("main").getByRole("table").evaluate((t) => ({
          kiri: t.getBoundingClientRect().left, lebar: t.parentElement!.getBoundingClientRect().width,
        }));
        const [a, b] = await Promise.all([ukur(page), ukur(acuan)]);
        expect(Math.abs(a.kiri - b.kiri)).toBeLessThanOrEqual(2);
        expect(Math.abs(a.lebar - b.lebar)).toBeLessThanOrEqual(2);
      } finally { await lepas(); await acuan.close(); }
    }
    const pilih = page.getByRole("combobox", { name: "Status", exact: true });
    await pilih.click();
    await expect(page.getByRole("option", { name: "Menunggu", exact: true })).toBeVisible();
    await gambar(page, info, "rekap-saring");
    await page.getByRole("option", { name: "Menunggu", exact: true }).click();
    await expect(tabel.getByRole("row")).toHaveCount(26);
    const unduh = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export", exact: true }).click();
    const hasilCSV = await unduh;
    expect(hasilCSV.suggestedFilename()).toBe("rekap-gaji-2026-11.csv");
    const isi = await readFile((await hasilCSV.path())!, "utf8");
    expect(isi.trim().split("\r\n")).toHaveLength(28);
    expect(isi).toMatch(/"Crew Uji 27",[^\r\n]*,"Menunggu · Rekening kosong"\r\n/);
    expect(isi).toContain(",251000,122000,373000");
    expect(isi).not.toContain("Crew Uji 28");

    await tabel.getByRole("link", { name: "Crew Uji 01", exact: true }).click();
    await expect(page.getByText("Draf perhitungan · belum terbit · tidak terlihat karyawan")).toBeVisible();
    await expect(page.getByRole("button", { name: "Unduh PDF" })).toBeDisabled();
    await expect(page.getByRole("region", { name: "Format gaji" })).toContainText("Rp373.000");
    await gambar(page, info, "rinci");

    await page.getByRole("link", { name: "Kembali ke Rekap gaji" }).click();
    await expect(page).toHaveURL(/bulan=2026-11.*layar=rekap/);
    await page.getByRole("link", { name: "Kembali ke Periode gaji" }).click();
    await page.getByRole("button", { name: "Tutup periode", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("2 absen belum dihitung.")).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Buka Perlu dicek" })).toBeVisible();
    await expect(dialog.getByRole("table", { name: "Karyawan belum dibayar" })).toBeVisible();
    const belum = dialog.getByRole("table", { name: "Karyawan belum dibayar" });
    const kurang = dialog.getByRole("table", { name: "Karyawan dengan status TF belum lengkap" });
    await expect(belum.getByText("Crew Uji 28")).toHaveCount(0);
    await expect(kurang.getByText("Crew Uji 28")).toBeVisible();
    await expect(kurang.getByText("Belum tersedia", { exact: true })).toBeVisible();
    await kurang.scrollIntoViewIfNeeded();
    await expect(dialog.getByRole("button", { name: "Tutup periode", exact: true })).toBeInViewport();
    await gambar(page, info, "tutup");
    await dialog.getByRole("button", { name: "Tutup periode", exact: true }).click();
    await expect(page).toHaveURL(/bulan=2026-12/);
    await expect(page.getByRole("status").filter({ hasText: "November 2026 ditutup" })).toHaveCount(1);
    await page.getByRole("link", { name: "Buka riwayat" }).click();
    await expect(page.getByText("Angka dikunci", { exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Total TF 1" })).toContainText("Rp7.028.000");
    expect(tutup).toBe(1);
  });
  test("Temuan membuka Verifikasi yang sudah tersaring dan deep link tetap bekerja", async ({ page }) => {
    await page.route("**/functions/v1/periode-gaji", (route) => route.fulfill({ json: contoh() }));
    const dasar = { jenis: "banding", rincian: "lupa_absen", status: "Menunggu HRD", tanggal: "2026-11-07",
      nama: "Crew Uji", outlet: "Outlet Uji", alasan: "Uji tautan P54", bukti: [], nominal: null };
    await page.route("**/rest/v1/rpc/hrd_m2_daftar", (route) => route.fulfill({ json: [
      { ...dasar, id: "banding-1", nomor: "BD-P54-A" },
      { ...dasar, id: "banding-2", nomor: "BD-P54-B", status: "Disetujui" },
      { ...dasar, id: "banding-3", nomor: "BD-P54-C", tanggal: "2026-12-01" },
      { ...dasar, id: "izin-1", nomor: "IZ-P54-A", jenis: "izin", rincian: "tidak_masuk" },
    ] }));
    const tabel = page.getByRole("table", { name: "Verifikasi pengajuan" });
    const verifikasi = "/head-office/verifikasi-pengajuan/";
    for (const [jenis, nomor] of [["Banding", "BD-P54-A"], ["Izin", "IZ-P54-A"]]) {
      await page.goto(awal);
      await page.getByRole("link", { name: "Buka sumber " + jenis + " menunggu" }).click({ timeout: 10000 });
      await expect(page).toHaveURL(/status=menunggu&bulan=2026-11/);
      await expect(tabel.getByRole("row")).toHaveCount(2);
      await expect(tabel.getByText(nomor, { exact: true })).toBeVisible();
    }
    await page.goto(verifikasi + "?banding=banding-2");
    await expect(page.getByRole("dialog")).toContainText("Uji tautan P54");
    await page.getByRole("dialog").getByRole("button", { name: "Tutup", exact: true }).click();
    await expect(page).not.toHaveURL(/banding=/);
    await expect(tabel.getByRole("row")).toHaveCount(5);
  });

});

for (const peran of ["hrd", "finance", "manager"] as const) {
  test.describe("P84 · aksi Periode gaji untuk " + peran, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran)) });

    test("tautan dan aksi utama mengikuti izin baca Transfer pada TF 1 dan TF 2", async ({ page }, info) => {
      await page.clock.setFixedTime(new Date("2026-12-13T00:00:00Z"));
      await page.emulateMedia({ colorScheme: "light" });
      await page.route("**/functions/v1/periode-gaji", (route) => {
        const { bulan: periode } = route.request().postDataJSON();
        const data = { ...contoh(), bulan: periode };
        if (periode === "2026-10-01") {
          data.bayar[0] = { ...data.bayar[0]!, status: "menunggu" };
        }
        return route.fulfill({ json: data });
      });
      for (const [periode, tahap, batas] of [["2026-10", 1, "2 Nov"], ["2026-11", 2, "2 Des"]] as const) {
        await page.goto("/head-office/periode-gaji/?bulan=" + periode);
        const langkah = page.getByRole("region", { name: "Langkah aktif" });
        const rekap = langkah.getByRole("link", { name: "Buka Rekap gaji" });
        const transfer = langkah.getByRole("link", { name: "Buka Pembayaran karyawan" });
        await expect(langkah.getByRole("heading", { name: new RegExp("^TF " + tahap) })).toBeVisible();
        const temuan = page.getByRole("table", { name: "Temuan periode" });
        const pembayaran = temuan.getByRole("link", { name: "Buka Pembayaran karyawan untuk pembayaran menunggu" });
        const absen = temuan.getByRole("row").filter({ hasText: "Absen kosong" });
        await expect(absen).toContainText(batas + " · 23.59 WIB");
        await expect(temuan.getByRole("row").filter({ hasText: "Karyawan tanpa absen" }))
          .toContainText("pemulihan oleh HRD belum tersedia di Data Karyawan");
        if (peran === "hrd") {
          await expect(rekap).toHaveAttribute("data-variant", "default");
          await expect(transfer).toHaveCount(0);
          await expect(pembayaran).toHaveCount(0);
          await expect(temuan.getByRole("link", { name: "Buka sumber Karyawan tanpa absen" }))
            .toHaveAttribute("href", "/head-office/data-karyawan/");
          if (tahap === 2 && process.env.P54_GAMBAR && info.project.name.startsWith("chromium")) {
            await langkah.scrollIntoViewIfNeeded();
            await gambar(page, info, "periode-hrd-langkah");
            await temuan.scrollIntoViewIfNeeded();
            await gambar(page, info, "periode-hrd-temuan");
            await absen.getByRole("button", { name: /batas banding reguler/ }).click();
            await expect(page.getByRole("tooltip")).toContainText(batas + " · 23.59 WIB");
            await gambar(page, info, "periode-hrd-batas-banding");
          }
        } else {
          await expect(rekap).toHaveAttribute("data-variant", "outline");
          await expect(transfer).toHaveAttribute("data-variant", "default");
          await expect(transfer).toHaveAttribute("href", new RegExp("bulan=" + periode + "&tahap=" + tahap));
          await expect(pembayaran).toHaveAttribute("href", "/head-office/transfer-karyawan/?bulan=" + periode);
        }
        if (tahap === 2) await gambarPeriodeP119(page, info, peran);
      }
    });
  });
}

test.describe("P54 · pembatasan Finance", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("finance")) });

  test("Finance membaca periode tanpa aksi Tutup", async ({ page }) => {
    await page.route("**/functions/v1/periode-gaji", (route) => route.fulfill({ json: contoh() }));
    await page.goto(awal);
    await expect(page.getByRole("heading", { name: "Periode gaji", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Buka Rekap gaji" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Tutup periode", exact: true })).toHaveCount(0);
  });

  test("kartu langkah dan Temuan muncul bersama setelah periode siap", async ({ page }, info) => {
    const width = page.viewportSize()!.width;
    await page.setViewportSize({ width, height: width === 360 ? 800 : 720 });
    const gerbang = new Map<string, () => void>();
    await page.route("**/functions/v1/periode-gaji", async (route) => {
      const { bulan } = route.request().postDataJSON();
      await new Promise<void>((resolve) => { gerbang.set(bulan, resolve); });
      await route.fulfill({ json: { ...contoh(), bulan, orang: bulan === "2026-10-01" ? [] : contoh().orang } });
    });
    await page.clock.setFixedTime(new Date("2026-12-13T00:00:00Z"));
    const langkah = page.getByRole("region", { name: "Langkah aktif" });
    const ringkasan = page.getByRole("region", { name: "Ringkasan periode" });
    const temuan = page.getByRole("table", { name: "Temuan periode" });
    await page.goto(awal);
    for (const periode of ["2026-11-01", "2026-10-01"]) {
      await expect.poll(() => gerbang.has(periode)).toBe(true);
      for (const bagian of [langkah, ringkasan, temuan]) await expect(bagian).toHaveCount(0);
      gerbang.get(periode)!();
      for (const bagian of [langkah, ringkasan, temuan]) await expect(bagian).toBeVisible();
      if (periode === "2026-11-01") {
        if (process.env.P57_GAMBAR && info.project.name.startsWith("chromium")) {
          for (const gelap of [false, true]) {
            await page.evaluate((nilai) => document.documentElement.classList.toggle("dark", nilai), gelap);
            await page.screenshot({ path: `${process.env.P57_GAMBAR}/p119-periode-finance-${width}-${gelap ? "gelap" : "terang"}.png`,
              animations: "disabled" });
          }
          await page.evaluate(() => document.documentElement.classList.remove("dark"));
        }
        await page.getByRole("button", { name: "Bulan periode" }).click();
        await page.getByRole("button", { name: "Oktober 2026", exact: true }).click();
      } else {
        await expect(page.getByText(/0 karyawan/, { exact: false })).toBeVisible();
      }
    }
  });
  test("Finance melihat nominal resmi setelah tutup tanpa mengubah angka hitung atau slip terbit", async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: "light" });
    const tanpaAbsen: PegawaiTersaji = { ...orang[0], hasil: null, ringkasanHadir: null, riwayatTransfer: true,
      alasan: "Tercatat karena ada TF 1 beku", nominal: { tf1: 251000, tf2: null, total: null },
      nominalTercatat: { tf1: 251000, tf2: null, total: null }, terlambat: [] };
    const terbit = { ...orang[1], nominalTercatat: { tf1: 251000, tf2: 122000, total: 373000 } };
    const data: PeriodeGajiTersaji = {
      ...contoh(), tanda: null, ditutup: "2026-12-13T00:00:00Z", orang: [tanpaAbsen, terbit],
      slip: { [terbit.id]: { versi: 1, terbit_pada: "2026-12-13T00:00:00Z", isi: terbit } },
      bayar: [
        { karyawan_id: tanpaAbsen.id, tahap: 2, status: "menunggu" },
        { karyawan_id: terbit.id, tahap: 2, status: "dibayar", nominal: 124500 },
      ],
    };
    await page.route("**/functions/v1/periode-gaji", (route) => route.fulfill({ json: data }));
    const rinci = awal + "&layar=rekap&karyawan=";
    const transfer = page.getByRole("region", { name: "Transfer", exact: true });
    const slip = page.getByRole("region", { name: "Format gaji" });

    await page.goto(rinci + tanpaAbsen.id);
    await expect(transfer.getByText("Menunggu", { exact: true })).toBeVisible();
    await expect(transfer.getByText("Nominal resmi")).toHaveCount(0);
    await expect(slip).toContainText("Rp251.000");

    data.bayar[0] = { karyawan_id: tanpaAbsen.id, tahap: 2, status: "dibayar", nominal: 123500 };
    await page.reload();
    await expect(transfer.getByText("Sudah dibayar", { exact: true })).toBeVisible();
    await expect(transfer.getByText("Rp123.500", { exact: true })).toBeVisible();
    await expect(slip).toContainText("Rp251.000");
    await expect(slip).not.toContainText("Rp123.500");
    await transfer.scrollIntoViewIfNeeded();
    await expect(transfer.getByText("Rp123.500", { exact: true })).toBeInViewport();
    await gambar(page, info, "rinci-transfer");

    await page.goto(rinci + terbit.id);
    await expect(transfer.getByText("Rp124.500", { exact: true })).toBeVisible();
    await expect(slip.getByText("SLIP GAJI KARYAWAN")).toBeVisible();
    await expect(slip).toContainText("Rp122.000");
    await expect(slip).not.toContainText("Rp124.500");
  });

});

test.describe("P54 · rekap Manager", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

  test("tabel dan CSV tetap memakai angka hitung saat nominal resmi berbeda", async ({ page }) => {
    const [sah, koreksi] = orang;
    const riwayat = { ...koreksi, hasil: null, riwayatTransfer: true };
    const snapshot: SnapshotGaji = { bulan, orang: [sah, riwayat], tidakTampil: [],
      temuan: { perluDicek: 0, fotoBelum: 0, absenKosong: 0, izinMenunggu: 0, bandingMenunggu: 0 } };
    const overlay: OverlayGaji = { ...contoh(), tf1Beku: { [sah.id]: 245000 },
      bayar: [
        { karyawan_id: sah.id, tahap: 1, status: "dibayar", nominal: 248765 },
        { karyawan_id: sah.id, tahap: 2, status: "dibayar", nominal: 124567 },
        { karyawan_id: riwayat.id, tahap: 2, status: "dibayar", nominal: 98765 },
      ] };
    const arsip = bekukanRekapGaji(snapshot, overlay.tf1Beku);
    const tanggalTutup = "2026-12-13T00:00:00Z";
    const slip = { versi: 1, terbit_pada: tanggalTutup, isi: {
      ...sah, nominalTercatat: { tf1: 245000, tf2: 121000, total: 366000 },
    } };
    let data = tampilkanRekap(snapshot, overlay, null, "tanda");
    await page.route("**/functions/v1/periode-gaji", (route) =>
      route.fulfill({ json: batasiRincian(data, "manager") }));
    const rekap = awal + "&layar=rekap";
    const tabel = page.getByRole("table", { name: "Rekap gaji" });

    for (const ditutup of [false, true]) {
      if (ditutup) {
        const terbaru = { ...overlay, slip: { [sah.id]: slip }, bayar: overlay.bayar.map((t) =>
          t.karyawan_id === sah.id && t.tahap === 2 ? { ...t, nominal: 125678 } : t) };
        data = tampilkanRekap(arsip, terbaru, tanggalTutup, null);
      }
      await page.goto(rekap);
      const kruSah = tabel.getByRole("row").filter({ hasText: sah.nama });
      const kruRiwayat = tabel.getByRole("row").filter({ hasText: riwayat.nama });
      await expect(kruSah).toContainText("Sudah TF 1 & TF 2");
      await expect(kruSah).toContainText("Rp367.000");
      await expect(kruSah.getByRole("link", { name: sah.nama, exact: true })).toHaveCount(ditutup ? 1 : 0);
      await expect(kruRiwayat).toContainText("Sudah TF 2");
      await expect(kruRiwayat.getByRole("cell").nth(5)).toHaveText("—");

      const unduh = page.waitForEvent("download");
      await page.getByRole("button", { name: "Export", exact: true }).click();
      const csv = await readFile((await (await unduh).path())!, "utf8");
      expect(csv).toContain(',8,245000,122000,367000,"Sudah TF 1 & TF 2"\r\n');
      expect(csv).toContain('"Crew Uji 02","P54-02","Outlet Uji","Staff",,,,,"Sudah TF 2"\r\n');
      expect(csv).not.toMatch(/248765|124567|125678|98765/);
    }

    await tabel.getByRole("link", { name: sah.nama, exact: true }).click();
    await expect(page.getByRole("region", { name: "Format gaji" })).toContainText("Rp366.000");
    const transfer = page.getByRole("region", { name: "Transfer", exact: true });
    await expect(transfer.getByText("Sudah dibayar", { exact: true })).toHaveCount(2);
    await expect(transfer.getByText("Nominal resmi")).toHaveCount(0);
  });
});

test.describe("P54 · Edge lokal", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")) });

  test("HRD membuka rekap periode dari Edge dan database asli", async ({ page }) => {
    test.skip(process.env.NOTA_AI_MODE !== "contoh", "Edge lokal memakai mode contoh");
    await page.goto(awal);
    await expect(page.getByRole("table", { name: "Temuan periode" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Total TF 1" })).toBeVisible();
  });
});
