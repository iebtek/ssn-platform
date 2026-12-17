import { expect, test, type Page, type Route } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const awal = "/head-office/transfer-karyawan/?bulan=2025-02";
const tujuan = { bank: "Bank Contoh", akhir: "9000", lengkap: true, akun: "Akun Uji" };
const pegawai = Array.from({ length: 27 }, (_, i) => ({
  id: "P57-" + i, nama: "Karyawan Uji " + String(i + 1).padStart(2, "0"), jabatan: "Staff",
  outlet_id: i === 0 ? "01" : "02", outlet: i === 0 ? "Outlet 01" : "Outlet 02",
  nominal: { tf1: 100000, tf2: 50000 }, hasil: null, riwayatTransfer: false,
}));
const pembayaran = {
  id: "p57-uji", karyawan_id: "P57-0", jenis: "tf2", voucher_id: null,
  nominal: 50000, tanggal: "2025-02-05", biaya_admin: 2500, batal: false,
  nomor: "TK-UJI", wallet_bayar: "wallet-uji", akun: "Akun Uji", akun_id: "uji",
  kategori_id: "kategori-uji", status_wallet: "gagal", pesan_wallet: "Wallet belum selesai.",
  bukti: "bukti-uji.pdf",
};
const shift = { ...tujuan, id: "shift-uji", nama: "Freelance Uji", jabatan: "Freelance",
  outlet_id: "02", outlet: "Outlet 02", mulai: "2025-02-02T08:00:00Z", nominal: 35000, dibayar_pada: null };
const kompensasi = { ...tujuan, id: "kompensasi-uji", nomor: "KP-UJI", nama: "Penyelia Uji", jabatan: "SPV",
  outlet_id: "01", outlet: "Outlet 01", mulai: "2025-02-04", nominal: 40000, dibayar_pada: null, pemulihan: [] };
const voucher = [
  { id: 1, karyawan_id: "P57-0", voucher: 1, nama: pegawai[0].nama, jabatan: "Staff",
    outlet: "Outlet 01", outlet_id: "01", nominal: 20000, ...tujuan, dibayar_pada: null },
  { id: 2, karyawan_id: "P57-1", voucher: 2, nama: pegawai[1].nama, jabatan: "Staff",
    outlet: "Outlet 02", outlet_id: "02", nominal: 20000, ...tujuan,
    lengkap: false, akhir: null, dibayar_pada: null },
];

async function fixture(page: Page) {
  await page.route("**/functions/v1/periode-gaji", (r) => r.fulfill({ json: {
    bulan: "2025-02-01", orang: pegawai, bayar: [{ karyawan_id: "P57-0", tahap: 2, status: "dibayar" }],
  } }));
  await page.route("**/rest/v1/rpc/hrd_p57_baca", (r) => r.fulfill({ json: {
    rekening: pegawai.map(({ id }) => ({ id, ...tujuan })), voucher, freelance: [shift], transfer: [pembayaran],
  } }));
  await page.route("**/rest/v1/rpc/hrd_p57_kompensasi", (r) => r.fulfill({ json: [kompensasi] }));
  await page.route("**/rest/v1/rpc/hrd_m2_daftar", (r) => {
    expect(r.request().postDataJSON().data).toEqual({ lingkup: "finance", id: kompensasi.id });
    return r.fulfill({ json: [{ ...kompensasi, jenis: "kompensasi", rincian: "tidak_hadir", status: "Disetujui",
      tanggal: kompensasi.mulai, alasan: "Alasan pengajuan uji", nama_absen: "Staf Uji", nama_penerima: kompensasi.nama,
      bukti: ["ajuan/bukti-uji.jpg"], bukti_tf: null }] });
  });
}

async function fixtureP119(page: Page) {
  const kini = {
    id: "P119-kini", nama: "Karyawan Uji P119", jabatan: "Staff", outlet_id: "01", outlet: "Outlet 01",
    nominal: { tf1: 100000, tf2: 0 }, hasil: null, riwayatTransfer: false,
  };
  const zero = { ...tujuan, id: "P119-zero", nama: "Freelance Nol", jabatan: "Freelance", outlet_id: "02", outlet: "Outlet 02",
    mulai: "2025-03-02T08:00:00Z", nominal: 0, dibayar_pada: null };
  const positive = { ...zero, id: "P119-positive", nama: "Freelance Positif", nominal: 35000 };
  await page.route("**/functions/v1/periode-gaji", (r) => {
    const bulan = r.request().postDataJSON().bulan;
    if (bulan === "2025-02-01") return r.fulfill({ json: {
      bulan, orang: [
        { ...kini, id: "P119-lalu-1", nominal: { tf1: 100000, tf2: 0 } },
        { ...kini, id: "P119-lalu-2", nominal: { tf1: 0, tf2: 50000 } },
      ], bayar: [{ karyawan_id: "P119-lalu-1", tahap: 1, status: "menunggu" },
        { karyawan_id: "P119-lalu-2", tahap: 2, status: "dibayar" }],
    } });
    return r.fulfill({ json: { bulan, orang: [kini], bayar: [] } });
  });
  await page.route("**/rest/v1/rpc/hrd_p57_baca", (r) => r.fulfill({ json: {
    rekening: [{ id: kini.id, ...tujuan }], voucher: [], freelance: [zero, positive], transfer: [],
  } }));
  await page.route("**/rest/v1/rpc/hrd_p57_kompensasi", (r) => r.fulfill({ json: [] }));
  await page.route("**/rest/v1/rpc/fin_ringkasan_wallet", (r) => r.fulfill({ json: { menunggu: 0, terputus_pada: null } }));
  return { zero, positive };
}

async function gambar(page: Page, layar: string) {
  if (!process.env.P57_GAMBAR) return;
  await page.screenshot({ path: process.env.P57_GAMBAR + "/" + layar + "-" + page.viewportSize()?.width + ".png",
    animations: "disabled" });
}

test("P57 lima tab memakai tabel, filter dan menu bersama", async ({ page }) => {
  await fixture(page);
  await page.goto(awal + "&tahap=1");
  const tabel = page.getByRole("table", { name: "Pembayaran karyawan" });
  const filter = page.getByRole("toolbar", { name: "Pencarian dan filter Pembayaran karyawan" });
  const cari = filter.getByRole("searchbox", { name: "Cari nama" });
  await expect(tabel.getByText(pegawai[0].nama)).toBeVisible();
  await expect(page.getByRole("tab", { name: "Gaji TF 1 27" })).toHaveAttribute("aria-selected", "true");
  await expect(tabel.getByRole("columnheader", { name: "Akun Wallet" })).toHaveCount(0);
  const urutan = await tabel.getByRole("columnheader").allTextContents();
  expect(urutan.slice(0, 2)).toEqual(["Nama", "Status bayar"]);
  expect(urutan.at(-1)).toBe("Aksi");
  await expect(page.getByRole("navigation", { name: "Pagination tabel" })).toBeVisible();
  const muat = await page.evaluate(() => ({ layar: window.innerWidth, halaman: document.documentElement.scrollWidth }));
  expect(muat.halaman).toBeLessThanOrEqual(muat.layar);
  if (page.viewportSize()!.width === 360) {
    expect(await tabel.evaluate((el) => {
      const kotak = el.closest<HTMLElement>('[data-slot="table-container"]')!;
      return kotak.scrollWidth > kotak.clientWidth && getComputedStyle(el.querySelector("th")!).position === "sticky";
    })).toBe(true);
  }
  await gambar(page, "transfer-tf1");

  await cari.fill("01");
  await expect(page.getByRole("tab", { name: "Gaji TF 1 1" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Pagination tabel" })).toHaveCount(0);
  await expect(tabel.getByText(pegawai[1].nama)).toHaveCount(0);
  await gambar(page, "transfer-saring");
  await filter.getByRole("button", { name: "Kolom", exact: true }).click();
  await gambar(page, "transfer-kolom");
  await page.keyboard.press("Escape");

  await page.getByRole("tab", { name: /Gaji TF 2/ }).click();
  await expect(tabel.getByText("Sudah dibayar")).toBeVisible();
  await expect(page.getByText("Total biaya admin").getByText(/2\.500/)).toBeVisible();
  await expect(filter.getByRole("button", { name: "Filter Voucher" })).toHaveCount(0);
  await cari.clear();
  await gambar(page, "transfer");
  const menu = tabel.getByRole("button", { name: "Aksi " + pegawai[0].nama });
  await menu.click();
  await expect(page.getByRole("menuitem", { name: "Coba lagi catat Wallet" })).toBeVisible();
  await gambar(page, "transfer-menu");
  await page.getByRole("menuitem", { name: "Ganti bukti" }).click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Ganti bukti" })).toBeVisible();
  await gambar(page, "transfer-ganti");
  await page.getByRole("button", { name: "Batal", exact: true }).click();
  await menu.click();
  await page.getByRole("menuitem", { name: "Batalkan transfer" }).click();
  await expect(page.getByRole("button", { name: "Batalkan", exact: true })).toBeDisabled();
  await gambar(page, "transfer-batal");
  await page.getByRole("button", { name: "Batal", exact: true }).click();

  await page.getByRole("tab", { name: /Seblak Berkah/ }).click();
  await expect(filter.getByRole("button", { name: "Filter Voucher" })).toBeVisible();
  const kosong = tabel.getByRole("row").filter({ hasText: pegawai[1].nama });
  await expect(kosong.getByText("Rekening kosong")).toBeVisible();
  await expect(kosong.getByRole("button", { name: /^Aksi / })).toHaveCount(0);
  await gambar(page, "transfer-berkah");
  await tabel.getByRole("button", { name: "Aksi " + pegawai[0].nama }).click();
  await page.getByRole("menuitem", { name: "Bayar" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Bayar" })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Simpan" })).toBeDisabled();
  await gambar(page, "transfer-unggah");

  await dialog.getByRole("button", { name: "Batal", exact: true }).click();
  await page.getByRole("tab", { name: /Freelance/ }).click();
  await expect(tabel.getByText(shift.nama, { exact: true })).toBeVisible();
  await expect(tabel.getByText(/Outlet 02/)).toBeVisible();
  await gambar(page, "transfer-fl");
  await page.getByRole("tab", { name: /Kompensasi/ }).click();
  const tabelKomp = page.getByRole("table", { name: "Kompensasi", exact: true });
  await expect(tabelKomp.getByText("KP-UJI", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Aksi KP-UJI" })).toBeVisible();
  await page.getByRole("button", { name: "Aksi KP-UJI" }).click();
  await page.getByRole("menuitem", { name: "Lihat detail pengajuan", exact: true }).click();
  const detail = page.getByRole("dialog", { name: "Kompensasi" });
  await expect(detail.getByText("Alasan pengajuan uji", { exact: true })).toBeVisible();
  await expect(detail.getByText(/Kompensasi ·/)).toBeVisible();
  await expect(detail.getByText("Yang tidak masuk · Staf Uji", { exact: true })).toBeVisible();
  await expect(detail.getByText("Penerima · " + kompensasi.nama, { exact: true })).toBeVisible();
  await expect(detail.getByRole("button", { name: "Lihat bukti 1", exact: true })).toBeVisible();
  await gambar(page, "transfer-detail-komp");
  await detail.getByRole("button", { name: "Tutup", exact: true }).click();
  await page.getByRole("tab", { name: /Gaji TF 1/ }).click();
  await expect(tabel.getByText(pegawai[0].nama)).toBeVisible();
  const judulTransfer = await page.getByRole("heading", { name: "Pembayaran karyawan", exact: true }).boundingBox();
  const cariTransfer = await cari.boundingBox();
  const tepiTransfer = await tabel.boundingBox();
  await page.goto("/central-kitchen/supplier/");
  const utama = page.getByRole("main");
  const judulSupplier = utama.getByRole("heading", { level: 1 });
  const filterSupplier = utama.getByRole("toolbar", { name: /Pencarian dan filter/ });
  const cariSupplier = filterSupplier.getByRole("textbox", { name: /^Cari/ }).or(filterSupplier.getByRole("searchbox", { name: /^Cari/ }));
  await expect(cariSupplier).toBeVisible();
  const kotakSupplier = await cariSupplier.boundingBox();
  expect(Math.abs(cariTransfer!.width - kotakSupplier!.width)).toBeLessThanOrEqual(2);
  expect(Math.abs(judulTransfer!.x - (await judulSupplier.boundingBox())!.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(tepiTransfer!.x - (await utama.getByRole("table").boundingBox())!.x)).toBeLessThanOrEqual(2);
});

test("P119 bulan berjalan, banner tagihan lama dan Freelance Rp0", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2025-03-15T06:00:00Z"));
  const data = await fixtureP119(page);
  await page.goto("/head-office/transfer-karyawan/?tab=tf1");
  await expect(page.getByText("1 tagihan gaji bulan lalu belum dibayar", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Lihat Februari 2025", exact: true }).click();
  await expect(page).toHaveURL(/bulan=2025-02&tab=tf1&status=belum_dibayar/);
  await expect(page.getByRole("button", { name: "Filter Status bayar 1", exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "Pembayaran karyawan" }).getByText("Karyawan Uji P119", { exact: true })).toHaveCount(0);

  await page.goto("/head-office/transfer-karyawan/?tab=freelance");
  const nol = page.getByRole("row").filter({ hasText: data.zero.nama });
  await expect(nol.getByRole("button", { name: "Bayar " + data.zero.nama, exact: true })).toBeDisabled();
  await expect(nol.getByText("Nominal Rp0", { exact: true })).toBeVisible();
  const positif = page.getByRole("row").filter({ hasText: data.positive.nama });
  await positif.getByRole("button", { name: "Aksi " + data.positive.nama, exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Bayar", exact: true })).toBeVisible();
});

for (const kasus of [
  { tab: "tf1", label: "Gaji", aksi: pegawai[0].nama, nominal: 100000, simpan: "**/functions/v1/wallet-kirim" },
  { tab: "freelance", label: "Freelance", aksi: shift.nama, nominal: shift.nominal, simpan: "**/rest/v1/rpc/hrd_p57_bayar_freelance" },
  { tab: "seblak_berkah", label: "Voucher", aksi: pegawai[0].nama, nominal: 20000, simpan: "**/rest/v1/rpc/hrd_p57_bayar_voucher" },
  { tab: "kompensasi", label: "Kompensasi", aksi: kompensasi.nomor, nominal: kompensasi.nominal, simpan: "**/rest/v1/rpc/hrd_m2_transfer" },
]) {
  test("P57 " + kasus.label + " pulih setelah respons simpan dan ganti bukti terputus", async ({ page }, info) => {
    const komp = kasus.tab === "kompensasi";
    const gaji = kasus.tab === "tf1";
    const jenis = kasus.tab;
    const pesan = "Pembayaran sudah tersimpan dengan isian berbeda. Buka Ganti bukti untuk mengubahnya.";
    type Kiriman = { id: string; bukti: string; tanggal: string; biaya_admin: number; nominal_tampil: number; versi_bukti?: string };
    let terbayar: Kiriman | undefined;
    let pengganti: Kiriman | undefined;
    let unggahan = 0;
    const diterima: Kiriman[] = [];
    const lookupKompensasi: string[] = [];
    if (komp) await page.clock.setFixedTime(new Date("2025-02-05T06:00:00Z"));

    async function catat(r: Route, ganti: boolean) {
      const body = r.request().postDataJSON();
      const kirim: Kiriman = body.data ?? body;
      const lama = ganti ? pengganti : terbayar;
      diterima.push(kirim);
      if (!lama) {
        if (ganti) {
          expect(kirim.versi_bukti).toBe(terbayar?.bukti);
          pengganti = kirim;
        } else terbayar = kirim;
        await r.abort("connectionreset");
      } else if (JSON.stringify(lama) === JSON.stringify(kirim)) {
        await r.fulfill({ json: gaji && !ganti ? lama.id : null });
      } else {
        const tersimpan = { tanggal: lama.tanggal, biaya_admin: lama.biaya_admin };
        await r.fulfill({ status: gaji && !ganti ? 409 : 400,
          json: gaji && !ganti ? { pesan, tersimpan } : { code: "P0001", message: pesan,
            hint: "P57_SUDAH_TERSIMPAN", details: JSON.stringify(tersimpan) } });
      }
    }

    await page.route(kasus.simpan, (r) => catat(r, false));
    await page.route("**/rest/v1/rpc/" + (komp ? "hrd_p57_ganti_bukti_kompensasi" : "hrd_p57_ganti_bukti"),
      (r) => catat(r, true));
    await page.route("**/storage/v1/object/" + (komp ? "hrd-bukti-pengajuan" : "hrd-bukti-transfer") + "/**", (r) => {
      unggahan++;
      return r.fulfill({ json: { Key: "bukti-uji" } });
    });
    await page.route("**/functions/v1/periode-gaji", (r) => r.fulfill({ json: {
      bulan: "2025-02-01", orang: [pegawai[0]], bayar: [],
    } }));
    await page.route("**/rest/v1/rpc/hrd_p57_baca", (r) => {
      const p = pengganti ?? terbayar;
      return r.fulfill({ json: {
        rekening: [{ id: pegawai[0].id, ...tujuan }], voucher, freelance: [shift],
        transfer: p && !komp ? [{ ...pembayaran, ...p, jenis, nominal: kasus.nominal,
          voucher_id: jenis === "seblak_berkah" ? 1 : null, shift_id: jenis === "freelance" ? shift.id : null }] : [],
      } });
    });
    await page.route("**/rest/v1/rpc/hrd_p57_kompensasi", (r) => {
      if (!komp) return r.fulfill({ json: [] });
      const { id, bulan } = r.request().postDataJSON().data;
      const p = pengganti ?? terbayar;
      if (id) {
        lookupKompensasi.push(id);
        if (id !== kompensasi.id || !p) return r.fulfill({ json: [] });
      } else if (p && !p.tanggal.startsWith(bulan.slice(0, 7))) {
        return r.fulfill({ json: [] });
      }
      return r.fulfill({ json: [{ ...kompensasi, mulai: "2025-01-04", ...(p ? {
        dibayar_pada: p.tanggal + "T06:00:00Z", bukti: p.bukti, biaya_admin: p.biaya_admin,
        nomor_bayar: kompensasi.nomor, wallet_bayar: "komp-wallet-uji", status_wallet: "tercatat",
      } : {}) }] });
    });

    await page.goto(awal + "&tab=" + jenis);
    const row = page.getByRole("row").filter({ has: page.getByRole("button", { name: "Aksi " + kasus.aksi, exact: true }) });
    const menu = row.getByRole("button", { name: "Aksi " + kasus.aksi, exact: true });
    await menu.click();
    await page.getByRole("menuitem", { name: "Bayar", exact: true }).click();
    const dialog = page.getByRole("dialog");
    const simpan = dialog.getByRole("button", { name: "Simpan", exact: true });
    async function berkas(nama: string) {
      await dialog.getByLabel("Berkas bukti").setInputFiles({
        name: nama + ".pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\nBukti uji"),
      });
    }
    await berkas("awal");
    await simpan.click();
    await expect(simpan).toBeEnabled();
    expect(diterima).toHaveLength(1);
    expect(diterima[0].nominal_tampil).toBe(kasus.nominal);
    await simpan.click();
    await expect(dialog).toHaveCount(0);
    expect(diterima[1]).toEqual(diterima[0]);
    expect(unggahan).toBe(1);

    await menu.click();
    await page.getByRole("menuitem", { name: "Ganti bukti", exact: true }).click();
    if (komp) {
      await dialog.getByLabel("Tanggal TF").click();
      await page.getByRole("button", { name: "Bulan berikutnya" }).click();
      await page.getByRole("button", { name: "5 Maret 2025", exact: true }).click();
    }
    await berkas("pengganti");
    const biaya = dialog.getByLabel("Biaya admin", { exact: true });
    await biaya.fill("2500");
    await simpan.click();
    await expect(simpan).toBeEnabled();
    expect(diterima).toHaveLength(3);
    expect(diterima[2].versi_bukti).toBe(diterima[0].bukti);
    await biaya.fill("6500");
    await simpan.click();
    await expect(dialog.getByText(/Tanggal TF tersimpan.*Biaya admin Rp2\.500/)).toBeVisible();
    expect(diterima[3]).toEqual({ ...diterima[2], biaya_admin: 6500 });
    expect(unggahan).toBe(2);
    if (komp && info.project.name.startsWith("chromium")) await gambar(page, "transfer-konflik-bukti");
    await dialog.getByRole("button", { name: "Buka Ganti bukti", exact: true }).click();
    await expect(dialog.getByLabel("Biaya admin", { exact: true })).toHaveValue(/2[.]?500/);
    await expect(simpan).toBeDisabled();
    if (komp) {
      expect(diterima[2].tanggal).toBe("2025-03-05");
      expect(lookupKompensasi).toEqual([kompensasi.id]);
      await expect(dialog.getByLabel("Tanggal TF")).toHaveText("5 Mar 2025");
    }
    expect(diterima).toHaveLength(4);
  });
}
