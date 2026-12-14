import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { pilihTanggal } from "./pilih-tanggal";
import { klikAksiBilah } from "./bilah-aksi";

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

    await page.goto(faktur + "?po=" + draf.id);
    await expect(page.getByRole("region", { name: "Pengambilan barang", exact: true })).toContainText("Gudang Uji P91");
    await expect(page.getByRole("switch", { name: "Diambil tim Logistik" })).toHaveCount(0);
    await gambar(page, "faktur");
    await catat.goto("/head-office/ambil-barang/");
    await expect(catat).toHaveURL(new RegExp(checkpoint + "$"));
    const [item] = await daftar();
    await catat.evaluate(() => {
      navigator.geolocation.getCurrentPosition = (_sukses, gagal) => gagal?.({ code: 1, message: "Uji GPS", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 });
    });
    // Jika jadwal berikutnya belum hari ini, uji laporan lewat RPC sesuai aturan luar tanggal.
    const jadwalHariIni = tanggal === (await petugas.rpc<{ hari_ini: string }>("hrd_daftar_ambil", {})).hari_ini;
    if (jadwalHariIni) {
      const tabel = catat.getByRole("table", { name: "Ambil barang", exact: true });
      await tabel.getByRole("button", { name: "Tidak bisa diambil " + draf.nomor }).click();
      await catat.getByRole("radio", { name: "Supplier tutup" }).click();
      await catat.getByRole("button", { name: "Kirim laporan", exact: true }).click();
      const alasan = catat.getByRole("dialog", { name: "Lokasi tidak terbaca" });
      await expect(alasan.getByRole("button", { name: "Kirim", exact: true })).toBeDisabled();
      await alasan.getByLabel("Alasan lokasi").fill("Izin GPS ditolak");
      await alasan.getByRole("button", { name: "Kirim", exact: true }).click();
    } else {
      await petugas.rpc("hrd_lapor_ambil", { id: item.id, dari_po: true, hasil: "Tidak bisa diambil",
        alasan: "Supplier tutup", alasan_lokasi: "Izin GPS ditolak", konfirmasi_tanggal: true });
    }
    await expect.poll(daftar).toEqual([expect.objectContaining({ status: "Menunggu konfirmasi", alasan_lokasi: "Izin GPS ditolak" })]);
    await ownerPage.goto(checkpoint + "?tab=pantau");
    const riwayat = ownerPage.getByRole("table", { name: "Riwayat ambil barang", exact: true });
    await expect(riwayat.getByRole("row").filter({ hasText: draf.nomor })).toContainText("Perlu dicek");
    await gambar(ownerPage, "pantau");
    await ownerPage.goto(PO + "?id=" + draf.id);
    await ownerPage.getByRole("button", { name: "Konfirmasi Tidak bisa diambil" }).click();
    await ownerPage.getByRole("dialog").getByRole("button", { name: "Terima", exact: true }).click();
    await expect.poll(daftar).toEqual([expect.objectContaining({ status: "Dikecualikan" })]);
  } finally {
    await Promise.allSettled([page.context().close(), catat.context().close(), ownerPage.context().close()]);
  }
});
