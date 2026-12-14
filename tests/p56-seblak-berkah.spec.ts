import { expect, test, type Page, type TestInfo } from "@playwright/test";
import type { DataBerkah, Hasil, OutletBerkah, PengaturanBerkah } from "../apps/web/app/head-office/seblak-berkah/data";
import { contohPagination } from "./p21f-fixture-pagination";
import { storagePeran } from "./local-auth.mjs";

const alamat = "/head-office/seblak-berkah/";
const bulan = "2026-12-01";
const depan = "2027-01-01";
const lewat = "2026-11-01";

function contoh() {
  const pengaturan: PengaturanBerkah = { bulan, nominal: 20_000, jumlah_voucher: 2, salin_dari: null, revisi: 1 };
  const outlet: OutletBerkah[] = [
    { id: "01", nama: "Outlet Uji", dapat: true, bonus: true, aplikasi: "GoFood" },
    { id: "00", nama: "CK Uji", dapat: false, bonus: false, aplikasi: null },
  ];
  const dasar: Hasil = {
    id: 1, voucher: 1, karyawan_id: "P56-UJI-A", outlet_id: "01", nama: "Karyawan Uji A",
    dompet: "GoPay", status: "alpa", kejadian: [{ tanggal: "2026-11-29", jendela: "ini", status: "alpa" }],
    dibayar_pada: null, tujuan_lengkap: true, review: null,
  };
  const aktif: DataBerkah = {
    aktif: bulan, hari: "2026-12-11", bulan_tersedia: [bulan, lewat], pengaturan, outlet, outlet_diatur: true,
    voucher: [
      { voucher: 1, tanggal: "2026-12-11", mulai: "2026-11-27", nominal: 20_000 },
      { voucher: 2, tanggal: "2026-12-25", mulai: "2026-12-11", nominal: 20_000 },
    ],
    hasil: [
      dasar,
      { ...dasar, id: 2, karyawan_id: "P56-UJI-B", nama: "Karyawan Uji B", kejadian: [], status: "masa_kerja" },
      { ...dasar, id: 3, karyawan_id: "P56-UJI-C", nama: "Karyawan Uji C", kejadian: [], status: "layak",
        dibayar_pada: "2026-12-11T02:00:00Z" },
    ],
    audit: [],
  };
  const riwayat: DataBerkah = {
    ...aktif, pengaturan: { ...pengaturan, bulan: lewat },
    voucher: [
      { voucher: 1, tanggal: "2026-11-13", mulai: "2026-10-23", nominal: 20_000 },
      { voucher: 2, tanggal: "2026-11-27", mulai: "2026-11-13", nominal: 20_000 },
    ],
    hasil: [
      { ...dasar, status: "layak", dibayar_pada: "2026-11-13T01:00:00Z" },
      { ...dasar, voucher: 2, status: "alpa" },
    ],
    audit: [{ karyawan_id: dasar.karyawan_id, tindakan: "batalkan", tanggal: "2026-11-12",
      peran: "HRD", alasan: "Izin sudah dicek", waktu: "2026-11-14T01:00:00Z" }],
  };
  return { aktif, riwayat };
}

async function pasangData(page: Page, perluDicek = false) {
  const { aktif, riwayat } = contoh();
  if (perluDicek) {
    aktif.hasil[0].status = "perlu_dicek";
    aktif.hasil[0].kejadian[0].status = "perlu_dicek";
  }
  let salinan: DataBerkah | undefined;
  const simpan: { p_bulan: string; p_nominal: number; p_jumlah_voucher: 1 | 2; p_outlet: OutletBerkah[] }[] = [];
  const koreksi: { p_bulan: string; p_tanggal: string; p_tindakan: string; p_alasan: string }[] = [];
  const review: { p_id: number; p_status: "Sudah" | "Belum" }[] = [];
  await page.route("**/rest/v1/rpc/hrd_berkah_baca", (route) => {
    const minta = route.request().postDataJSON().p_bulan;
    if (minta === lewat) return route.fulfill({ json: riwayat });
    if (minta === depan) return route.fulfill({ json: salinan ?? { ...aktif, pengaturan: null, voucher: [], hasil: [], outlet_diatur: false } });
    return route.fulfill({ json: aktif });
  });
  await page.route("**/rest/v1/rpc/hrd_berkah_siapkan", (route) => {
    salinan ??= {
      ...aktif, pengaturan: { ...aktif.pengaturan!, bulan: depan, salin_dari: bulan, revisi: 0 },
      outlet: aktif.outlet.map((o) => ({ ...o })),
      voucher: [
        { voucher: 1, tanggal: "2027-01-08", mulai: "2026-12-25", nominal: 20_000 },
        { voucher: 2, tanggal: "2027-01-22", mulai: "2027-01-08", nominal: 20_000 },
      ],
      hasil: [],
    };
    return route.fulfill({ status: 204 });
  });
  await page.route("**/rest/v1/rpc/hrd_berkah_simpan_kuota", (route) => {
    const isi = route.request().postDataJSON();
    simpan.push(isi);
    const data = isi.p_bulan === depan ? salinan! : aktif;
    data.pengaturan = { ...data.pengaturan!, nominal: isi.p_nominal, jumlah_voucher: isi.p_jumlah_voucher,
      revisi: data.pengaturan!.revisi + 1 };
    data.voucher = data.voucher.filter((v) => v.voucher <= isi.p_jumlah_voucher);
    data.outlet = data.outlet.map((o) => ({ ...o, ...isi.p_outlet.find((x: OutletBerkah) => x.id === o.id) }));
    return route.fulfill({ status: 204 });
  });
  await page.route("**/rest/v1/rpc/hrd_berkah_putus_alpa", (route) => {
    const isi: typeof koreksi[number] = route.request().postDataJSON();
    koreksi.push(isi);
    const awal = aktif.hasil[0];
    aktif.hasil[0] = isi.p_tindakan === "konfirmasi"
      ? { ...awal, status: "alpa", kejadian: awal.kejadian.map((a) => ({ ...a, status: "alpa" })) }
      : { ...awal, status: "layak", kejadian: [] };
    return route.fulfill({ status: 204 });
  });
  await page.route("**/rest/v1/rpc/hrd_berkah_catat_review", (route) => {
    const isi: typeof review[number] = route.request().postDataJSON();
    review.push(isi);
    aktif.hasil[2].review = isi.p_status;
    return route.fulfill({ status: 204 });
  });
  return { simpan, koreksi, review };
}

async function pilihBulan(page: Page, nama: string) {
  await page.getByRole("button", { name: "Bulan Seblak Berkah" }).click();
  const target = page.getByRole("button", { name: nama, exact: true });
  if (!await target.isVisible()) {
    const tahun = Number(nama.split(" ").at(-1));
    const aktif = Number((await page.getByRole("group", { name: /^Bulan \d{4}$/ }).getAttribute("aria-label"))?.slice(-4));
    await page.getByRole("button", { name: tahun < aktif ? "Tahun sebelumnya" : "Tahun berikutnya" }).click();
  }
  await target.click();
}

async function bukti(page: Page, info: TestInfo, nama: string) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (!process.env.P56_GAMBAR || !info.project.name.startsWith("chromium")) return;
  await page.emulateMedia({ colorScheme: "light" });
  await page.screenshot({ path: process.env.P56_GAMBAR + "/" + nama + "-" + page.viewportSize()?.width + ".png", fullPage: true, animations: "disabled" });
}

test.describe("HRD", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("hrd")) });

  test("daftar, filter nama, koreksi alpa dengan alasan, dan review", async ({ page }, info) => {
    const { koreksi, review } = await pasangData(page);
    await page.goto(alamat);
    const tabel = page.getByRole("table", { name: "Seblak Berkah" });
    await expect(tabel.getByRole("columnheader").nth(1)).toHaveText("Status");
    await expect(tabel.getByRole("row")).toHaveCount(4);
    await expect(page.getByRole("navigation", { name: "Pagination tabel" })).toHaveCount(0);
    await expect(tabel.getByText("GoPay").first()).toBeVisible();
    await bukti(page, info, "berkah");
    await page.getByRole("searchbox", { name: "Cari nama" }).fill("Karyawan Uji A");
    await expect(tabel.getByRole("row")).toHaveCount(2);
    await page.getByRole("button", { name: "Batalkan alpa Karyawan Uji A" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("Voucher terdampak 1.")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Batalkan alpa" })).toBeDisabled();
    await dialog.getByRole("textbox", { name: "Alasan (wajib)" }).fill("Izin dicek HRD");
    await bukti(page, info, "berkah-batal-alpa");
    await dialog.getByRole("button", { name: "Batalkan alpa" }).click();
    expect(koreksi).toEqual([{
      p_bulan: bulan, p_karyawan: "P56-UJI-A", p_tanggal: "2026-11-29", p_tindakan: "batalkan", p_alasan: "Izin dicek HRD",
    }]);
    await expect(page.getByText("Alpa dibatalkan.", { exact: true })).toHaveCount(1);
    await expect(tabel.getByText("Layak", { exact: true })).toBeVisible();

    await page.getByRole("searchbox", { name: "Cari nama" }).clear();
    await page.getByRole("button", { name: "Catat review Karyawan Uji C" }).click();
    await dialog.getByRole("combobox", { name: "Review voucher" }).click();
    await page.getByRole("option", { name: "Belum", exact: true }).click();
    await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
    expect(review).toEqual([{ p_id: 3, p_status: "Belum" }]);
    await expect(page.getByText("Review voucher tersimpan.", { exact: true })).toHaveCount(1);
  });

  for (const layarPendek of [false, true]) {
    const judul = "pengaturan memakai saklar, salinan bulan depan dan perubahan tersimpan";
    test(judul + (layarPendek ? " · HP 360×640" : ""), async ({ page }, info) => {
      test.skip(layarPendek && page.viewportSize()?.width !== 360, "Ukuran HP diuji di profil 360 px");
      if (layarPendek) await page.setViewportSize({ width: 360, height: 640 });
      const { simpan } = await pasangData(page);
      await page.goto(alamat);
      await page.getByRole("button", { name: "Pengaturan", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Pengaturan Seblak Berkah" })).toBeVisible();
      await expect(page.getByText("Jumat ke-2 dan ke-4", { exact: true })).toBeVisible();
      await expect(page.getByRole("combobox", { name: /Jumat Voucher/ })).toHaveCount(0);
      const dapat = page.getByRole("switch", { name: "Dapat Seblak Berkah 01-Outlet Uji" });
      const bonus = page.getByRole("switch", { name: "Bonus checkpoint 01-Outlet Uji" });
      await expect(dapat).toBeChecked();
      await expect(bonus).toBeChecked();
      await dapat.click();
      await expect(dapat).not.toBeChecked();
      await expect(bonus).not.toBeChecked();
      await expect(bonus).toBeDisabled();
      await expect(page.getByRole("combobox", { name: "Aplikasi 01-Outlet Uji" })).toHaveCount(0);
      await bukti(page, info, "berkah-atur");
      await page.getByRole("button", { name: "Simpan", exact: true }).click();
      await expect(page.getByText("Pengaturan Seblak Berkah tersimpan.", { exact: true })).toHaveCount(1);
      expect(simpan[0].p_outlet.find((o) => o.id === "01")).toMatchObject({ dapat: false, bonus: false });

      await pilihBulan(page, "Januari 2027");
      await expect(page.getByText(/Disalin dari Desember 2026/)).toBeVisible();
      const nominal = page.getByRole("textbox", { name: "Nominal per voucher" });
      const satuVoucher = page.getByRole("radio", { name: "1 voucher", exact: true });
      await satuVoucher.click();
      await expect(satuVoucher).toBeChecked();
      await expect(page.getByText("Jumat ke-2", { exact: true })).toBeVisible();
      await expect(page.getByText("Jumat ke-2 dan ke-4", { exact: true })).toHaveCount(0);
      await bukti(page, info, "berkah-atur-depan");
      await nominal.fill("25000");
      await page.getByRole("button", { name: "Simpan", exact: true }).click();
      await expect(page.getByText("Pengaturan Seblak Berkah tersimpan.", { exact: true })).toHaveCount(1);
      expect(simpan[1]).toMatchObject({ p_bulan: depan, p_nominal: 25_000, p_jumlah_voucher: 1 });
      expect(simpan[1]).not.toHaveProperty("p_jumat1");
      expect(simpan[1]).not.toHaveProperty("p_jumat2");
      await pilihBulan(page, "Desember 2026");
      await expect(nominal).toHaveValue("Rp20.000");
      await pilihBulan(page, "Januari 2027");
      await expect(nominal).toHaveValue("Rp25.000");
      await expect(page.getByText("Jumat ke-2", { exact: true })).toBeVisible();
    });
  }

  test("bulan pertama menunggu pengaturan Outlet meski dua tanggal voucher lewat", async ({ page }, info) => {
    const { aktif } = contoh();
    const kosong: DataBerkah = {
      ...aktif, hari: "2026-12-30", outlet_diatur: false, hasil: [],
      outlet: aktif.outlet.map((o) => ({ ...o, dapat: false, bonus: false, aplikasi: null })),
    };
    await page.route("**/rest/v1/rpc/hrd_berkah_baca", (r) => r.fulfill({ json: kosong }));
    const simpan: { p_outlet: OutletBerkah[] }[] = [];
    await page.route("**/rest/v1/rpc/hrd_berkah_simpan_kuota", (r) => {
      simpan.push(r.request().postDataJSON());
      kosong.outlet_diatur = true;
      return r.fulfill({ status: 204 });
    });
    await page.goto(alamat);
    await expect(page.getByText("Outlet untuk Seblak Berkah bulan ini belum diatur.")).toBeVisible();
    await expect(page.getByRole("table").getByText("Karyawan Uji A", { exact: true })).toHaveCount(0);
    await bukti(page, info, "berkah-belum-diatur");
    await page.getByRole("button", { name: "Pengaturan", exact: true }).click();
    await expect(page.getByText("Simpan pengaturan Outlet untuk mulai menghitung kelayakan voucher.")).toBeVisible();
    await expect(page.getByRole("switch", { name: "Dapat Seblak Berkah 01-Outlet Uji" })).toBeEnabled();
    await bukti(page, info, "berkah-pengaturan-pertama");
    await page.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(page.getByText("Pengaturan Seblak Berkah tersimpan.", { exact: true })).toHaveCount(1);
    expect(simpan[0].p_outlet.map((o) => o.dapat)).toEqual([false, false]);
    await page.getByRole("link", { name: "Kembali ke Seblak Berkah", exact: true }).click();
    await expect(page.getByText("Outlet untuk Seblak Berkah bulan ini belum diatur.")).toHaveCount(0);
  });

  test("riwayat memajang audit dan mengunci saklar Outlet", async ({ page }, info) => {
    await pasangData(page);
    await page.goto(alamat);
    await pilihBulan(page, "November 2026");
    const tabel = page.getByRole("table", { name: "Riwayat penerima" });
    await expect(tabel.getByText("Sudah dibayar")).toBeVisible();
    await expect(tabel.getByText(/Izin sudah dicek/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Pengaturan", exact: true })).toHaveCount(0);
    await bukti(page, info, "berkah-riwayat");

    const filter = page.getByRole("toolbar", { name: /Pencarian dan filter/ });
    const tab = page.getByRole("tab", { name: "Status outlet" });
    await tab.click();
    await expect(filter.getByRole("button", { name: "Filter Outlet" })).toBeVisible();
    await expect(filter.getByRole("button", { name: "Filter Status" })).toHaveCount(0);
    await expect(filter.getByRole("searchbox")).toHaveCount(0);
    await expect(page.getByRole("switch", { name: "Dapat Seblak Berkah 01-Outlet Uji" })).toBeDisabled();
    await expect(page.getByRole("switch", { name: "Bonus checkpoint 01-Outlet Uji" })).toBeDisabled();
    expect((await filter.boundingBox())!.y).toBeLessThan((await tab.boundingBox())!.y);
    await bukti(page, info, "berkah-riwayat-outlet");
  });
});

test.describe("P88 Owner", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
  test("mengonfirmasi dan membatalkan alpa dengan alasan", async ({ page }) => {
    const { koreksi } = await pasangData(page, true);
    await page.goto(alamat);
    await page.getByRole("button", { name: "Periksa alpa Karyawan Uji A", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("combobox", { name: "Keputusan alpa" }).click();
    await page.getByRole("option", { name: "Konfirmasi alpa", exact: true }).click();
    const konfirmasi = dialog.getByRole("button", { name: "Konfirmasi alpa", exact: true });
    await expect(konfirmasi).toBeDisabled();
    await dialog.getByRole("textbox", { name: "Alasan (wajib)" }).fill("Absen uji sudah diperiksa");
    await konfirmasi.click();
    await expect(page.getByText("Alpa dikonfirmasi.", { exact: true })).toHaveCount(1);
    await page.getByRole("button", { name: "Batalkan alpa Karyawan Uji A", exact: true }).click();
    await expect(dialog.getByRole("combobox", { name: "Keputusan alpa" })).toHaveCount(0);
    const batalkan = dialog.getByRole("button", { name: "Batalkan alpa", exact: true });
    await expect(batalkan).toBeDisabled();
    await dialog.getByRole("textbox", { name: "Alasan (wajib)" }).fill("Izin uji sudah diperiksa");
    await batalkan.click();
    await expect(page.getByText("Alpa dibatalkan.", { exact: true })).toHaveCount(1);

    const data = { p_bulan: bulan, p_karyawan: "P56-UJI-A", p_tanggal: "2026-11-29" };
    expect(koreksi).toEqual([
      { ...data, p_tindakan: "konfirmasi", p_alasan: "Absen uji sudah diperiksa" },
      { ...data, p_tindakan: "batalkan", p_alasan: "Izin uji sudah diperiksa" },
    ]);
  });
});

for (const peran of ["owner", "manager", "finance"] as const) {
  test.describe(peran, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await storagePeran(peran === "finance" ? "manager" : peran)) });
    test("membuka menu, mengubah pengaturan dan mencatat review", async ({ page }, info) => {
      if (peran === "finance") await page.route("**/rest/v1/rpc/peran_saya", (r) => r.fulfill({ json: "finance" }));
      const { simpan, review } = await pasangData(page);
      await page.goto(alamat);
      await expect(page.getByRole("heading", { name: "Seblak Berkah" })).toBeVisible();
      const toggle = page.getByRole("button", { name: "Buka atau tutup menu", exact: true });
      if (await toggle.getAttribute("aria-expanded") === "false") await toggle.click();
      const menu = page.getByRole("navigation", { name: "Menu Head Office", exact: true });
      const finance = menu.getByRole("button", { name: "Finance", exact: true });
      if (await finance.getAttribute("aria-expanded") === "false") await finance.click();
      await expect(menu.getByRole("link", { name: "Seblak Berkah", exact: true })).toHaveAttribute("href", alamat);
      if (page.viewportSize()!.width < 768) await page.keyboard.press("Escape");
      else if (await toggle.getAttribute("aria-expanded") === "true") await toggle.click();

      const koreksiAlpa = page.getByRole("button", { name: "Batalkan alpa Karyawan Uji A" });
      if (peran === "owner") await expect(koreksiAlpa).toBeVisible();
      else await expect(koreksiAlpa).toHaveCount(0);
      if (peran === "finance") await bukti(page, info, "berkah-finance");
      await page.getByRole("button", { name: "Catat review Karyawan Uji C" }).click();
      const dialog = page.getByRole("dialog");
      await dialog.getByRole("combobox", { name: "Review voucher" }).click();
      await page.getByRole("option", { name: "Sudah", exact: true }).click();
      await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
      expect(review).toEqual([{ p_id: 3, p_status: "Sudah" }]);
      await expect(page.getByText("Review voucher tersimpan.", { exact: true })).toHaveCount(1);

      await page.getByRole("button", { name: "Pengaturan", exact: true }).click();
      await page.getByRole("textbox", { name: "Nominal per voucher" }).fill("22000");
      await page.getByRole("button", { name: "Simpan", exact: true }).click();
      await expect(page.getByText("Pengaturan Seblak Berkah tersimpan.", { exact: true })).toHaveCount(1);
      expect(simpan[0]).toMatchObject({ p_bulan: bulan, p_nominal: 22_000 });
    });
  });
}

test.describe("Tata letak daftar", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });
  test("tepi daftar dan kaki pagination mengikuti Supplier", async ({ page, context }) => {
    const daftar = contoh().aktif;
    daftar.hasil = Array.from({ length: 26 }, (_, i) => ({
      ...daftar.hasil[0], karyawan_id: "P56-TABEL-" + i, nama: "Karyawan Uji " + i,
    }));
    await page.route("**/rest/v1/rpc/hrd_berkah_baca", (r) => r.fulfill({ json: daftar }));
    const supplier = await context.newPage();
    await contohPagination(supplier, "supplier");
    await Promise.all([page.goto(alamat), supplier.goto("/central-kitchen/supplier/")]);

    async function ukur(layar: Page) {
      const utama = layar.getByRole("main");
      const judul = utama.getByRole("heading", { level: 1 });
      const cari = utama.getByRole("searchbox");
      const tabel = utama.getByRole("table");
      const paging = utama.getByRole("navigation", { name: "Pagination tabel" });
      await expect(paging).toBeVisible();
      const posisi = await Promise.all([judul, cari, tabel].map((el) => el.boundingBox()));
      const [kepala, kotakCari, kotakTabel] = posisi;
      expect(Math.abs(kepala!.x - kotakTabel!.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(kotakCari!.x - kotakTabel!.x)).toBeLessThanOrEqual(2);
      const kaki = await paging.evaluate((el) => {
        let wadah = el.parentElement;
        while (wadah && getComputedStyle(wadah).overflowY !== "auto") wadah = wadah.parentElement;
        if (!wadah) throw new Error("Wadah gulir daftar tidak ditemukan.");
        return wadah.getBoundingClientRect().top + wadah.scrollHeight - wadah.scrollTop - el.getBoundingClientRect().bottom;
      });
      return { lebarCari: kotakCari!.width, kaki };
    }

    const [berkah, acuan] = await Promise.all([ukur(page), ukur(supplier)]);
    expect(Math.abs(berkah.lebarCari - acuan.lebarCari)).toBeLessThanOrEqual(2);
    expect(Math.abs(berkah.kaki - acuan.kaki)).toBeLessThanOrEqual(2);
  });
});
