import { buktiVisualP91 } from "./p91-bukti-visual";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { pilihTanggal } from "./pilih-tanggal";
import { klikAksiBilah } from "./bilah-aksi";
import { fotoP91, sqlP91 } from "./p91-lokal";

const PO = "/central-kitchen/purchase-order/";
const faktur = "/central-kitchen/faktur-pembelian/";
const checkpoint = "/head-office/checkpoint/";
type Dokumen = { id: string; nomor: string; status: string };
type Jadwal = { hari: number[]; pengecualian: Record<string, string> };
type Daftar = { daftar: { id: string; status: string; alasan_lokasi: string | null; barang: { jumlah: number }[] }[] };

function tanggalRute(jadwal: Jadwal) {
  const tanggal = new Date(hariProduksi + "T00:00:00Z");
  while (true) {
    const iso = tanggal.toISOString().slice(0, 10);
    const khusus = jadwal.pengecualian[iso];
    if (khusus === "Tambah rute" || (!khusus && jadwal.hari.includes(tanggal.getUTCDay() || 7))) return iso;
    tanggal.setUTCDate(tanggal.getUTCDate() + 1);
  }
}

async function ubahPilihan(page: Page, label: string, nama: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: nama, exact: true }).click();
}

async function aturUlangDariDokumen(page: Page, alamat: string, jadwal: Jadwal) {
  await page.goto(alamat);
  const panel = page.getByRole("region", { name: "Pengambilan barang", exact: true });
  const simpan = panel.getByRole("button", { name: "Simpan tanggal", exact: true });
  await expect(simpan).toBeDisabled();
  const kemarin = new Date(hariProduksi + "T00:00:00Z");
  kemarin.setUTCDate(kemarin.getUTCDate() - 1);
  await pilihTanggal(page, kemarin.toISOString().slice(0, 10), "Tanggal ambil baru");
  await expect(panel.getByRole("alert")).toHaveText("Tanggal pengambilan sudah lewat. Pilih hari rute mulai hari ini.");
  await pilihTanggal(page, tanggalRute(jadwal), "Tanggal ambil baru");
  const [respons] = await Promise.all([page.waitForResponse("**/rpc/hrd_jadwalkan_ulang_ambil"), simpan.click()]);
  expect(respons.ok()).toBe(true);
  await expect(simpan).toHaveCount(0);
  await expect(panel.getByText("Menunggu", { exact: true })).toBeVisible();
}

test("P91 · jadwal PO tersimpan sebagai Draf, tugas muncul saat Final dan dilaporkan tanpa GPS", async ({ browser }, info) => {
  test.setTimeout(60_000);
  const kode = randomUUID().slice(0, 8);
  const [owner, purchasing, logistik] = await Promise.all([
    sesiUji("qa-p91-owner-" + kode, "owner", true),
    sesiUji("qa-p91-purchasing-" + kode, "purchasing", true),
    sesiUji("qa-p91-logistik-" + kode, "logistik", true),
  ]);
  const pengelola = aksesProduksi(owner.access_token);
  const pembuat = aksesProduksi(purchasing.access_token);
  const petugas = aksesProduksi(logistik.access_token);
  const [bahan, supplier, jadwal] = await Promise.all([
    pengelola.rpc<string>("ck_simpan_bahan", { nama: "Bahan p91 " + kode, sku: "P91-" + kode,
      satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }] }),
    pengelola.rpc<string>("ck_simpan_supplier", { nama: "Supplier P91 " + kode, telepon: "uji" }),
    pembuat.rpc<Jadwal>("hrd_pengambilan_po", {}),
  ]);
  const tanggal = tanggalRute(jadwal);
  const draf = await pembuat.rpc<Dokumen>("ck_simpan_po", { draf: true, tanggal: hariProduksi, supplier_id: supplier,
    baris: [{ bahan_id: bahan, satuan: "kg", qty: 5, harga_satuan: 1000 }] });
  const page = await browser.newPage({ ...info.project.use, storageState: storageUji(purchasing) });
  const catat = await browser.newPage({ ...info.project.use, storageState: storageUji(logistik) });
  const ownerPage = await browser.newPage({ ...info.project.use, storageState: storageUji(owner) });
  const daftar = async () => (await petugas.rpc<Daftar>("hrd_daftar_ambil", {})).daftar.filter((item) => item.id === draf.id);
  async function gambar(halaman: Page, nama: string) {
    await buktiVisualP91(halaman, info, nama);
    if (process.env.P91_GAMBAR !== "1" || !info.project.name.startsWith("chromium")) return;
    const folder = "docs/modul/hrd/qa-screenshot/p91";
    await mkdir(folder, { recursive: true });
    await halaman.screenshot({ path: folder + "/" + nama + "-" + halaman.viewportSize()!.width + ".png", animations: "disabled" });
  }
  try {
    await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    await ownerPage.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    await page.goto(PO + "?id=" + draf.id);
    await klikAksiBilah(page, "Ubah");
    const panel = page.getByRole("region", { name: "Pengambilan barang", exact: true });
    await panel.getByRole("switch", { name: "Diambil tim Logistik" }).click();
    await pilihTanggal(page, tanggal, "Ambil kapan");
    await ubahPilihan(page, "Diantar ke", "Alamat lain…");
    await panel.getByLabel("Alamat tujuan (wajib)").fill("Gudang Uji P91");
    await panel.getByLabel("Catatan untuk Logistik").fill("Uji dari PO");
    await gambar(page, "po");
    const responsPO = page.waitForResponse("**/rpc/ck_simpan_po");
    await klikAksiBilah(page, "Simpan Draf");
    expect((await responsPO).ok()).toBe(true);
    expect(await daftar()).toHaveLength(0);
    await klikAksiBilah(page, "Simpan Final");
    const konfirmasi = page.getByRole("alertdialog");
    const [responsFinal] = await Promise.all([page.waitForResponse("**/rpc/ck_simpan_po"),
      konfirmasi.getByRole("button", { name: "Ya, Simpan", exact: true }).click({ timeout: 10_000 })]);
    expect(responsFinal.ok()).toBe(true);
    expect(await daftar()).toEqual([expect.objectContaining({ status: "Menunggu", barang: [expect.objectContaining({ jumlah: 5 })] })]);

    const idTugas = { id: draf.id };
    sqlP91("update hrd.ambil_barang a set perlu_atur_ulang=true from fixture where a.po_id=(d->>'id')::uuid", idTugas);
    await aturUlangDariDokumen(page, PO + "?id=" + draf.id, jadwal);
    // Bawa tugas ke tanggal rute lampau yang sudah ada supaya selalu masuk Catat.
    // Transaksi laporan tetap dikirim dari layar dengan konfirmasi luar tanggal.
    sqlP91(`update hrd.ambil_barang a set tanggal=(
      select max(x.tanggal) from (select (statement_timestamp() at time zone 'Asia/Jakarta')::date-n as tanggal
        from generate_series(1,28) n) x
      cross join lateral hrd.rute_logistik(x.tanggal) r where cardinality(r.outlet)>0)
      from fixture where a.po_id=(d->>'id')::uuid`, idTugas);
    await page.goto(faktur + "?po=" + draf.id);
    await expect(page.getByRole("region", { name: "Pengambilan barang", exact: true })).toContainText("Gudang Uji P91");
    await expect(page.getByRole("switch", { name: "Diambil tim Logistik" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Lihat tugas" })).toHaveAttribute("href", PO + "?id=" + draf.id);
    await gambar(page, "faktur");
    await catat.goto("/head-office/ambil-barang/");
    await expect(catat).toHaveURL(new RegExp(checkpoint + "$"));
    await catat.evaluate(() => {
      navigator.geolocation.getCurrentPosition = (_sukses, gagal) => gagal?.({ code: 1, message: "Uji GPS", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 });
    });
    const tabel = catat.getByRole("table", { name: "Ambil barang", exact: true });
    await catat.getByRole("searchbox", { name: "Cari PO, faktur, atau supplier" }).fill(draf.nomor);
    await tabel.getByRole("button", { name: "Tidak bisa diambil " + draf.nomor, exact: true }).click();
    const laporan = catat.getByRole("dialog", { name: "Tidak bisa diambil · " + draf.nomor });
    await laporan.getByRole("radio", { name: "Supplier tutup" }).click();
    await laporan.getByRole("checkbox").check();
    await laporan.getByLabel("Foto bukti", { exact: true }).setInputFiles(fotoP91);
    await laporan.getByRole("button", { name: "Kirim laporan", exact: true }).click();
    const alasan = catat.getByRole("dialog", { name: "Lokasi tidak terbaca" });
    await expect(alasan.getByRole("button", { name: "Kirim", exact: true })).toBeDisabled();
    await alasan.getByLabel("Alasan lokasi").fill("Izin GPS ditolak");
    const [kirim] = await Promise.all([catat.waitForResponse("**/rpc/hrd_lapor_ambil"),
      alasan.getByRole("button", { name: "Kirim", exact: true }).click()]);
    expect(kirim.ok()).toBe(true);
    await expect.poll(daftar).toEqual([expect.objectContaining({ status: "Menunggu konfirmasi", alasan_lokasi: "Izin GPS ditolak" })]);
    await ownerPage.goto(checkpoint + "?tab=pantau");
    await ownerPage.getByRole("searchbox", { name: "Cari PO, faktur, atau supplier" }).fill(draf.nomor);
    const riwayat = ownerPage.getByRole("table", { name: "Riwayat ambil barang", exact: true });
    await expect(riwayat.getByRole("row").filter({ hasText: draf.nomor })).toContainText("Perlu dicek");
    await gambar(ownerPage, "pantau");
    await page.getByRole("button", { name: /^Pengumuman/ }).click();
    await page.getByRole("link", { name: /Tidak bisa diambil.*Konfirmasi laporan/ })
      .first().click();
    await expect(page).toHaveURL((url) => url.pathname === PO && url.searchParams.get("id") === draf.id);
    await page.getByRole("button", { name: "Konfirmasi Tidak bisa diambil" }).click();
    const keputusan = page.getByRole("dialog", { name: "Konfirmasi · " + draf.nomor });
    await expect(keputusan).toBeVisible();
    await buktiVisualP91(page, info, "konfirmasi-po", keputusan);
    await keputusan.getByRole("button", { name: "Siapkan foto bukti" }).click();
    const bukti = await keputusan.getByRole("link", { name: "Buka foto bukti" }).getAttribute("href");
    expect(Boolean(bukti) && (await page.request.get(bukti!)).ok()).toBe(true);
    await keputusan.getByRole("button", { name: "Terima", exact: true }).click();
    await expect.poll(daftar).toEqual([expect.objectContaining({ status: "Dikecualikan" })]);
  } finally {
    await Promise.allSettled([page.context().close(), catat.context().close(), ownerPage.context().close()]);
  }
});


test("Faktur lama dikonfirmasi lewat lonceng dan bukti tetap mengikuti pembuat Faktur", async ({ browser }, info) => {
  const kode = randomUUID().slice(0, 8);
  const [owner, pembuat, petugas, lain] = await Promise.all([
    sesiUji("qa-p91-lama-owner-" + kode, "owner", true),
    sesiUji("qa-p91-lama-buat-" + kode, "purchasing", true),
    sesiUji("qa-p91-lama-logistik-" + kode, "logistik", true),
    sesiUji("qa-p91-lama-lain-" + kode, "purchasing", true),
  ]);
  const admin = aksesProduksi(owner.access_token);
  const [bahan, supplier] = await Promise.all([
    admin.rpc<string>("ck_simpan_bahan", { nama: "Bahan lama " + kode, sku: "P91-LAMA-" + kode,
      satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }] }),
    admin.rpc<string>("ck_simpan_supplier", { nama: "Supplier lama " + kode, telepon: "uji" }),
  ]);
  const dok = await aksesProduksi(pembuat.access_token).rpc<Dokumen>("ck_simpan_faktur", {
    tanggal: hariProduksi, supplier_id: supplier, baris: [{ bahan_id: bahan, satuan: "kg", qty: 2, harga_satuan: 3000 }],
  });
  sqlP91(`insert into hrd.ambil_barang(faktur_id,tanggal,outlet_id)
    select (d->>'id')::uuid,(statement_timestamp() at time zone 'Asia/Jakarta')::date,'00' from fixture`, dok);
  sqlP91("update hrd.ambil_barang a set perlu_atur_ulang=true from fixture where a.faktur_id=(d->>'id')::uuid", dok);
  const halaman = await Promise.all([petugas, pembuat, lain]
    .map((akun) => browser.newPage({ ...info.project.use, storageState: storageUji(akun) })));
  const [lapor, putus, pembaca] = halaman;
  try {
    const jadwal = await aksesProduksi(pembuat.access_token).rpc<Jadwal>("hrd_pengambilan_faktur", { id: dok.id });
    await aturUlangDariDokumen(putus, faktur + "?id=" + dok.id, jadwal);
    sqlP91(`update hrd.ambil_barang a set tanggal=(statement_timestamp() at time zone 'Asia/Jakarta')::date
      from fixture where a.faktur_id=(d->>'id')::uuid`, dok);
    await lapor.addInitScript(() => {
      navigator.geolocation.getCurrentPosition = (_sukses, gagal) => gagal?.({ code: 1, message: "Uji GPS",
        PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 });
    });
    await lapor.goto(checkpoint);
    await lapor.getByRole("searchbox", { name: "Cari PO, faktur, atau supplier" }).fill(dok.nomor);
    await lapor.getByRole("button", { name: "Tidak bisa diambil " + dok.nomor, exact: true }).click();
    const bukti = lapor.getByRole("dialog", { name: "Tidak bisa diambil · " + dok.nomor });
    await bukti.getByRole("radio", { name: "Barang belum siap" }).click();
    const kirim = bukti.getByRole("button", { name: "Kirim laporan" });
    await kirim.click();
    await expect(bukti.getByRole("alert")).toHaveText("Tambahkan foto atau lokasi.");
    await bukti.getByLabel("Foto bukti", { exact: true }).setInputFiles(fotoP91);
    const [respons] = await Promise.all([lapor.waitForResponse("**/rpc/hrd_lapor_ambil"), kirim.click()]);
    expect(respons.ok()).toBe(true);
    await putus.goto(faktur);
    await putus.getByRole("button", { name: /^Pengumuman/ }).click();
    await putus.getByRole("link", { name: /Tidak bisa diambil.*Konfirmasi laporan/ }).click();
    await expect(putus).toHaveURL((url) => url.pathname === faktur && url.searchParams.get("id") === dok.id);
    await pembaca.goto(faktur + "?id=" + dok.id);
    const panelLain = pembaca.getByRole("region", { name: "Pengambilan barang" });
    await expect(panelLain).toContainText("Menunggu konfirmasi");
    await expect(panelLain.getByRole("button", { name: "Konfirmasi Tidak bisa diambil" })).toHaveCount(0);
    await putus.getByRole("button", { name: "Konfirmasi Tidak bisa diambil" }).click();
    const dialog = putus.getByRole("dialog", { name: "Konfirmasi · " + dok.nomor });
    await dialog.getByRole("button", { name: "Siapkan foto bukti" }).click();
    const href = await dialog.getByRole("link", { name: "Buka foto bukti" }).getAttribute("href");
    expect(Boolean(href) && (await putus.request.get(href!)).ok()).toBe(true);
    await dialog.getByRole("button", { name: "Tolak", exact: true }).click();
    await expect(putus.getByRole("region", { name: "Pengambilan barang" })).toContainText("Tidak terambil");
    expect(sqlP91("select total from ck.faktur f, fixture where f.id=(d->>'id')::uuid", dok)).toMatch(/^6000(?:\.0+)?$/);
  } finally {
    await Promise.all(halaman.map((page) => page.context().close()));
  }
});
