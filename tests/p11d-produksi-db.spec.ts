import { klikAksiBilah } from "./bilah-aksi";
import { cariDaftarLog, tungguDaftarLog } from "./siap-daftar-log";
import { expect, test, type Page } from "@playwright/test";
import { sesiUji, storagePeran } from "./local-auth.mjs";
import { cekKartuBarangHP } from "./cek-kartu-barang-hp";
import { aksesProduksi, fixtureProduksi, hariProduksi, pilihTanggalRencana, simpanRencanaLayar, tanggalRencana } from "./fixture-produksi-db";

const CK = "/central-kitchen/";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const foto = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aEksAAAAASUVORK5CYII=", "base64");

async function gambar(page: Page, nama: string) {
  const lebar = page.viewportSize()!.width;
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (process.env.P11D_GAMBAR) {
    if (nama === "packing") {
      await page.getByRole("heading", { name: "Foto", exact: true }).evaluate((el) => el.scrollIntoView({ block: "center" }));
    } else {
      await page.evaluate(() => document.querySelector("main > .overflow-y-auto")?.scrollTo(0, 0));
    }
    await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p11d/" + nama + "-" + lebar + ".png", animations: "disabled" });
  }
}

test("P11d · Inventory menyimpan Rencana dan Log, Tidak layak, lalu membalik stok", async ({ browser, viewport, baseURL }, info) => {
  const uji = await fixtureProduksi();
  const tanggal = await tanggalRencana(uji, info);
  const context = await browser.newContext({ storageState: await storagePeran("inventory"), viewport, baseURL });
  const page = await context.newPage();
  const aksi = (nama: string) => tombol(page, nama);
  const isi = (nama: string) => page.getByRole("textbox", { name: nama, exact: true });
  const pesan = (text: string | RegExp) => expect(page.getByRole("status").filter({ hasText: text })).toBeVisible();
  async function konfirmasi(nama: string, pilihan = "Ya, Simpan") {
    await aksi(nama).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("status").filter({ hasText: "Memeriksa patokan opname…" })).toBeHidden({ timeout: 15_000 });
    await dialog.getByRole("button", { name: pilihan, exact: true }).click();
  }
  try {
    await page.goto(CK + "rencana-produksi/");
    await aksi("Buat Rencana").click();
    await pilihTanggalRencana(page, tanggal);
    await aksi("Atur Produk").click();
    const dialog = page.getByRole("dialog", { name: "Atur Produk" });
    await dialog.getByRole("checkbox", { name: uji.nama, exact: true }).check();
    await dialog.getByRole("checkbox", { name: uji.namaSub, exact: true }).check();
    await dialog.getByRole("button", { name: "Terapkan", exact: true }).click();
    await isi("Jumlah " + uji.namaPacking + " " + uji.nama).fill("5");
    const idDraf = await simpanRencanaLayar(page, aksi("Simpan Draf"), tanggal, "Draf");
    await pesan("Draf Rencana tersimpan.");
    await expect(isi("PIC " + uji.nama)).toHaveValue("");
    await aksi("Simpan").click();
    await expect(page.getByRole("alert").filter({ hasText: "Isi PIC" })).toBeVisible();
    for (const nama of [uji.nama, uji.namaSub]) {
      const pic = isi("PIC " + nama);
      await pic.scrollIntoViewIfNeeded();
      await pic.fill("Tim uji");
      await expect(pic).toHaveAccessibleDescription("7/40");
    }
    expect(await simpanRencanaLayar(page, aksi("Simpan"), tanggal, "Aktif")).toBe(idDraf);
    await pesan("Rencana produksi tersimpan.");
    await expect(page.getByRole("table", { name: "Total Kebutuhan Bahan" })).toContainText(uji.namaBahan);
    await expect(page.getByRole("table", { name: "Produk yang Dimasak" })).toContainText("Sisa belum dikemas ± 50 g");
    if (viewport?.width === 360) await cekKartuBarangHP(page.getByRole("table", { name: "Produk yang Dimasak" }));
    await gambar(page, "rencana");

    await page.goto(CK + "log-produksi/");
    await cariDaftarLog(page, uji.nama);
    await aksi("Catat hasil masak " + uji.nama).click();
    await expect(page.getByRole("status").filter({ hasText: /akan minus/ })).toBeVisible();
    await isi("Hasil Real").fill("100");
    await konfirmasi("Simpan hasil masak");
    await pesan(/tersimpan sebagai Dimasak.*minus/);
    expect(await uji.saldo(uji.bahan)).toBe(-30);
    expect(await uji.saldo(uji.produkId)).toBe(100);
    await aksi("Ubah hasil masak").click();
    await isi("Hasil Real").fill("110");
    await isi("Berat sebelum diproses " + uji.namaBahan).fill("70");
    await konfirmasi("Simpan hasil masak");
    await pesan("Koreksi hasil masak tersimpan.");
    expect(await uji.saldo(uji.bahan)).toBe(-20);
    expect(await uji.saldo(uji.produkId)).toBe(110);

    await page.goto(CK + "rencana-produksi/");
    const daftar = page.getByRole("table", { name: "Rencana Produksi", exact: true });
    await page.getByRole("textbox", { name: "Cari tanggal atau produk" }).fill(uji.nama);
    await daftar.getByRole("row").filter({ hasText: uji.nama }).getByRole("button", { name: /Lihat rencana/ }).click();
    await klikAksiBilah(page, "Void");
    const voidRencana = page.getByRole("alertdialog", { name: "Void Rencana?" });
    await expect(voidRencana).toContainText(uji.namaSub);
    await voidRencana.getByRole("textbox", { name: "Alasan Void" }).fill("Jadwal berubah");
    await voidRencana.getByRole("button", { name: "Void Rencana" }).click();
    await pesan(/1 produk dibatalkan/);
    await expect(page.getByRole("table", { name: "Produk yang Dimasak" })).toContainText("Jadwal berubah");

    await page.goto(CK + "log-produksi/");
    await cariDaftarLog(page, uji.nama);
    await aksi("Lihat " + uji.nama).click();
    await expect(isi("Layak jual " + uji.namaPacking)).toHaveValue("5");
    await isi("Layak jual " + uji.namaPacking).fill("4");
    await isi("Tidak layak " + uji.namaPacking).fill("1");
    await aksi("Simpan packing").click();
    const galatCatatanQC = page.getByRole("alert").filter({ hasText: "Isi Catatan" });
    await expect(galatCatatanQC).toBeVisible();
    await isi("Catatan").fill("Wadah bocor");
    await expect(galatCatatanQC).toBeHidden();
    await aksi("Simpan packing").click();
    await expect(page.getByRole("alert").filter({ hasText: "minimal 1 foto" })).toBeVisible();
    await page.locator('input[type="file"][accept="image/*"]').setInputFiles({ name: "uji.png", mimeType: "image/png", buffer: foto });
    await expect(page.getByRole("img", { name: "Foto QC 1" })).toBeVisible();
    await gambar(page, "packing");
    await konfirmasi("Simpan packing");
    await pesan(/Packing ke-1 tersimpan.*Tidak layak/);
    expect(await uji.saldo(uji.varian)).toBe(4);
    expect(await uji.saldo(uji.produkId)).toBe(60);
    expect(await uji.saldo(uji.wadah)).toBe(15);
    const fotoTersimpan = page.getByRole("img", { name: "Foto QC 1" });
    await expect.poll(() => fotoTersimpan.evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await konfirmasi("Selesaikan Log", "Selesaikan");
    await pesan("Log Produksi selesai.");
    await expect(page.locator("[data-ringkasan]")).toContainText("Lebih dari standar +10 g");
    await gambar(page, "log-selesai");

    const tautanQC = page.getByRole("link", { name: /^Stok Terbuang ST-/ });
    const nomorQC = (await tautanQC.innerText()).replace("Stok Terbuang ", "");
    await tautanQC.click();
    await expect(page.getByRole("heading", { name: "Stok Terbuang", exact: true })).toBeVisible();
    await expect(page.getByRole("table", { name: /Barang, Stok Tersedia/ }).getByRole("textbox", { name: /^Alasan / })).toHaveValue("Tidak layak");
    await expect(aksi("Void")).toHaveCount(0);
    const rujukan = page.getByRole("link", { name: /^Log LP-/ });
    await expect(rujukan).toBeVisible();
    await gambar(page, "stok-terbuang");
    await page.getByRole("link", { name: "Kembali ke Stok Terbuang" }).click();
    const rujukanDaftar = page.getByRole("row").filter({ hasText: nomorQC }).getByRole("link", { name: /^Log LP-/ });
    await page.getByRole("textbox", { name: "Cari nomor atau barang" }).fill(nomorQC);
    await expect(rujukanDaftar).toBeVisible();
    await rujukanDaftar.click();
    await expect(page.getByRole("heading", { name: "Ringkasan Tahap" })).toBeVisible();
    await klikAksiBilah(page, "Void");
    const voidLog = page.getByRole("alertdialog", { name: "Void Log Produksi?" });
    await voidLog.getByRole("textbox", { name: "Alasan Void" }).fill("Koreksi catatan uji");
    await voidLog.getByRole("button", { name: "Void Log" }).click();
    await pesan("Log Produksi di-Void.");
    expect(await uji.saldo(uji.bahan)).toBe(50);
    expect(await uji.saldo(uji.produkId)).toBe(0);
    expect(await uji.saldo(uji.varian)).toBe(0);
    expect(await uji.saldo(uji.wadah)).toBe(20);
  } finally {
    await context.close();
  }
});

test("P11d · Owner dan Manager boleh mencatat Log di luar Rencana, HRD ditolak", async () => {
  const uji = await fixtureProduksi();
  for (const peran of ["owner", "manager", "hrd"]) {
    const sesi = await sesiUji("qa-p11d-peran-" + peran, peran, true);
    const { permintaan, rpc } = aksesProduksi(sesi.access_token);
    if (peran === "hrd") {
      for (const nama of ["ck_rencana", "ck_log_produksi", "ck_simpan_log_masak", "ck_data_produksi"]) {
        const respons = await permintaan("rpc/" + nama, {});
        expect(respons.status).toBe(403);
        expect((await respons.json()).message).toBe("AKSES_DITOLAK");
      }
    } else {
      const hasil = await rpc<{ id: string }>("ck_simpan_log_masak", { produk_id: uji.subId, tanggal: hariProduksi, batch: 1, hasil_real: 100 });
      await rpc("ck_selesaikan_log", { id: hasil.id });
      const log = await rpc<{ status: string }[]>("ck_log_produksi", { id: hasil.id });
      expect(log[0].status).toBe("Selesai");
      await rpc("ck_void_log", { id: hasil.id, alasan_void: "Selesai uji akses" });
    }
  }
});

test.describe("Masak pada tanggal opname", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

  test("P11d · peringatan Telat Input dan saldo opname tetap", async ({ page }) => {
    const uji = await fixtureProduksi();
    const kemarin = new Date(hariProduksi + "T00:00:00Z");
    kemarin.setUTCDate(kemarin.getUTCDate() - 1);
    for (const tanggal of [kemarin.toISOString().slice(0, 10), hariProduksi]) {
      await uji.rpc("ck_simpan_opname", { tanggal, baris: [{ item_id: uji.bahan, rincian_satuan: { g: 50 } }] });
    }
    await page.goto(CK + "log-produksi/");
    await tungguDaftarLog(page);
    await tombol(page, "Di luar rencana").click();
    await page.getByRole("combobox", { name: "Produk", exact: true }).click();
    await page.getByRole("option", { name: uji.nama, exact: true }).click();
    await page.getByRole("textbox", { name: "Hasil Real", exact: true }).fill("100");
    await tombol(page, "Simpan hasil masak").click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog.getByText(/Selisihnya dicatat sebagai Telat Input/)).toBeVisible();
    await dialog.getByRole("button", { name: "Ya, Simpan" }).click();
    await expect(page.getByRole("status").filter({ hasText: "tersimpan sebagai Dimasak" })).toBeVisible();
    expect(await uji.saldo(uji.bahan)).toBe(50);
  });
});
