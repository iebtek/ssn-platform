import { klikAksiBilah } from "./bilah-aksi";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { sesiUji, storagePeran } from "./local-auth.mjs";

const ck = "/central-kitchen/";
const hargaProduk = ck + "harga-produk/";
const penjualan = ck + "penjualan-ke-outlet/";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const rupiah = (n: number) => "Rp" + new Intl.NumberFormat("id-ID").format(n);
type Peran = "owner" | "manager" | "inventory" | "hrd";

async function bukti(page: Page, nama: string) {
  if (!process.env.P11E_GAMBAR) return;
  await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p11e/" + nama + "-" + page.viewportSize()!.width + ".png",
    animations: "disabled", scale: "css" });
}

async function api(peran: Peran, alias: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:(54321|60101|60201|60301|60401|60501|60601|60701|60801)$/.test(url))
    throw new Error("P11e membutuhkan Supabase lokal.");
  const sesi = await sesiUji("qa-p11e-" + peran + "-" + alias, peran, true);
  async function baca(jalur: string, data?: object) {
    return fetch(url + "/rest/v1/" + jalur, {
      method: data === undefined ? "GET" : "POST",
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + sesi.access_token,
        "Content-Type": "application/json" },
      body: data === undefined ? undefined : JSON.stringify({ data }),
    });
  }
  async function rpc<T>(nama: string, argumen: object) {
    const respons = await baca("rpc/" + nama, argumen);
    expect(respons.ok, nama + " · " + respons.status).toBe(true);
    return await respons.json() as T;
  }
  return { baca, rpc };
}

async function fixture() {
  const kode = randomUUID().slice(0, 8);
  const owner = await api("owner", kode);
  const nama = "[Contoh] Barang " + kode;
  const pembeli = "[Contoh] Pembeli " + kode;
  const id = await owner.rpc<string>("ck_simpan_bahan", {
    nama, sku: "P11E-" + kode, bisa_dijual: true,
    satuan: [{ satuan: "pcs", konversi_ke_dasar: 1 }],
  });
  const pembeliId = await owner.rpc<string>("ck_simpan_pembeli", { nama: pembeli, telepon: "uji" });
  const kemarin = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date(Date.now() - 86_400_000));
  await owner.rpc("ck_simpan_opname", { tanggal: kemarin, baris: [{ item_id: id, rincian_satuan: { pcs: 5 } }] });
  const dataHarga = (harga: number) => ({ jenis_item: "bahan", item_id: id, harga });
  const ubahHarga = (harga: number) => owner.rpc("ck_ubah_harga_jual", dataHarga(harga));
  await ubahHarga(12000);
  async function saldo() {
    const respons = await owner.baca("ck_stok_saldo?select=saldo&item_id=eq." + id);
    expect(respons.ok).toBe(true);
    return (await respons.json())[0].saldo;
  }
  return { kode, owner, id, nama, pembeli, pembeliId, ubahHarga, dataHarga, saldo };
}

async function buatNota(page: Page, nama: string, pembeli: string, jumlah: string) {
  await page.goto(penjualan);
  await tombol(page, "Buat dokumen").click();
  await page.getByRole("combobox", { name: /Pembeli/ }).click();
  await page.getByRole("option", { name: pembeli, exact: true }).click();
  await tombol(page, "Atur Barang").click();
  const dialog = page.getByRole("dialog", { name: "Atur Barang" });
  await dialog.getByRole("searchbox", { name: "Cari barang untuk dijual" }).fill(nama);
  await dialog.getByRole("checkbox", { name: nama, exact: true }).check();
  await tombol(page, "Terapkan (1)").click();
  await page.getByLabel("Jumlah " + nama, { exact: true }).fill(jumlah);
}

async function simpanDraf(page: Page) {
  await tombol(page, "Simpan Draf").click();
  const pesan = page.getByRole("status").filter({ hasText: "tersimpan sebagai draf." });
  await expect(pesan).toBeVisible();
  return (await pesan.innerText()).split(" ")[0];
}

async function bukaNota(page: Page, nomor: string) {
  await page.goto(penjualan);
  await page.getByRole("searchbox", { name: "Cari penjualan" }).fill(nomor);
  const row = page.getByRole("row").filter({ hasText: nomor });
  await expect(row).toBeVisible();
  const aksi = row.getByRole("button", { name: "Aksi " + nomor, exact: true });
  if (await aksi.count()) {
    await aksi.click();
    await page.getByRole("menuitem", { name: "Lihat detail", exact: true }).click();
  } else {
    await row.getByRole("button", { name: "Lihat detail " + nomor, exact: true }).click();
  }
  await expect(page.locator("[data-kepala-detail]")).toContainText(nomor);
}

test("P11e · Owner menyimpan harga, Manager dan Inventory hanya membaca, HRD ditolak", async ({ browser, baseURL }, info) => {
  const f = await fixture();
  for (const peran of ["owner", "manager", "inventory", "hrd"] as const) {
    const context = await browser.newContext({ baseURL, storageState: await storagePeran(peran), viewport: info.project.use.viewport });
    try {
      const page = await context.newPage();
      await page.goto(hargaProduk);
      const tabel = page.getByRole("table", { name: "Harga Produk" });
      const input = page.getByLabel("Harga Jual " + f.nama, { exact: true });
      if (peran === "owner") {
        await page.getByRole("searchbox", { name: "Cari barang" }).fill(f.nama);
        await expect(input).toHaveValue("12.000");
        await input.fill("14000");
        await page.getByRole("button", { name: /^Simpan( perubahan)?$/ }).click();
        await expect(page.getByRole("status").filter({ hasText: "Harga jual tersimpan." })).toBeVisible();
        await page.reload();
        await page.getByRole("searchbox", { name: "Cari barang" }).fill(f.nama);
        await expect(input).toHaveValue("14.000");
        await bukti(page, "harga-produk");
      } else {
        const hak = await api(peran, f.kode);
        const respons = await hak.baca("rpc/ck_ubah_harga_jual", f.dataHarga(15000));
        expect(respons.status).toBe(403);
        if (peran === "hrd") {
          const baca = await hak.baca("ck_harga_produk?item_id=eq." + f.id);
          expect(await baca.json()).toEqual([]);
          await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu", exact: true })).toBeVisible();
        } else {
          await page.getByRole("searchbox", { name: "Cari barang" }).fill(f.nama);
          await expect(tabel.getByRole("cell", { name: rupiah(14000), exact: true })).toBeVisible();
          await expect(input).toHaveCount(0);
        }
      }
    } finally {
      await context.close();
    }
  }
});

test("P11e · Draf otomatis menyegarkan harga, Final minus memberi peringatan, Void mengembalikan saldo", async ({ browser, baseURL }, info) => {
  const f = await fixture();
  const context = await browser.newContext({ baseURL, storageState: await storagePeran("inventory"), viewport: info.project.use.viewport });
  try {
    const page = await context.newPage();
    await buatNota(page, f.nama, f.pembeli, "7");
    const nomor = await simpanDraf(page);
    expect(await f.saldo()).toBe(5);
    await f.ubahHarga(15000);
    await bukaNota(page, nomor);
    await tombol(page, "Simpan Final").click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog.getByRole("table", { name: "Stok kurang" })).toContainText(f.nama);
    await dialog.getByRole("button", { name: "Tetap Final" }).click();
    await expect(page.getByRole("status").filter({ hasText: /Harga diperbarui.*Rp12\.000.*Rp15\.000/ })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "Stok minus: " + f.nama + " 2 pcs" })).toBeVisible();
    await bukti(page, "pesan-final");
    expect(await f.saldo()).toBe(-2);
    await klikAksiBilah(page, "Void");
    await page.getByLabel("Alasan Void").fill("Uji pembatalan");
    await tombol(page, "Void dokumen").click();
    await expect(page.getByRole("status").filter({ hasText: nomor + " dibatalkan." })).toBeVisible();
    expect(await f.saldo()).toBe(5);
    await buatNota(page, f.nama, f.pembeli, "1");
    const draf = await simpanDraf(page);
    await klikAksiBilah(page, "Hapus");
    await tombol(page, "Ya, hapus").click();
    await expect(page.getByRole("status").filter({ hasText: draf + " dihapus." })).toBeVisible();
    expect(await f.saldo()).toBe(5);
  } finally {
    await context.close();
  }
});

test("P11e · harga manual Manager bertahan saat Inventory melanjutkan dan Pembeli tetap terlindungi", async ({ browser, baseURL }, info) => {
  const f = await fixture();
  const buat = (peran: Peran) => storagePeran(peran).then((storageState) =>
    browser.newContext({ baseURL, storageState, viewport: info.project.use.viewport }));
  const manager = await buat("manager");
  const inventory = await buat("inventory");
  try {
    const page = await manager.newPage();
    await buatNota(page, f.nama, f.pembeli, "2");
    await page.getByLabel("Harga Jual " + f.nama, { exact: true }).fill("13000");
    const nomor = await simpanDraf(page);
    await f.ubahHarga(16000);
    const pelanjut = await inventory.newPage();
    await bukaNota(pelanjut, nomor);
    await tombol(pelanjut, "Ubah").click();
    await expect(pelanjut.getByLabel("Harga Jual " + f.nama, { exact: true })).toHaveCount(0);
    await expect(pelanjut.getByRole("table", { name: "Barang Dijual" }).getByRole("cell", { name: "Rp13.000", exact: true })).toBeVisible();
    await expect(pelanjut.getByText(/harga diubah dari Rp12\.000/)).toBeVisible();
    await tombol(pelanjut, "Simpan Final").click();
    await tombol(pelanjut, "Ya, Simpan").click();
    await expect(pelanjut.getByRole("status").filter({ hasText: nomor + " tersimpan." })).toBeVisible();
    expect(await f.saldo()).toBe(3);
    await f.owner.rpc("ck_simpan_pembeli", { id: f.pembeliId, nama: f.pembeli + " Baru", telepon: "uji-baru" });
    await bukaNota(pelanjut, nomor);
    await tombol(pelanjut, "Kirim ke WA").click();
    const wa = pelanjut.getByRole("dialog", { name: "Kirim Nota ke WhatsApp" });
    await expect(wa.getByRole("textbox", { name: /Penerima/ })).toHaveValue("uji");
    await tombol(pelanjut, "Batal").click();
    await pelanjut.emulateMedia({ media: "print" });
    await expect(pelanjut.locator(".nota-outlet").getByText(f.pembeli, { exact: true })).toBeVisible();
    await expect(pelanjut.locator(".nota-outlet")).toContainText("Rp26.000");
    await expect(pelanjut.locator(".nota-outlet").locator("dl > div").filter({ hasText: "Dibuat oleh" }).locator("dd"))
      .toHaveText("Manager");
    if (process.env.P11E_CETAK_GAMBAR && info.project.name.startsWith("chromium")) {
      const lebar = pelanjut.viewportSize()!.width;
      await pelanjut.setViewportSize({ width: 794, height: 1123 });
      await pelanjut.locator(".nota-outlet").screenshot({
        path: "docs/modul/produksi-ck/qa-screenshot/p11e/cetak-nota-" + lebar + ".png", animations: "disabled", scale: "css",
      });
    }
    await page.goto(ck + "data-pembeli/");
    await page.getByRole("searchbox", { name: "Cari", exact: true }).fill(f.pembeli);
    await tombol(page, "Hapus " + f.pembeli + " Baru").click();
    await tombol(page, "Ya, hapus").click();
    const ditolak = page.getByRole("alertdialog", { name: "Pembeli tidak bisa dihapus", exact: true });
    await expect(ditolak).toContainText("Masih dipakai");
    await expect(ditolak).toContainText("Pembeli sudah dipakai di Penjualan.");
    await expect(ditolak).toContainText("Nonaktifkan pembeli.");
    await bukti(page, "hapus-pembeli");
  } finally {
    await Promise.all([manager.close(), inventory.close()]);
  }
});

test("P11e · tautan UUID membuka Nota yang tepat dan dapat kembali ke daftar", async ({ browser, baseURL }, info) => {
  const f = await fixture();
  const tanggal = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
  const draf = (qty: number) => f.owner.rpc<{ id: string; nomor: string }>("ck_simpan_penjualan", {
    tanggal, pembeli_id: f.pembeliId, baris: [{ jenis_item: "bahan", item_id: f.id, qty }],
  });
  const target = await draf(2);
  const lain = await draf(3);
  const context = await browser.newContext({ baseURL, storageState: await storagePeran("inventory"), viewport: info.project.use.viewport });
  try {
    const page = await context.newPage();
    await page.goto(penjualan + "?id=" + target.id);
    const kepala = page.locator("[data-kepala-detail]");
    await expect(kepala).toContainText(target.nomor);
    await expect(kepala).not.toContainText(lain.nomor);
    await expect(page.getByRole("table", { name: "Barang Dijual" })).toContainText(f.nama);
    await page.reload();
    await expect(kepala).toContainText(target.nomor);
    await page.getByRole("link", { name: "Kembali ke Penjualan", exact: true }).click();
    await expect(page).toHaveURL(penjualan);
    await expect(page.getByRole("table", { name: "Penjualan", exact: true })).toBeVisible();
  } finally {
    await context.close();
  }
});
