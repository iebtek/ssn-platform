import { expect, test, type Page, type TestInfo } from "@playwright/test";
import type { PeriodeGajiTersaji } from "../packages/domain/src/hrd/rekap-gaji";
import type { DataBerkah, Hasil, OutletBerkah, PengaturanBerkah } from "../apps/web/app/head-office/seblak-berkah/data";
import type { RincianCekNota } from "../apps/web/app/central-kitchen/faktur-pembelian/data-nota";
import { storagePeran } from "./local-auth.mjs";

const bulan = "2026-12-01";
const lewat = "2026-11-01";
const idCek = "00000000-0000-4000-8000-000000000159";

function dataPeriode(isiOrang: PeriodeGajiTersaji["orang"]): PeriodeGajiTersaji {
  return {
    bulan: lewat,
    tanda: "0".repeat(32),
    ditutup: null,
    orang: isiOrang,
    tidakTampil: [],
    temuan: { perluDicek: 0, fotoBelum: 0, absenKosong: 0, izinMenunggu: 0, bandingMenunggu: 0 },
    bayar: [],
    tf1Beku: {},
    slip: {},
    seblak: { voucher: 0, selesai: 0 },
  };
}

const komponen = {
  hadir: 8, jamReguler: 64, hariLembur: 0, menitLemburCK: 0, gajiBruto: 256000, kejadianTelat: 0,
  dendaTelat: 0, kejadianAtribut: 0, dendaAtribut: 0, totalDenda: 0, gajiPokokBersih: 256000, fraksiTf1: 1,
  tf1: 256000, berhakTunjangan: 1, transport: 32000, makan: 80000, tunjanganJabatan: 0,
  tunjanganLembur: 0, setorTunai: 0, rewardCheckpoint: 0, loyalitas: 0, bonus: 0, sisaGajiPokok: 0,
  selisihStok: 0, potonganLain: 0, tf2: 112000, total: 368000,
};

function contohBerkah() {
  const pengaturan: PengaturanBerkah = { bulan, nominal: 20_000, jumlah_voucher: 2, salin_dari: null, revisi: 1 };
  const outlet: OutletBerkah[] = [{ id: "01", nama: "Outlet Uji", dapat: true, bonus: true, aplikasi: "GoFood" }];
  const hasil: Hasil = {
    id: 1, voucher: 1, karyawan_id: "P159-UJI-A", outlet_id: "01", nama: "Karyawan Uji A",
    dompet: "GoPay", status: "layak", kejadian: [], dibayar_pada: null, tujuan_lengkap: true, review: null,
  };
  const aktif: DataBerkah = {
    aktif: bulan, hari: "2026-12-11", bulan_tersedia: [bulan, lewat], pengaturan, outlet, outlet_diatur: true,
    voucher: [{ voucher: 1, tanggal: "2026-12-11", mulai: "2026-11-27", nominal: 20_000 }],
    hasil: [hasil], audit: [],
  };
  const aktifKosong: DataBerkah = { ...aktif, hasil: [] };
  const riwayat: DataBerkah = {
    ...aktif, pengaturan: { ...pengaturan, bulan: lewat },
    voucher: [{ voucher: 1, tanggal: "2026-11-13", mulai: "2026-10-23", nominal: 20_000 }],
    hasil: [{ ...hasil, dibayar_pada: "2026-11-13T01:00:00Z" }],
  };
  const riwayatKosong: DataBerkah = { ...riwayat, outlet_diatur: false, hasil: [] };
  return { aktif, aktifKosong, riwayat, riwayatKosong };
}

function contohCek(status: RincianCekNota["status"]): RincianCekNota {
  return {
    id: idCek,
    nomor: "FP-20261225-041",
    tanggal: "2026-12-25",
    supplier: "Pemasok Uji P159",
    po: "PO-20261225-017",
    dibuat: "2026-12-25T08:00:00Z",
    peran: "inventory",
    selesai: status === "menunggu_baca" ? null : "2026-12-25T08:01:00Z",
    status,
    alasan: null,
    penyebab: status === "menunggu_baca" ? null : "berhasil",
    contoh: true,
    upaya: null,
    total: 200000,
    totalNota: status === "menunggu_baca" ? null : 210000,
    foto: ["nota-uji.jpg"],
    baris: [{
      id: "b1",
      bahanId: "bh1",
      nama: "Pala Uji",
      satuan: "kg",
      jumlah: 5,
      harga: 40000,
      hargaPO: 40000,
      nota: status === "menunggu_baca" ? null : { jumlahNota: 5, hargaNota: 42000 },
    }],
  };
}

async function simpanBukti(page: Page, info: TestInfo, nama: string) {
  const folder = process.env.P159_BUKTI;
  if (!folder || !info.project.name.startsWith("chromium")) return;
  const lebar = page.viewportSize()!.width;
  for (const gelap of [false, true]) {
    await page.evaluate((nilai) => {
      localStorage.setItem("ssn-theme", nilai ? "dark" : "light");
      document.documentElement.classList.toggle("dark", nilai);
    }, gelap);
    await page.screenshot({
      path: `${folder}/${nama}-${lebar}-${gelap ? "gelap" : "terang"}.png`,
      animations: "disabled",
    });
  }
  await page.evaluate(() => {
    localStorage.setItem("ssn-theme", "light");
    document.documentElement.classList.remove("dark");
  });
}

async function cekTombolResetSatuBaris(page: Page) {
  const tombol = page.getByRole("button", { name: "Hapus pencarian dan filter", exact: true });
  await expect(tombol).toBeVisible();
  await tombol.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const kotak = (await tombol.boundingBox())!;
  expect(kotak.x).toBeGreaterThanOrEqual(0);
  expect(kotak.x + kotak.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  const baris = await tombol.evaluate((el) => {
    const range = document.createRange();
    const atas = new Set<number>();
    for (const node of el.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        if (rect.width > 0 && rect.height > 0) atas.add(Math.round(rect.top));
      }
    }
    return atas.size;
  });
  expect(baris).toBe(1);
  return tombol;
}

async function cekTombolPenyesuaianUtuh(page: Page) {
  const tombol = page.getByRole("button", { name: "Pakai Penyesuaian Harga", exact: true });
  await expect(tombol).toBeVisible();
  const ukur = await tombol.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const range = document.createRange();
    let minTop = r.top;
    let maxBottom = r.bottom;
    for (const node of el.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        if (rect.width > 0 && rect.height > 0) {
          minTop = Math.min(minTop, rect.top);
          maxBottom = Math.max(maxBottom, rect.bottom);
        }
      }
    }
    return {
      left: r.left,
      right: r.right,
      top: r.top,
      bottom: r.bottom,
      minTop,
      maxBottom,
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
      lebarLayar: window.innerWidth,
      tinggi: Math.round(r.height),
    };
  });
  expect(ukur.left).toBeGreaterThanOrEqual(0);
  expect(ukur.right).toBeLessThanOrEqual(ukur.lebarLayar);
  expect(ukur.minTop).toBeGreaterThanOrEqual(ukur.top - 1);
  expect(ukur.maxBottom).toBeLessThanOrEqual(ukur.bottom + 1);
  expect(ukur.scrollHeight).toBeLessThanOrEqual(ukur.clientHeight + 1);
  if (ukur.lebarLayar >= 1280) expect(ukur.tinggi).toBe(36);
}

test.describe("P159 · keadaan kosong Rekap gaji & Seblak Berkah", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("Rekap gaji kosong dan tanpa hasil bisa dipulihkan", async ({ page }, info) => {
    let kosong = true;
    await page.route("**/functions/v1/periode-gaji", (route) => route.fulfill({
      json: dataPeriode(kosong ? [] : [{
        id: "P159-01", nama: "Crew Uji 01", outlet_id: "01", outlet: "Outlet Uji", jabatan: "Staff",
        hasil: { skema: "normal", labelTunjangan: null, komponen },
        nominal: { tf1: komponen.tf1, tf2: komponen.tf2, total: komponen.total },
        ringkasanHadir: komponen.hadir, bolehRinci: true, alasan: null, terlambat: [],
      }]),
    }));
    await page.goto("/head-office/periode-gaji/?bulan=2026-11&layar=rekap");
    await expect(page.getByText("Belum ada data gaji", { exact: true })).toBeVisible();
    await simpanBukti(page, info, "rekap-kosong");

    kosong = false;
    await page.reload();
    const cari = page.getByRole("textbox", { name: "Cari nama", exact: true });
    await expect(page.getByText("Crew Uji 01", { exact: true })).toBeVisible();
    await cari.fill("p159-tidak-ada");
    await expect(page.getByText("Tidak ada hasil yang cocok", { exact: true })).toBeVisible();
    await simpanBukti(page, info, "rekap-tanpa-hasil");
    const tombol = await cekTombolResetSatuBaris(page);
    await tombol.click();
    await expect(cari).toHaveValue("");
    await expect(page.getByText("Crew Uji 01", { exact: true })).toBeVisible();
  });

  test("Seblak Berkah daftar dan riwayat kosong serta tanpa hasil bisa dipulihkan", async ({ page }, info) => {
    const { aktif, aktifKosong, riwayat, riwayatKosong } = contohBerkah();
    let mode: "kosong" | "isi" = "kosong";
    await page.route("**/rest/v1/rpc/hrd_berkah_baca", (route) => {
      const minta = route.request().postDataJSON().p_bulan;
      if (minta === lewat) return route.fulfill({ json: mode === "kosong" ? riwayatKosong : riwayat });
      return route.fulfill({ json: mode === "kosong" ? aktifKosong : aktif });
    });

    await page.goto("/head-office/komponen-gaji/?tab=seblak-berkah");
    await expect(page.getByText("Belum ada penerima Seblak Berkah", { exact: true })).toBeVisible();
    await simpanBukti(page, info, "berkah-daftar-kosong");

    mode = "isi";
    await page.reload();
    await expect(page.getByText("Karyawan Uji A", { exact: true })).toBeVisible();
    const cari = page.getByRole("searchbox", { name: "Cari nama", exact: true });
    await cari.fill("p159-tidak-ada");
    await expect(page.getByText("Tidak ada hasil yang cocok", { exact: true })).toBeVisible();
    await simpanBukti(page, info, "berkah-daftar-tanpa-hasil");
    const resetDaftar = await cekTombolResetSatuBaris(page);
    await resetDaftar.click();
    await expect(cari).toHaveValue("");
    await expect(page.getByText("Karyawan Uji A", { exact: true })).toBeVisible();

    // Pindah ke bulan lalu (riwayat) dengan data kosong.
    mode = "kosong";
    await page.getByRole("button", { name: "Bulan Seblak Berkah", exact: true }).click();
    await page.getByRole("button", { name: "November 2026", exact: true }).click();
    await expect(page.getByText("Belum ada riwayat penerima", { exact: true })).toBeVisible();
    await simpanBukti(page, info, "berkah-riwayat-kosong");
    await page.getByRole("tab", { name: "Status outlet", exact: true }).click();
    await expect(page.getByText("Belum ada status Outlet", { exact: true })).toBeVisible();
    await simpanBukti(page, info, "berkah-riwayat-outlet-kosong");
    await page.getByRole("button", { name: "Filter Outlet", exact: true }).click();
    await page.getByRole("option", { name: "01-Outlet Uji", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByText("Belum ada status Outlet", { exact: true })).toBeVisible();
    await expect(page.getByText("Tidak ada hasil yang cocok", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Hapus pencarian dan filter", exact: true })).toHaveCount(0);

    // Muat ulang lalu cek tanpa hasil di riwayat penerima.
    mode = "isi";
    await page.getByRole("button", { name: "Bulan Seblak Berkah", exact: true }).click();
    await page.getByRole("button", { name: "Desember 2026", exact: true }).click();
    await page.getByRole("button", { name: "Bulan Seblak Berkah", exact: true }).click();
    await page.getByRole("button", { name: "November 2026", exact: true }).click();
    await page.getByRole("tab", { name: "Penerima", exact: true }).click();
    await expect(page.getByText("Karyawan Uji A", { exact: true })).toBeVisible();
    const cariRiwayat = page.getByRole("searchbox", { name: "Cari nama", exact: true });
    await cariRiwayat.fill("p159-tidak-ada");
    await expect(page.getByText("Tidak ada hasil yang cocok", { exact: true })).toBeVisible();
    await simpanBukti(page, info, "berkah-riwayat-tanpa-hasil");
    const resetRiwayat = await cekTombolResetSatuBaris(page);
    await resetRiwayat.click();
    await expect(cariRiwayat).toHaveValue("");
    await expect(page.getByText("Karyawan Uji A", { exact: true })).toBeVisible();
  });
});

test.describe("P159 · tombol Pakai Penyesuaian Harga", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("purchasing")) });

  test("tidak terpotong saat membaca nota AI dan saat cek harga Faktur CK", async ({ page }, info) => {
    let status: RincianCekNota["status"] = "menunggu_baca";
    await page.route("**/rest/v1/rpc/ck_rincian_cek_nota", (route) => route.fulfill({ json: contohCek(status) }));
    await page.route("**/rest/v1/rpc/ck_progres_baca_nota", (route) => route.fulfill({
      json: { tahap: "kirim", jumlahFoto: 1, rataDetik: 1 },
    }));
    await page.route("**/storage/v1/object/sign/ck-nota/**", (route) => route.fulfill({ json: { signedURL: "" } }));

    await page.goto("/central-kitchen/faktur-pembelian/?cek=" + idCek);
    await expect(page.getByRole("button", { name: "Pakai Penyesuaian Harga", exact: true })).toBeVisible();
    await simpanBukti(page, info, "nota-ai");
    await cekTombolPenyesuaianUtuh(page);

    status = "perlu_cek";
    await page.reload();
    await expect(page.getByRole("button", { name: "Pakai Penyesuaian Harga", exact: true })).toBeVisible();
    await simpanBukti(page, info, "faktur-ck");
    await cekTombolPenyesuaianUtuh(page);
  });
});
