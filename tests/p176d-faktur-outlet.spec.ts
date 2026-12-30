import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const alamat = "/outlet/faktur-pembelian/";
const bukti = process.env.P176D_BUKTI === "1";
const satuan = [{ id: "d176-dus", nama: "dus", sku: null, faktor: 10, harga_luar: 9000, harga_ck: 12000, alasan_harga: null },
  { id: "d176-unit", nama: "kg", sku: null, faktor: 1, harga_luar: 1000, harga_ck: 1500, alasan_harga: null }];
const bahan = [{ id: "d176-bahan", nama: "Bahan Sintetis", sku: "D176-BHN", satuan }, { id: "d176-lain", nama: "Cabai Uji", sku: "D176-CBI", satuan: [satuan[1]] }];
const supplier = [{ id: "d176-supplier", nama: "Supplier Sintetis", status: "aktif" }];
const pilihan = [{ id: "02", nama: "Outlet Uji", status: "Buka", aktif: true }, { id: "03", nama: "Outlet Dua", status: "Buka", aktif: true }];
const foto = "02/u/nota.jpg";
const baris = { id: "b1", satuan_id: "d176-unit", po_baris_id: "d176-po-baris", bahan_id: "d176-bahan", nama: "Bahan Sintetis", sku: "D176-BHN", satuan: "kg",
  satuan_dasar: "kg", konversi: 1, qty: 2, harga_awal: 1000, harga_po: 850, harga_satuan: 1000, subtotal: 2000, alasan_harga: null };
const draf = { id: "d176-faktur", outlet_id: "02", outlet_nama: "Outlet Uji", nomor: "FP-02-2612-001", tanggal: "2026-12-28", po_id: null, nomor_po: null,
  supplier_id: "d176-supplier", supplier_nama: "Supplier Sintetis", nomor_nota: "NT-77", alasan_tanpa_nota: null, status: "Draf", cek: null, total: 2000,
  barang: ["Bahan Sintetis"], revisi: 1, foto: [foto], catatan: "", baris: [{ ...baris, po_baris_id: null, harga_po: null }], riwayat: [], boleh_cek: false,
  alasan_cek: null, kecocokan: null, mulai_baca: null, pencatat: "Purchasing Uji", pengambilan: null };
const diterima = { ...draf, status: "Diterima", cek: "Perlu cek harga", boleh_cek: true, po_id: "d176-po", nomor_po: "PO-02-2612-001", baris: [baris],
  kecocokan: [{ id: "b1", jumlahNota: 2, hargaNota: 1100 }], pengambilan: { tanggal: "2026-12-29", status: "Menunggu", tujuan: "Outlet Uji" } };
const perluCek = { id: draf.id, nomor: draf.nomor, tanggal: draf.tanggal, supplier_nama: draf.supplier_nama, outlet_id: "02", umur_hari: 1, beda: "Harga", selisih: 500 };
const po = (n: number, lain: object) => ({ id: "d176-po" + (n || ""), nomor: "PO-02-2612-00" + (n + 1), tanggal: "2026-12-27", supplier_nama: "Supplier Sintetis",
  outlet_id: "02", status: "Menunggu", umur_hari: 1, barang_diterima: 0, barang_total: 2, jumlah_barang: 2, barang_tersisa: 2, faktur_draf_id: null, ...lain });
const daftarPO = [po(0, {}), po(1, { umur_hari: 30, status: "Diproses", barang_tersisa: 1 })];
const opsiPo = { id: "d176-po", nomor: "PO-02-2612-001", outlet_id: "02", supplier_id: "d176-supplier", sumber: "supplier_luar", faktur_draf_id: null,
  baris: [{ po_baris_id: "d176-po-baris", bahan_id: "d176-bahan", nama: "Bahan Sintetis", satuan: "kg", konversi: 1, harga_satuan: 850, sisa_dasar: 3 }] };
type Kiriman = Record<string, unknown>;

async function pasang(page: Page, dok: object = draf) {
  const kirim: Kiriman[] = [];
  const saringan: Kiriman[] = [];
  const data = (body: unknown) => (body as { data?: Kiriman } | null)?.data ?? {};
  await page.addInitScript(() => { localStorage.setItem("ssn-outlet-aktif", "02"); window.print = () => { (window as unknown as { dicetak: boolean }).dicetak = true; }; });
  const rpc = (nama: string, isi: (d: Kiriman) => unknown) => page.route("**/rest/v1/rpc/" + nama, (r) => r.fulfill({ json: isi(data(r.request().postDataJSON())) }));
  await rpc("outlet_daftar_faktur", (d) => { saringan.push(d); return { daftar: [dok], total: 1, status: { Draf: 1 }, perlu_cek: [perluCek] }; });
  await rpc("outlet_po_belum_difaktur", () => ({ baris: daftarPO }));
  await rpc("outlet_pilihan", () => ({ mode: "semua", outlet_id: null, pilihan }));
  await rpc("outlet_opsi_faktur", (d) => ({ outlet: pilihan, supplier, bahan, daftar_po: daftarPO, po: d.po_id ? opsiPo : null }));
  await rpc("outlet_detail_faktur", () => dok);
  await rpc("outlet_simpan_faktur", (d) => { kirim.push(d); return { id: draf.id, nomor: draf.nomor, status: d.final ? "Diterima" : "Draf", revisi: 2, cek: null }; });
  await rpc("outlet_aksi_faktur", (d) => { kirim.push(d); return { id: draf.id, status: "Diterima", revisi: 2, cek: "Harga sudah dicek" }; });
  const gambar = readFileSync("apps/web/public/brand/logo.png");
  await page.route("**/storage/v1/object/**", (r) => {
    const url = r.request().url();
    if (r.request().method() === "GET") return r.fulfill({ body: gambar, contentType: "image/png" });
    if (url.includes("/object/sign/")) {
      const paths = (r.request().postDataJSON() as { paths: string[] }).paths;
      return r.fulfill({ json: paths.map((path) => ({ path, signedURL: "/object/sign/outlet-nota/" + path + "?token=uji", error: null })) });
    }
    return r.fulfill({ json: { Key: "outlet-nota/uji", Id: "uji" } });
  });
  await page.route("**/functions/v1/nota-baca", (r) => r.fulfill({ json: {} }));
  return { kirim, saringan };
}
// Halaman menggulir di dalam kerangka, jadi layar ditinggikan supaya seluruh isinya ikut terpotret.
const potret = async (page: Page, nama: string, penuh = true) => {
  const layar = page.viewportSize()!;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(layar.width);
  if (!bukti) return;
  if (penuh) await page.setViewportSize({ width: layar.width, height: layar.width < 640 ? 2000 : 1500 });
  await page.screenshot({ path: "docs/modul/outlet/qa-screenshot/p176-d2/" + nama + "-" + layar.width + ".png" });
  if (penuh) await page.setViewportSize(layar);
};

async function buktiBug(page: Page, bagian: Locator, nama: string) {
  if (process.env.BUG91_BUKTI !== "1") return;
  for (const tema of ["terang", "gelap"]) {
    await page.locator("html").evaluate((el, gelap) => el.classList.toggle("dark", gelap), tema === "gelap");
    await bagian.screenshot({ animations: "disabled", path: `docs/modul/outlet/qa-screenshot/bug-91-93/${nama}-${page.viewportSize()!.width}-${tema}.png` });
  }
  await page.locator("html").evaluate((el) => el.classList.remove("dark"));
}

test.describe("Faktur Outlet", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("daftar: dua tab kartu, semua PO terbuka, saringan dan Reset, urutan kolom", async ({ page }) => {
    const { saringan } = await pasang(page);
    await page.goto(alamat);
    await expect(page.getByText("Penerimaan barang dari supplier")).toBeVisible();
    await expect(page.getByText("Semua PO terbuka").first()).toBeVisible();
    await page.locator('main button[aria-expanded="false"][aria-controls]').first().click();
    await expect(page.getByText("PO-02-2612-002").first()).toBeAttached();
    await expect(page.getByText("1 tersisa").first()).toBeAttached();
    const tabel = page.getByRole("table", { name: "Faktur Pembelian", exact: true });
    await expect(tabel.getByRole("columnheader")).toHaveText(["Nomor", "Tanggal", "Supplier", "Barang", "Total barang", "Total", "Pemeriksaan", "Status", "Aksi"].map((k) => new RegExp(k)));
    await potret(page, "daftar-po");
    await page.getByRole("tab", { name: /Cek harga|Perlu cek harga/ }).click();
    const lipat = page.locator('main button[aria-expanded="false"][aria-controls]');
    if (!await page.getByRole("table", { name: "Faktur perlu cek harga" }).or(page.getByText("+Rp500")).count()) await lipat.first().click();
    await expect(page.getByRole("table", { name: "Faktur perlu cek harga" }).or(page.getByText("+Rp500")).first()).toBeAttached();
    await page.getByRole("button", { name: "Tanpa nota", exact: true }).click();
    await expect.poll(() => saringan.at(-1)?.tanpa_nota).toBe(true);
    await potret(page, "daftar-cek");
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await expect.poll(() => saringan.at(-1)?.tanpa_nota).toBe(false);
    for (const nama of ["Supplier", "Pemeriksaan"]) await expect(page.getByRole("button", { name: new RegExp("^Filter " + nama) }).first()).toBeVisible();
  });

  test("formulir: Atur Barang, angka Indonesia, foto, ganti outlet, dan konfirmasi Final", async ({ page }) => {
    const { kirim } = await pasang(page);
    await page.goto(alamat);
    await page.getByRole("button", { name: "Buat dokumen", exact: true }).click();
    await expect(page.getByText("Nomor otomatis saat disimpan")).toBeVisible();
    await page.getByRole("button", { name: "Atur Barang" }).click();
    const dialog = page.getByRole("dialog", { name: "Atur Barang" });
    await expect(dialog.getByText("D176-BHN")).toBeVisible();
    await dialog.getByRole("checkbox", { name: "Pilih Bahan Sintetis" }).check();
    await expect(dialog.getByText("1 dipilih")).toBeVisible();
    await potret(page, "form-atur-barang", false);
    await dialog.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
    await expect(page.getByText("D176-BHN")).toBeVisible();
    await expect(page.getByText("1 dus = 10 kg")).toBeVisible();
    await page.getByLabel("Jumlah Bahan Sintetis").fill("1,5");
    await page.getByRole("combobox", { name: "Supplier", exact: true }).click();
    await page.getByRole("option", { name: "Supplier Sintetis", exact: true }).click();
    await page.getByLabel("Harga Bahan Sintetis").fill("1.000");
    await expect(page.getByText("Rp1.500").last()).toBeVisible();
    await page.getByRole("button", { name: "Simpan Final", exact: true }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveCount(1);
    await expect(page.locator("[data-bilah-aksi]").getByRole("alert")).toHaveText("Foto nota wajib saat Simpan Final.");
    await page.getByLabel("Pilih foto", { exact: true }).setInputFiles("apps/web/public/brand/logo.png");
    await expect(page.getByRole("button", { name: "Perbesar foto nota 1" })).toBeEnabled();
    await expect(page.getByLabel("Ganti", { exact: true })).toBeAttached();
    await expect(page.getByLabel("Kamera", { exact: true })).toBeAttached();
    await potret(page, "form-atas");
    if (bukti) await page.getByRole("button", { name: "Atur Barang" }).locator("xpath=ancestor::*[@data-slot='card'][1]")
      .screenshot({ path: "docs/modul/outlet/qa-screenshot/p176-d2/form-barang-" + page.viewportSize()!.width + ".png" });
    await page.getByRole("combobox", { name: "Outlet", exact: true }).click();
    await page.getByRole("option", { name: /Outlet Dua/ }).click();
    await expect(page.getByRole("dialog", { name: "Ganti outlet?" })).toBeVisible();
    await page.getByRole("button", { name: "Batal", exact: true }).last().click();
    await page.getByRole("button", { name: "Simpan Final", exact: true }).click();
    expect(kirim).toHaveLength(0);
    await page.getByRole("button", { name: "Ya, Simpan" }).click();
    await expect.poll(() => kirim.length).toBe(1);
    expect(kirim[0]).toMatchObject({ final: true, po_id: null, supplier_id: "d176-supplier" });
    expect((kirim[0].baris as Kiriman[])[0]).toMatchObject({ qty: "1.5", harga_satuan: "1000" });
    expect((kirim[0].foto as string[])[0]).toMatch(/^02\//);
  });

  test("alur PO memakai satuan dan harga PO, lalu dialog Hapus dari daftar", async ({ page }) => {
    const { kirim } = await pasang(page);
    await page.goto(alamat + "?po=d176-po");
    await expect(page.getByLabel("Harga Bahan Sintetis")).toHaveValue("850");
    await page.getByLabel("Jumlah Bahan Sintetis").fill("2");
    await page.getByRole("button", { name: "Simpan Draf", exact: true }).click();
    await expect.poll(() => kirim.length).toBe(1);
    expect((kirim[0].baris as Kiriman[])[0]).toMatchObject({ po_baris_id: "d176-po-baris", satuan_id: "d176-unit", konversi: 1, qty: "2", harga_satuan: "850" });
    await page.goto(alamat);
    await page.getByRole("button", { name: "Aksi " + draf.nomor }).click();
    await page.getByRole("menuitem", { name: "Hapus", exact: true }).click();
    await expect(page.getByRole("alertdialog")).toContainText(draf.nomor);
  });

  test("gagal simpan menampilkan satu galat di bilah, mempertahankan isian, dan retry memakai permintaan yang sama", async ({ page }) => {
    const { kirim } = await pasang(page);
    let percobaan = 0;
    const pesan = "Barang tidak tersedia atau melebihi sisa PO. Periksa jumlah dan satuan, atau catat tambahan lewat Faktur tanpa PO.";
    const permintaan: unknown[] = [];
    await page.route("**/rest/v1/rpc/outlet_simpan_faktur", (r) => {
      percobaan++;
      permintaan.push(r.request().postDataJSON().data.permintaan);
      if (percobaan === 1) return r.fulfill({ status: 500, json: { code: "P0001", message: pesan } });
      kirim.push(r.request().postDataJSON().data);
      return r.fulfill({ json: { id: draf.id, nomor: draf.nomor, status: "Draf", revisi: 2, cek: null } });
    });
    await page.goto(alamat + "?po=d176-po");
    await page.getByLabel("Jumlah Bahan Sintetis").fill("2");
    await page.getByRole("button", { name: "Simpan Draf", exact: true }).evaluate((tombol: HTMLButtonElement) => {
      tombol.click();
      tombol.click();
    });
    await expect(page.getByRole("main").getByRole("alert")).toHaveCount(1);
    const bilah = page.locator("[data-bilah-aksi]");
    const galat = bilah.getByRole("alert");
    await expect(galat).toHaveText(pesan);
    expect(percobaan).toBe(1);
    const kotak = (await galat.boundingBox())!;
    const total = (await bilah.getByText("Total Faktur").boundingBox())!;
    expect(kotak.y + kotak.height).toBeLessThanOrEqual(total.y);
    const aksi = (await bilah.locator("[data-tombol-bilah]").boundingBox())!;
    expect(kotak.x + kotak.width).toBeGreaterThanOrEqual(aksi.x + aksi.width - 1);
    await expect.poll(() => bilah.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await buktiBug(page, bilah, "galat-simpan");
    await expect(page.getByLabel("Jumlah Bahan Sintetis")).toHaveValue("2");
    await page.getByRole("button", { name: "Simpan Draf", exact: true }).click();
    await expect.poll(() => kirim.length).toBe(1);
    expect(permintaan).toHaveLength(2);
    expect(permintaan[0]).toBe(permintaan[1]);
  });

  test("detail: foto, pengambilan, tanpa tombol Kembali, lalu Pakai Harga PO tanpa alasan", async ({ page }) => {
    const { kirim } = await pasang(page, diterima);
    await page.goto(alamat + "?id=d176-faktur");
    await expect(page.getByRole("button", { name: "Perbesar foto nota 1" })).toBeEnabled();
    await expect(page.getByText("Pengambilan Logistik")).toBeVisible();
    await expect(page.getByRole("button", { name: "Kembali", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Cetak", exact: true })).toBeVisible();
    await potret(page, "detail");
    await page.getByRole("button", { name: "Cek harga", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Cek harga " + draf.nomor })).toBeAttached();
    await expect(page.getByRole("button", { name: "Perbesar foto nota 1" })).toBeEnabled();
    await expect(page.getByLabel("Penyesuaian Harga Satuan Bahan Sintetis").filter({ visible: true })).toHaveValue("1.100");
    await potret(page, "cek-harga");
    await page.getByLabel("Penyesuaian Harga Satuan Bahan Sintetis").filter({ visible: true }).fill("1.250");
    await page.getByRole("button", { name: "Pakai Penyesuaian Harga" }).click();
    await expect(page.getByText("Isi alasan jika harga berbeda dari nota.")).toBeVisible();
    expect(kirim).toHaveLength(0);
    // Di HP tombol sekunder berlebih bisa masuk menu; jalur keduanya memakai label yang sama.
    await page.getByRole("button", { name: "Pakai Harga PO" }).click();
    await expect.poll(() => kirim.length).toBe(1);
    expect(kirim[0]).toMatchObject({ aksi: "cek", pakai: "dasar" });
    expect(kirim[0]).not.toHaveProperty("alasan");
    expect(kirim[0]).not.toHaveProperty("harga");
  });

  test("progres baca dan banner Void", async ({ page }) => {
    await pasang(page, { ...diterima, cek: "Menunggu baca", boleh_cek: false, mulai_baca: new Date().toISOString() });
    await page.goto(alamat + "?id=d176-faktur");
    await expect(page.getByRole("region", { name: "Progres baca nota" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Cek harga", exact: true })).toBeVisible();
    await potret(page, "detail-progres");
    await page.route("**/rest/v1/rpc/outlet_detail_faktur", (r) => r.fulfill({ json: { ...diterima, status: "Void", riwayat: [{ aksi: "Void", alasan: "Salah catat", waktu: draf.tanggal, pelaku: null }] } }));
    await page.reload();
    await expect(page.getByText("Alasan Void · Salah catat")).toBeVisible();
    await expect(page.getByRole("button", { name: "Cetak", exact: true })).toHaveCount(0);
  });

  test("cetak lewat dialog A4 tanpa meninggalkan detail", async ({ page }) => {
    await pasang(page, { ...diterima, cek: "Harga sudah dicek", boleh_cek: false });
    await page.goto(alamat + "?id=d176-faktur");
    await expect(page.getByRole("button", { name: "Cek harga", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Cetak", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Cetak Faktur Pembelian" });
    await expect(dialog).toContainText("Cetak " + draf.nomor + " dalam ukuran A4?");
    await expect(dialog.getByRole("button", { name: "Ya, Lanjutkan" })).toBeEnabled();
    await potret(page, "cetak-dialog", false);
    await expect(page.locator(".fp-cetak")).toContainText("PO-02-2612-001");
    if (bukti && page.viewportSize()!.width === 1280) {
      await page.emulateMedia({ media: "print" });
      await page.screenshot({ path: "docs/modul/outlet/qa-screenshot/p176-d2/cetak-a4-1280.png", fullPage: true });
      await page.emulateMedia({ media: "screen" });
    }
    await dialog.getByRole("button", { name: "Ya, Lanjutkan" }).click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { dicetak?: boolean }).dicetak)).toBe(true);
    await expect(page).toHaveURL(/id=d176-faktur$/);
  });

  // PO dua baris, supaya satu baris bisa dibuang lalu dipilih lagi.
  const duaBaris = async (page: Page) => page.route("**/rest/v1/rpc/outlet_opsi_faktur", (r) => {
    const d = (r.request().postDataJSON() as { data: Kiriman }).data;
    return r.fulfill({ json: { outlet: pilihan, supplier, bahan, daftar_po: daftarPO, po: d.po_id ? { ...opsiPo, baris: [...opsiPo.baris,
      { po_baris_id: "d176-po-lain", bahan_id: "d176-lain", nama: "Cabai Uji", satuan: "kg", konversi: 1, harga_satuan: 700, sisa_dasar: 2 }] } : null } });
  });
  const pilihLagi = async (page: Page) => {
    await page.getByRole("button", { name: "Atur Barang" }).click();
    const dialog = page.getByRole("dialog", { name: "Atur Barang" });
    await dialog.getByRole("checkbox", { name: "Pilih Bahan Sintetis" }).check();
    await dialog.getByRole("button", { name: "Terapkan (2)", exact: true }).click();
  };
  const simpanDraf = async (page: Page, kirim: Kiriman[]) => {
    await page.getByLabel("Jumlah Bahan Sintetis").fill("1");
    await page.getByRole("button", { name: "Simpan Draf", exact: true }).click();
    await expect.poll(() => kirim.length).toBe(1);
    expect(kirim[0].outlet_id).toBe("02");
    expect((kirim[0].baris as Kiriman[]).find((b) => b.bahan_id === "d176-bahan"))
      .toMatchObject({ po_baris_id: "d176-po-baris", harga_satuan: "850" });
  };

  test("Buat Faktur dari kartu: outlet PO menang atas navbar, barang PO yang dipilih lagi tetap tertaut", async ({ page }) => {
    const { kirim } = await pasang(page);
    await duaBaris(page);
    await page.addInitScript(() => localStorage.setItem("ssn-outlet-aktif", "03"));
    await page.goto(alamat);
    await page.locator('main button[aria-expanded="false"][aria-controls]').first().click();
    await page.getByRole("button", { name: /Buat Faktur/ }).first().click();
    await expect(page.getByLabel("Harga Bahan Sintetis")).toHaveValue("850");
    await expect(page.getByRole("combobox", { name: "Outlet", exact: true })).toContainText("Outlet Uji");
    await page.getByRole("button", { name: "Hapus Bahan Sintetis", exact: true }).click();
    await pilihLagi(page);
    await simpanDraf(page, kirim);
  });

  test("Draf ber-PO: barang PO yang sudah dibuang bisa dipilih lagi dan tetap tertaut", async ({ page }) => {
    const { kirim } = await pasang(page, { ...draf, po_id: "d176-po", nomor_po: "PO-02-2612-001",
      baris: [{ ...baris, id: "b2", po_baris_id: "d176-po-lain", bahan_id: "d176-lain", nama: "Cabai Uji", sku: "D176-CBI" }] });
    await duaBaris(page);
    await page.goto(alamat + "?id=d176-faktur");
    await page.getByRole("button", { name: "Ubah", exact: true }).click();
    await pilihLagi(page);
    await simpanDraf(page, kirim);
  });

  test("foto: outlet terkunci selama unggah, dan terbuka lagi bila unggahan gagal", async ({ page }) => {
    await pasang(page);
    let lanjut = () => {};
    const tahan = new Promise<void>((ok) => { lanjut = ok; });
    let unggahan = 0;
    await page.route("**/storage/v1/object/outlet-nota/**", async (r) => {
      if (++unggahan === 1) { await tahan; return r.fulfill({ json: { Key: "outlet-nota/uji", Id: "uji" } }); }
      if (unggahan === 2) return r.fulfill({ status: 500, json: { statusCode: "500", error: "uji", message: "uji" } });
      return r.fulfill({ json: { Key: "outlet-nota/uji-2", Id: "uji-2" } });
    });
    await page.goto(alamat);
    await page.getByRole("button", { name: "Buat dokumen", exact: true }).click();
    const outlet = page.getByRole("combobox", { name: "Outlet", exact: true });
    await expect(outlet).toBeEnabled();
    const logo = readFileSync("apps/web/public/brand/logo.png");
    await page.getByLabel("Pilih foto", { exact: true }).setInputFiles(["a.png", "b.png"].map((name) => ({ name, mimeType: "image/png", buffer: logo })));
    await expect(outlet).toBeDisabled();
    lanjut();
    await expect(page.getByText("Foto gagal diunggah.")).toBeVisible();
    await expect(outlet).toBeEnabled();
    await page.getByRole("button", { name: "Coba lagi", exact: true }).click();
    await expect(page.getByRole("button", { name: "Perbesar foto nota 2" })).toBeEnabled();
    expect(unggahan).toBe(3);
  });

  test("kotak foto barang: label, lebar tombol, batal, tambah dan hapus", async ({ page }) => {
    await pasang(page);
    await page.goto(alamat + "?po=d176-po");
    await page.getByRole("radio", { name: "Tidak ada nota" }).check();
    const bagian = page.getByRole("region", { name: /Foto barang diterima/ });
    const kontrol = bagian.locator("label:has(input[type=file])");
    async function sejajar(nama: string[]) {
      await expect(kontrol).toHaveText(nama);
      const kotak = await kontrol.evaluateAll((label) => label.map((el) => {
        const { x, y, width } = el.getBoundingClientRect();
        return { x, y, width, muat: el.scrollWidth <= el.clientWidth };
      }));
      for (const tombol of kotak) {
        expect(tombol.y).toBeCloseTo(kotak[0].y, 0);
        expect(tombol.width).toBeCloseTo(kotak[0].width, 0);
        expect(tombol.muat).toBe(true);
      }
      expect(kotak.at(-1)!.x).toBeGreaterThan(kotak[0].x);
    }
    await sejajar(["Kamera", "Pilih foto"]);
    const pilih = bagian.getByLabel("Pilih foto", { exact: true });
    await pilih.dispatchEvent("cancel");
    await expect(bagian.getByRole("button", { name: /^Perbesar/ })).toHaveCount(0);
    await buktiBug(page, bagian, "foto-kosong");
    await pilih.setInputFiles("apps/web/public/brand/logo.png");
    const perbesar = bagian.getByRole("button", { name: "Perbesar foto barang diterima 1" });
    await expect(perbesar).toBeEnabled();
    await sejajar(["Ganti", "Kamera", "Galeri"]);
    expect((await perbesar.boundingBox())!.y).toBeLessThan((await kontrol.first().boundingBox())!.y);
    await bagian.getByLabel("Ganti", { exact: true }).dispatchEvent("cancel");
    await expect(perbesar).toBeEnabled();
    await buktiBug(page, bagian, "foto-terisi");
    await bagian.getByRole("button", { name: "Hapus foto nota 1" }).click();
    await expect(perbesar).toHaveCount(0);
    await sejajar(["Kamera", "Pilih foto"]);
  });

  test("ganti foto gagal mempertahankan foto lama dan bisa dicoba ulang", async ({ page }) => {
    await pasang(page, draf);
    let unggahan = 0;
    await page.route("**/storage/v1/object/outlet-nota/**", (r) => {
      unggahan++;
      return unggahan === 1
        ? r.fulfill({ status: 500, json: { statusCode: "500", error: "uji", message: "uji" } })
        : r.fulfill({ json: { Key: "outlet-nota/uji-baru", Id: "uji-baru" } });
    });
    await page.goto(alamat + "?id=d176-faktur");
    await page.getByRole("button", { name: "Ubah", exact: true }).click();
    const gambar = page.getByRole("button", { name: "Perbesar foto nota 1" }).locator("img");
    await expect(gambar).toHaveAttribute("src", /nota\.jpg/);
    await page.getByLabel("Ganti", { exact: true }).setInputFiles("apps/web/public/brand/logo.png");
    await expect(page.getByText("Foto gagal diunggah.")).toBeVisible();
    await expect(gambar).toHaveAttribute("src", /nota\.jpg/);
    await page.getByRole("button", { name: "Coba lagi", exact: true }).click();
    await expect(gambar).toHaveAttribute("src", /[0-9a-f-]{36}\.jpg/);
    expect(unggahan).toBe(2);
  });

  test("Cek Harga: pembulatan sama dengan SQL, dan harga nota bersatuan lain tidak jadi isian", async ({ page }) => {
    const pecahan = { ...diterima, baris: [{ ...baris, qty: 2.32, harga_satuan: 6.25, harga_po: 12.5 }], kecocokan: [] };
    await pasang(page, pecahan);
    await page.goto(alamat + "?id=d176-faktur&cek=1");
    await page.getByLabel("Penyesuaian Harga Satuan Bahan Sintetis").filter({ visible: true }).fill("6,25");
    await expect(page.getByText("= Rp15", { exact: true }).filter({ visible: true })).toBeVisible();
    await expect(page.getByText("−Rp15", { exact: true }).filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText("= Rp14", { exact: true })).toHaveCount(0);

    await page.route("**/rest/v1/rpc/outlet_detail_faktur", (r) => r.fulfill({ json: { ...diterima,
      kecocokan: [{ id: "b1", jumlahNota: 1, hargaNota: 9000, satuanNota: "dus", satuanBeda: true }] } }));
    await page.reload();
    await expect(page.getByLabel("Penyesuaian Harga Satuan Bahan Sintetis").filter({ visible: true })).toHaveValue("850");
    await expect(page.getByText("Rp9.000/dus").filter({ visible: true }).first()).toBeVisible();
    if (page.viewportSize()!.width >= 640) await expect(page.getByRole("cell", { name: "1 dus", exact: true })).toBeVisible();
  });
});

test.describe("Faktur Outlet Finance", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("finance")) });
  test("Finance hanya membaca: tanpa kartu ringkasan dan tanpa Buat dokumen", async ({ page }) => {
    await pasang(page, diterima);
    await page.goto(alamat);
    await expect(page.getByRole("table", { name: "Faktur Pembelian", exact: true }).getByText(draf.nomor)).toBeVisible();
    await expect(page.getByText("PO belum difakturkan")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Buat dokumen" })).toHaveCount(0);
    await page.goto(alamat + "?id=d176-faktur");
    await expect(page.getByRole("button", { name: "Perbesar foto nota 1" })).toBeEnabled();
    await expect(page.locator('main input[type="file"]')).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Hapus foto/ })).toHaveCount(0);
  });
});
