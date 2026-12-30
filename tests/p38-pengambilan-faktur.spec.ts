import { buktiVisualP91 } from "./p91-bukti-visual";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { pilihTanggal } from "./pilih-tanggal";
import { klikAksiBilah } from "./bilah-aksi";
import { fotoP91, sqlP91 } from "./p91-lokal";
import { geserKeUjung, periksaStatusKanan } from "./status-kanan";

const PO = "/central-kitchen/purchase-order/";
const faktur = "/central-kitchen/faktur-pembelian/";
const pengantaran = "/head-office/pengantaran-barang/";
type Dokumen = { id: string; nomor: string; status: string };
type Jadwal = { hari: number[]; pengecualian: Record<string, string> };
type Daftar = { daftar: { id: string; status: string; alasan_lokasi: string | null; barang: { jumlah: number }[] }[] };

function tanggalRute(jadwal: Jadwal, aktif = true, mulai = 0) {
  const tanggal = new Date(hariProduksi + "T00:00:00Z");
  tanggal.setUTCDate(tanggal.getUTCDate() + mulai);
  for (let i = 0; i < 35; i++) {
    const iso = tanggal.toISOString().slice(0, 10);
    const khusus = jadwal.pengecualian[iso];
    const tersedia = khusus === "Tambah rute" || (!khusus && jadwal.hari.includes(tanggal.getUTCDay() || 7));
    if (tersedia === aktif) return iso;
    tanggal.setUTCDate(tanggal.getUTCDate() + 1);
  }
  throw new Error("Fixture membutuhkan tanggal dengan status rute yang sesuai.");
}

function kemarinWib() {
  const tanggal = new Date(hariProduksi + "T00:00:00Z");
  tanggal.setUTCDate(tanggal.getUTCDate() - 1);
  return tanggal.toISOString().slice(0, 10);
}

async function aturUlangDariDokumen(page: Page, alamat: string, jadwal: Jadwal) {
  await page.goto(alamat);
  const panel = page.getByRole("region", { name: "Pengambilan barang", exact: true });
  const simpan = panel.getByRole("button", { name: "Simpan tanggal", exact: true });
  await expect(simpan).toBeDisabled();
  await expect(panel.getByText("Jadwal pengambilan perlu diatur ulang.", { exact: true })).toBeVisible();
  await pilihTanggal(page, kemarinWib(), "Tanggal ambil baru");
  await expect(panel.getByRole("alert")).toHaveText("Tanggal pengambilan sudah lewat. Pilih hari rute mulai hari ini.");
  await pilihTanggal(page, tanggalRute(jadwal), "Tanggal ambil baru");
  const [respons] = await Promise.all([page.waitForResponse("**/rpc/hrd_jadwalkan_ulang_ambil"), simpan.click()]);
  expect(respons.ok()).toBe(true);
  await expect(simpan).toHaveCount(0);
  await expect(page.getByText("Tanggal pengambilan diperbarui.", { exact: true })).toHaveCount(1);
  await expect(panel.getByText("Jadwal pengambilan perlu diatur ulang.", { exact: true })).toHaveCount(0);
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
  const [bahan, supplier] = await Promise.all([
    pengelola.rpc<string>("ck_simpan_bahan", { nama: "Bahan p91 " + kode, sku: "P91-" + kode,
      satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }] }),
    pengelola.rpc<string>("ck_simpan_supplier", { nama: "Supplier P91 " + kode, telepon: "uji" }),
  ]);
  const draf = await pembuat.rpc<Dokumen>("ck_simpan_po", { draf: true, tanggal: hariProduksi, supplier_id: supplier,
    baris: [{ bahan_id: bahan, satuan: "kg", qty: 5, harga_satuan: 1000 }] });
  const page = await browser.newPage({ ...info.project.use, storageState: storageUji(purchasing) });
  const catat = await browser.newPage({ ...info.project.use, storageState: storageUji(logistik) });
  const ownerPage = await browser.newPage({ ...info.project.use, storageState: storageUji(owner) });
  for (const halaman of [page, catat, ownerPage]) {
    const lebar = halaman.viewportSize()!.width;
    await halaman.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
  }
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
    const rpcJadwal = "**/rpc/hrd_pengambilan_po";
    const [muatPO, muatJadwal] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/rest/v1/ck_purchase_order?") && r.ok()),
      page.waitForResponse(rpcJadwal),
      page.goto(PO + "?id=" + draf.id),
    ]);
    expect(muatPO.ok()).toBe(true);
    expect(muatJadwal.ok()).toBe(true);
    const jadwal = await muatJadwal.json() as Jadwal;
    const tanggal = tanggalRute(jadwal);
    await expect(page.getByRole("heading", { name: /Purchase Order/ })).toBeVisible();
    const panel = page.getByRole("region", { name: "Pengambilan barang", exact: true });
    await expect(panel).toHaveCount(0);
    await klikAksiBilah(page, "Ubah");
    const sakelar = panel.getByRole("switch", { name: "Diambil tim Logistik" });
    await expect(sakelar).toBeVisible();
    await expect(sakelar).not.toBeChecked();
    await sakelar.click();
    const antar = panel.getByRole("button", { name: /^Diantar ke(?::|$)/ });
    await expect.soft(panel.locator("label").filter({ hasText: /^Diantar ke$/ })).toBeVisible();
    await expect.soft(panel).toHaveAttribute("data-slot", "card");
    expect.soft(await panel.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe("none");
    if (page.viewportSize()!.width === 1280) {
      const [tanggal, tujuan] = await Promise.all([
        panel.getByRole("button", { name: "Ambil kapan", exact: true }).boundingBox(), antar.boundingBox(),
      ]);
      expect.soft(Math.abs(tanggal!.y - tujuan!.y)).toBeLessThanOrEqual(1);
    }
    await pilihTanggal(page, kemarinWib(), "Ambil kapan");
    await expect(panel.getByRole("alert")).toHaveText("Tanggal pengambilan sudah lewat. Pilih hari rute mulai hari ini.");
    const tanpaRute = tanggalRute(jadwal, false);
    await pilihTanggal(page, tanpaRute, "Ambil kapan");
    const khusus = jadwal.pengecualian[tanpaRute];
    const pesanTanpaRute = khusus === "Tidak jalan" ? "Tanggal pengambilan dibatalkan oleh Jadwal Khusus (Tidak jalan)." :
      khusus === "Diganti" ? "Tanggal pengambilan diganti oleh Jadwal Khusus (Diganti)." : "Tanggal ini bukan hari rute Logistik.";
    await expect(panel.getByRole("alert")).toHaveText(pesanTanpaRute);
    await pilihTanggal(page, tanggal, "Ambil kapan");
    await expect(panel.getByRole("alert")).toHaveCount(0);
    await panel.getByRole("button", { name: /^Diantar ke(?::|$)/ }).click();
    await page.getByRole("combobox", { name: "Cari Diantar ke", exact: true }).fill("Tidak cocok");
    const lainnya = page.getByRole("option", { name: "Alamat lain…", exact: true });
    await expect(lainnya).toBeVisible();
    await lainnya.click();
    const alamat = panel.getByRole("textbox", { name: "Alamat tujuan (wajib)", exact: true });
    const tujuan = "Gudang Uji P91";
    const catatan = "Uji dari PO";
    const peringatan = (teks: string) => page.getByRole("alert").filter({ hasText: teks });
    await panel.getByLabel("Catatan untuk Logistik").fill(catatan);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
    await klikAksiBilah(page, "Simpan Draf");
    await expect(peringatan("Isi alamat tujuan pengambilan.")).toHaveCount(1);
    await alamat.fill(tujuan);

    const tahan = Promise.withResolvers<void>();
    await page.route(rpcJadwal, async (route) => { await tahan.promise; await route.continue(); }, { times: 1 });
    const permintaan = page.waitForRequest(rpcJadwal);
    const responsRute = page.waitForResponse(rpcJadwal);
    try {
      await page.evaluate(() => {
        Object.defineProperty(document, "hidden", { value: true, configurable: true });
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await page.clock.setFixedTime(Date.now() + 61_000);
      await page.evaluate(() => {
        Object.defineProperty(document, "hidden", { value: false, configurable: true });
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await permintaan;
      await klikAksiBilah(page, "Simpan Draf");
      await expect(peringatan("Tunggu pengaturan rute dimuat sebelum menyimpan.")).toHaveCount(1);
    } finally {
      tahan.resolve();
      await page.evaluate(() => Reflect.deleteProperty(document, "hidden"));
    }
    expect((await responsRute).ok()).toBe(true);
    await expect(alamat).toHaveValue(tujuan);
    await gambar(page, "po");

    const [responsDraf] = await Promise.all([page.waitForResponse("**/rpc/ck_simpan_po"), klikAksiBilah(page, "Simpan Draf")]);
    expect(responsDraf.ok()).toBe(true);
    expect(await responsDraf.json()).toMatchObject({ id: draf.id, nomor: draf.nomor, status: "Draf" });
    await expect(page.locator("[data-kepala-detail]").getByText("Draf", { exact: true })).toBeVisible();
    expect(responsDraf.request().postDataJSON().data.pengambilan).toMatchObject({ tanggal, tujuan: "lain", alamat: tujuan, catatan });
    await expect(panel.getByText(tujuan, { exact: true })).toBeVisible();
    await expect(panel.getByText(catatan, { exact: true })).toBeVisible();
    expect(await daftar()).toHaveLength(0);
    await klikAksiBilah(page, "Ubah");
    await alamat.fill("Alamat perubahan yang dibatalkan");
    await klikAksiBilah(page, "Batal");
    await page.getByRole("alertdialog", { name: "Buang perubahan?" }).getByRole("button", { name: "Buang", exact: true }).click();
    await expect(panel.getByText(tujuan, { exact: true })).toBeVisible();
    await klikAksiBilah(page, "Simpan Final");
    const konfirmasi = page.getByRole("alertdialog");
    const [responsFinal] = await Promise.all([page.waitForResponse("**/rpc/ck_simpan_po"),
      konfirmasi.getByRole("button", { name: "Ya, Simpan", exact: true }).click({ timeout: 10_000 })]);
    expect(responsFinal.ok()).toBe(true);
    expect(await responsFinal.json()).toMatchObject({ id: draf.id, nomor: draf.nomor, status: "Menunggu" });
    expect(responsFinal.request().postDataJSON().data).not.toHaveProperty("pengambilan");
    await expect(panel.getByText(tujuan, { exact: true })).toBeVisible();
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
    await expect(page.getByRole("link", { name: "Lihat tugas" })).toHaveAttribute("href", pengantaran + "?id=" + draf.id);
    await gambar(page, "faktur");
    await catat.route("**/rpc/hrd_daftar_ambil", async (route) => {
      const respons = await route.fetch();
      if (!respons.ok()) { await route.fulfill({ response: respons }); return; }
      const data = await respons.json();
      const tugas = data.daftar.find((item: { id: string }) => item.id === draf.id);
      if (tugas) tugas.barang.push(...Array.from({ length: 12 }, (_, i) => ({
        nama: "Barang sintetis " + (i + 2) + " dengan nama panjang untuk pengujian dialog",
        jumlah: i + 2, satuan: "kg",
      })));
      await route.fulfill({ response: respons, json: data });
    });
    await catat.goto("/head-office/ambil-barang/");
    await expect(catat).toHaveURL(new RegExp(pengantaran + "$"));
    await catat.evaluate(() => {
      navigator.geolocation.getCurrentPosition = (_sukses, gagal) => gagal?.({ code: 1, message: "Uji GPS", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 });
    });
    const tabel = catat.getByRole("table", { name: "Tugas pengantaran terbuka", exact: true });
    await catat.getByRole("searchbox", { name: "Cari dokumen atau asal" }).fill(draf.nomor);
    await expect(tabel.getByRole("columnheader").nth(5)).toHaveText("Status");
    await periksaStatusKanan(tabel);
    const barisAmbil = tabel.getByRole("row").filter({ hasText: draf.nomor });
    const statusAmbil = barisAmbil.getByText("Terlewat", { exact: true });
    await expect(statusAmbil).toBeVisible();
    await expect(barisAmbil.getByRole("cell", { name: "Alamat lain · " + tujuan, exact: true })).toBeVisible();
    if (info.project.use.viewport?.width === 360) {
      await geserKeUjung(tabel);
      const [status, aksi] = await Promise.all([statusAmbil.boundingBox(), barisAmbil.getByRole("cell").last().boundingBox()]);
      expect(status && aksi).toBeTruthy();
      expect(status!.x + status!.width).toBeLessThanOrEqual(aksi!.x + 1);
    }
    const menuAmbil = barisAmbil.getByRole("button", { name: "Aksi " + draf.nomor, exact: true });
    await menuAmbil.click();
    await catat.getByRole("menuitem", { name: "Lihat rincian", exact: true }).click();
    await catat.getByRole("dialog", { name: "Rincian · " + draf.nomor }).getByRole("button", { name: "Sudah diambil", exact: true }).click();
    const sudah = catat.getByRole("dialog", { name: "Sudah diambil · " + draf.nomor });
    const batalAmbil = sudah.getByRole("button", { name: "Batal", exact: true });
    const simpanAmbil = sudah.getByRole("button", { name: "Simpan", exact: true });
    await expect(batalAmbil).toBeFocused();
    await expect(sudah.getByRole("columnheader")).toHaveText(["Nama barang", "Jumlah", "Satuan"]);
    const tutupAmbil = sudah.getByRole("button", { name: "Tutup", exact: true });
    await expect(tutupAmbil).toHaveAttribute("data-tutup-popup", "true");
    await expect(tutupAmbil).toHaveCSS("width", "36px");
    await expect(tutupAmbil).toHaveCSS("height", "36px");
    await expect(tutupAmbil).not.toHaveText("Tutup");
    await catat.keyboard.press("Escape");
    await expect(sudah).toBeHidden();
    await expect(menuAmbil).toBeFocused();
    await menuAmbil.click();
    await catat.getByRole("menuitem", { name: "Lihat rincian", exact: true }).click();
    await catat.getByRole("dialog", { name: "Rincian · " + draf.nomor }).getByRole("button", { name: "Sudah diambil", exact: true }).click();
    await batalAmbil.click();
    await expect(sudah).toBeHidden();
    await expect(menuAmbil).toBeFocused();
    await menuAmbil.click();
    await catat.getByRole("menuitem", { name: "Lihat rincian", exact: true }).click();
    await catat.getByRole("dialog", { name: "Rincian · " + draf.nomor }).getByRole("button", { name: "Sudah diambil", exact: true }).click();
    await expect(simpanAmbil).toBeDisabled();
    await buktiVisualP91(catat, info, "dialog-sudah-diambil-kosong", sudah);
    await sudah.getByLabel("Foto barang", { exact: true }).setInputFiles(fotoP91);
    await expect(sudah.getByText(/Ganti foto/)).toBeVisible();
    await expect(simpanAmbil).toBeDisabled();
    await sudah.getByRole("checkbox").check();
    await expect(simpanAmbil).toBeEnabled();
    const areaBarang = sudah.getByRole("table", { name: "Barang" }).locator("../..");
    await areaBarang.evaluate((elemen) => { elemen.scrollTop = 0; });
    await buktiVisualP91(catat, info, "dialog-sudah-diambil");
    const tab = info.project.use.browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
    await sudah.getByRole("button", { name: "Tutup", exact: true }).focus();
    await catat.keyboard.press("Shift+" + tab);
    await expect(simpanAmbil).toBeFocused();
    await catat.keyboard.press(tab);
    await expect(sudah.getByRole("button", { name: "Tutup", exact: true })).toBeFocused();
    if (catat.viewportSize()!.width === 360) {
      await catat.setViewportSize({ width: 360, height: 520 });
      await sudah.getByLabel("Keterangan").fill("Keterangan sintetis panjang. ".repeat(17));
      await expect.poll(() => simpanAmbil.evaluate((elemen) => elemen.getBoundingClientRect().bottom)).toBeLessThanOrEqual(520);
      const jarakTombol = () => simpanAmbil.evaluate((elemen) =>
        elemen.closest("[role=dialog]")!.getBoundingClientRect().bottom - elemen.getBoundingClientRect().bottom);
      const jarakSebelum = await jarakTombol();
      expect(await areaBarang.evaluate((elemen) => elemen.scrollHeight)).toBeGreaterThan(await areaBarang.evaluate((elemen) => elemen.clientHeight));
      await areaBarang.evaluate((elemen) => { elemen.scrollTop = elemen.scrollHeight; });
      expect(await areaBarang.evaluate((elemen) => elemen.scrollTop)).toBeGreaterThan(0);
      await expect.poll(() => simpanAmbil.evaluate((elemen) => elemen.getBoundingClientRect().bottom)).toBeLessThanOrEqual(520);
      expect(await jarakTombol()).toBeCloseTo(jarakSebelum, 0);
      await buktiVisualP91(catat, info, "dialog-sudah-diambil-520-gulir");
      await catat.setViewportSize({ width: 360, height: 800 });
    }
    await sudah.getByRole("button", { name: "Tutup", exact: true }).click();
    await catat.getByRole("alertdialog", { name: "Buang perubahan?" }).getByRole("button", { name: "Buang", exact: true }).click();
    await expect(sudah).toBeHidden();
    await expect(menuAmbil).toBeFocused();
    await expect.poll(daftar).toEqual([expect.objectContaining({ status: "Terlewat" })]);
    await menuAmbil.click();
    await catat.getByRole("menuitem", { name: "Lihat rincian", exact: true }).click();
    await catat.getByRole("dialog", { name: "Rincian · " + draf.nomor }).getByRole("button", { name: "Tidak bisa diambil", exact: true }).click();
    const laporan = catat.getByRole("dialog", { name: "Tidak bisa diambil · " + draf.nomor });
    await laporan.getByRole("radio", { name: "Supplier tutup" }).click();
    await laporan.getByRole("checkbox").check();
    await laporan.getByLabel("Foto bukti (tidak wajib)", { exact: true }).setInputFiles(fotoP91);
    await laporan.getByLabel("Keterangan").fill("Barang siap besok");
    const kirimLaporan = laporan.getByRole("button", { name: "Kirim laporan", exact: true });
    await expect(kirimLaporan).toBeEnabled();
    await kirimLaporan.click();
    await expect(laporan.getByText(/Lokasi tidak terbaca\./)).toBeVisible();
    await expect(kirimLaporan).toBeDisabled();
    await laporan.getByLabel("Alasan lokasi (wajib)").fill("Izin GPS ditolak");
    const [kirim] = await Promise.all([catat.waitForResponse("**/rpc/hrd_lapor_ambil"),
      kirimLaporan.click()]);
    expect(kirim.ok()).toBe(true);
    await expect.poll(daftar).toEqual([expect.objectContaining({ status: "Menunggu konfirmasi", alasan_lokasi: "Izin GPS ditolak" })]);
    await ownerPage.goto(pengantaran + "?tab=pantau");
    await ownerPage.getByRole("searchbox", { name: "Cari dokumen atau asal" }).fill(draf.nomor);
    const riwayat = ownerPage.getByRole("table", { name: "Riwayat pengantaran", exact: true });
    const barisRiwayat = riwayat.getByRole("row").filter({ hasText: draf.nomor });
    await expect(barisRiwayat.getByRole("cell", { name: /Menunggu konfirmasi/ })).toBeVisible();
    await expect(barisRiwayat).toContainText("Perlu dicek");
    await barisRiwayat.getByRole("button", { name: "Aksi " + draf.nomor, exact: true }).click();
    await ownerPage.getByRole("menuitem", { name: "Lihat rincian", exact: true }).click();
    const barangDialog = ownerPage.getByRole("dialog", { name: "Rincian · " + draf.nomor });
    await expect(barangDialog.getByRole("button", { name: "Tutup", exact: true })).toBeFocused();
    await expect(barangDialog.getByRole("columnheader")).toHaveText(["Nama barang", "Jumlah", "Satuan"]);
    await expect(barangDialog.getByText("Catatan", { exact: true })).toBeVisible();
    await buktiVisualP91(ownerPage, info, "dialog-barang");
    await ownerPage.keyboard.press("Escape");
    await expect(barangDialog).toBeHidden();
    await gambar(ownerPage, "pantau");
    await page.getByRole("button", { name: /^Pengumuman/ }).click();
    await page.getByRole("link", { name: /Tidak bisa diambil.*Konfirmasi laporan/ })
      .first().click();
    await expect(page).toHaveURL((url) => url.pathname === PO && url.searchParams.get("id") === draf.id);
    await page.getByRole("button", { name: "Konfirmasi Tidak bisa diambil" }).click();
    const keputusan = page.getByRole("dialog", { name: "Konfirmasi · " + draf.nomor });
    await expect(keputusan.getByText("Supplier P91 " + kode, { exact: true })).toBeVisible();
    await expect(keputusan.getByText("Bahan p91 " + kode, { exact: true })).toBeVisible();
    await expect(keputusan.getByText("Supplier tutup", { exact: true })).toBeVisible();
    await expect(keputusan.getByText("Barang siap besok", { exact: true })).toBeVisible();
    await buktiVisualP91(page, info, "konfirmasi-po", keputusan);
    await keputusan.getByRole("button", { name: "Siapkan foto bukti" }).click();
    const bukti = await keputusan.getByRole("link", { name: "Buka foto bukti" }).getAttribute("href");
    expect(Boolean(bukti) && (await page.request.get(bukti!)).ok()).toBe(true);
    const tungguHasil = Promise.withResolvers<void>();
    await page.route(rpcJadwal, async (route) => { await tungguHasil.promise; await route.continue(); }, { times: 1 });
    const muatKeputusan = page.waitForRequest(rpcJadwal);
    try {
      await keputusan.getByRole("button", { name: "Terima", exact: true }).click();
      await muatKeputusan;
      await expect(page.getByRole("status").filter({ hasText: "Konfirmasi pengambilan tersimpan." })).toHaveCount(1);
      await expect(panel.getByRole("button", { name: "Konfirmasi Tidak bisa diambil" })).toHaveCount(0);
    } finally { tungguHasil.resolve(); }
    await expect(panel.getByText(tujuan, { exact: true })).toBeVisible();
    await expect.poll(daftar).toEqual([expect.objectContaining({ status: "Dikecualikan" })]);
    await ownerPage.reload();
    await ownerPage.getByRole("searchbox", { name: "Cari dokumen atau asal" }).fill(draf.nomor);
    await expect(barisRiwayat.getByRole("cell", { name: /Dikecualikan/ })).toBeVisible();
    await barisRiwayat.getByRole("button", { name: "Aksi " + draf.nomor, exact: true }).click();
    await ownerPage.getByRole("menuitem", { name: "Koreksi", exact: true }).click();
    const koreksi = ownerPage.getByRole("dialog", { name: "Koreksi · " + draf.nomor });
    await expect(koreksi.getByRole("textbox", { name: "Alasan koreksi (wajib)" })).toBeVisible();
    await buktiVisualP91(ownerPage, info, "koreksi-ambil", koreksi);
  } finally {
    await Promise.allSettled([page.context().close(), catat.context().close(), ownerPage.context().close()]);
  }
});


test("Faktur lama dikonfirmasi lewat lonceng dan bukti tetap mengikuti pembuat Faktur", async ({ browser }, info) => {
  const kode = randomUUID().slice(0, 8);
  const [owner, pembuat, petugas, lain, penerima] = await Promise.all([
    sesiUji("qa-p91-lama-owner-" + kode, "owner", true),
    sesiUji("qa-p91-lama-buat-" + kode, "purchasing", true),
    sesiUji("qa-p91-lama-logistik-" + kode, "logistik", true),
    sesiUji("qa-p91-lama-lain-" + kode, "purchasing", true),
    sesiUji("qa-p91-lama-inventory-" + kode, "inventory", true),
  ]);
  const admin = aksesProduksi(owner.access_token);
  const [bahan, supplier] = await Promise.all([
    admin.rpc<string>("ck_simpan_bahan", { nama: "Bahan lama " + kode, sku: "P91-LAMA-" + kode,
      satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }] }),
    admin.rpc<string>("ck_simpan_supplier", { nama: "Supplier lama " + kode, telepon: "uji" }),
  ]);
  const pembuatFaktur = aksesProduksi(pembuat.access_token);
  const payload = { tanggal: hariProduksi, supplier_id: supplier,
    baris: [{ bahan_id: bahan, satuan: "kg", qty: 2, harga_satuan: 3000 }] };
  const dok = await pembuatFaktur.rpc<Dokumen>("ck_simpan_faktur", { ...payload, draf: true });
  expect(dok.status).toBe("Draf");
  const jadwal = await pembuatFaktur.rpc<Jadwal>("hrd_pengambilan_faktur", { id: dok.id });
  const profil = ["chromium-360", "chromium-1280", "webkit-360"].indexOf(info.project.name);
  const ruteReguler = { ...jadwal, pengecualian: Object.fromEntries(
    Object.keys(jadwal.pengecualian).map((tanggal) => [tanggal, "Tidak jalan"]),
  ) };
  const tanggalBatal = tanggalRute(ruteReguler, true, 28 + Math.max(0, profil) * 7);
  // Bentuk jadwal ini hanya dapat berasal dari Faktur yang dibuat sebelum P91.
  sqlP91(`insert into hrd.ambil_barang(faktur_id,tanggal,outlet_id)
    select (d->>'id')::uuid,(d->>'tanggal')::date,'00' from fixture`, { id: dok.id, tanggal: tanggalBatal });
  const halaman = await Promise.all([petugas, pembuat, lain]
    .map((akun) => browser.newPage({ ...info.project.use, storageState: storageUji(akun) })));
  const [lapor, putus, pembaca] = halaman;
  try {
    const rute = await admin.permintaan("rpc/hrd_simpan_rute", {
      mode: "pengecualian", tanggal: tanggalBatal, jenis: "Tidak jalan",
    });
    expect(rute.ok).toBe(true);
    const simpan = await aksesProduksi(penerima.access_token).rpc<Dokumen>("ck_simpan_faktur", { ...payload, id: dok.id });
    expect(simpan).toMatchObject({ id: dok.id, nomor: dok.nomor, status: "Diterima" });
    await aturUlangDariDokumen(putus, faktur + "?id=" + dok.id, jadwal);
    await expect(putus.getByRole("textbox", { name: "Nomor dokumen", exact: true })).toHaveValue(dok.nomor);
    sqlP91(`update hrd.ambil_barang a set tanggal=(statement_timestamp() at time zone 'Asia/Jakarta')::date
      from fixture where a.faktur_id=(d->>'id')::uuid`, dok);
    await lapor.addInitScript(() => {
      navigator.geolocation.getCurrentPosition = (_sukses, gagal) => gagal?.({ code: 1, message: "Uji GPS",
        PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 });
    });
    await lapor.goto(pengantaran);
    await lapor.getByRole("searchbox", { name: "Cari dokumen atau asal" }).fill(dok.nomor);
    await lapor.getByRole("button", { name: "Aksi " + dok.nomor, exact: true }).click();
    await lapor.getByRole("menuitem", { name: "Lihat rincian", exact: true }).click();
    await lapor.getByRole("dialog", { name: "Rincian · " + dok.nomor }).getByRole("button", { name: "Tidak bisa diambil", exact: true }).click();
    const bukti = lapor.getByRole("dialog", { name: "Tidak bisa diambil · " + dok.nomor });
    await bukti.getByRole("radio", { name: "Barang belum siap" }).click();
    await bukti.getByLabel("Keterangan").fill("Barang siap besok");
    const kirim = bukti.getByRole("button", { name: "Kirim laporan" });
    await kirim.click();
    await expect(bukti.getByText(/Lokasi tidak terbaca\./)).toBeVisible();
    await expect(kirim).toBeDisabled();
    await bukti.getByRole("button", { name: "Kembali", exact: true }).click();
    await bukti.getByLabel("Foto bukti (tidak wajib)", { exact: true }).setInputFiles(fotoP91);
    await expect(bukti.getByText(/Ganti foto/)).toBeVisible();
    await kirim.click();
    await bukti.getByLabel("Alasan lokasi (wajib)").fill("Izin GPS ditolak");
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
    await expect(dialog.getByText("Supplier lama " + kode, { exact: true })).toBeVisible();
    await expect(dialog.getByText("Bahan lama " + kode, { exact: true })).toBeVisible();
    await expect(dialog.getByText("Barang belum siap", { exact: true })).toBeVisible();
    await expect(dialog.getByText("Barang siap besok", { exact: true })).toBeVisible();
    await dialog.getByRole("button", { name: "Siapkan foto bukti" }).click();
    const href = await dialog.getByRole("link", { name: "Buka foto bukti" }).getAttribute("href");
    expect(Boolean(href) && (await putus.request.get(href!)).ok()).toBe(true);
    await dialog.getByRole("button", { name: "Tolak", exact: true }).click();
    await expect(putus.getByRole("region", { name: "Pengambilan barang" })).toContainText("Tidak terambil");
    expect(sqlP91("select total from ck.faktur f, fixture where f.id=(d->>'id')::uuid", dok)).toMatch(/^6000(?:\.0+)?$/);
  } finally {
    await Promise.all(halaman.map((page) => page.context().close()));
    const hapus = await admin.permintaan("rpc/hrd_simpan_rute", {
      mode: "pengecualian", tanggal: tanggalBatal, aksi: "hapus",
    });
    expect(hapus.ok).toBe(true);
  }
});
