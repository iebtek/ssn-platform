import { klikAksiBilah, periksaAksiBilah } from "./bilah-aksi";
import { lampirkanNotaUji } from "./p14b-nota-fixture";
import { cekJarakCetak, cekWarnaCetak } from "./cek-jarak-cetak";
import { pilihTanggal } from "./pilih-tanggal";
import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { tanpaPengecualianSnara, tungguTampilanStabil } from "./audit-aksesibilitas";
import { test, expect, type Locator } from "@playwright/test";
import { terbuangDenganFoto, unggahFotoUji } from "./p5-foto-fixture.mjs";
import { sesiUji, storagePeran } from "./local-auth.mjs";

async function api(role: "purchasing" | "hrd", alias: string) {
  const sesi = await sesiUji("qa-p4-" + alias, role, true);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  if (!/^http:\/\/127\.0\.0\.1:(54321|60101|60201|60301|60401|60501|60601|60701|60801)$/.test(url)) throw Error("Gunakan database lokal P4.");
  async function baca(path: string, data?: unknown) {
    const r = await fetch(url + "/rest/v1/" + path, {
      method: data === undefined ? "GET" : "POST",
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: "Bearer " + sesi.access_token,
        "Content-Type": "application/json",
      },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    if (!r.ok) throw Error("Permintaan " + path.split("?")[0] + " gagal: " + (await r.json()).message);
    return r.json();
  }
  return Object.assign(baca, { foto: (path: string) => unggahFotoUji(url, sesi, path) });
}
test("P4 · pembelian", async ({ page }, info) => {
  page.setDefaultTimeout(10000);
  const siap = expect.configure({ timeout: 20_000 });
  const kode = randomUUID().slice(0, 8);
  const call = await api("purchasing", kode);
  const rpc = (nama: string, data: unknown) => call("rpc/ck_" + nama, { data });
  const nama = "[C#2] Tepung " + kode,
    supplier = "[C#2] Supplier " + kode;
  const sid = await rpc("simpan_supplier", { nama: supplier, telepon: "0".repeat(10) });
  const bahan = await rpc("simpan_bahan", {
    nama,
    sku: kode,
    satuan: [
      { satuan: "g", sku: kode + "G", konversi_ke_dasar: 1, harga_beli: 12 },
      { satuan: "sak", sku: kode + "S", konversi_ke_dasar: 25000, harga_beli: 300000 },
    ],
  });
  const po = "/central-kitchen/purchase-order/",
    fp = "/central-kitchen/faktur-pembelian/";
  const tombol = (name: string) => page.getByRole("button", { name, exact: true });
  const tanggal = "2026-10-20";
  async function periksa() {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
      page.viewportSize()!.width,
    );
    await tungguTampilanStabil(page);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect((await tanpaPengecualianSnara(page, violations)).map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])])).toEqual([]);
  }
  async function cekPencatatCetak(cetak: Locator, nama: string) {
    const pasangan = cetak.locator(".ck-info-cetak > div")
      .filter({ has: page.getByText("Dibuat oleh", { exact: true }) });
    await expect(pasangan.locator("dd")).toHaveText("Manager");
    if (process.env.QA_SCREENSHOT === "p12g" && info.project.name.startsWith("chromium")) {
      const folder = "docs/modul/produksi-ck/qa-screenshot/p12g";
      await mkdir(folder, { recursive: true });
      await page.screenshot({ path: folder + "/cetak-" + nama + "-" + page.viewportSize()?.width + ".png" });
    }
  }
  async function buat(path: string) {
    await page.goto(path);
    await siap(tombol("Buat dokumen")).toBeEnabled();
    await tombol("Buat dokumen").click();
    await pilihTanggal(page, tanggal);
  }
  async function manual() {
    await page.getByRole("combobox", { name: "Supplier", exact: true }).click();
    await page.getByRole("option", { name: supplier }).click();
    await tombol("Atur Barang").click();
    await page.getByLabel("Cari barang").fill(nama);
    await page.getByRole("checkbox", { name: new RegExp(kode) }).check();
    await page.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
    const barisBarang = page.getByTestId("baris-barang");
    await expect(barisBarang).toHaveCount(1);
    await tombol("Atur Barang").click();
    await page.getByLabel("Cari barang").fill(nama);
    await page.getByRole("checkbox", { name: new RegExp(kode) }).uncheck();
    await page.getByRole("button", { name: "Terapkan (0)", exact: true }).click();
    await expect(barisBarang).toHaveCount(0);
    await tombol("Atur Barang").click();
    await page.getByLabel("Cari barang").fill(nama);
    await page.getByRole("checkbox", { name: new RegExp(kode) }).check();
    await page.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
    await expect(barisBarang).toHaveCount(1);
    await page.getByRole("combobox", { name: "Satuan", exact: true }).click();
    await page.getByRole("option", { name: "sak", exact: true }).click();
    await page
      .getByLabel(page.url().includes("faktur-pembelian") ? "Diterima" : "Jumlah", { exact: true })
      .fill("2");
  }
  async function simpan() {
    await tombol("Simpan Final").click();
    await expect(tombol("Batal")).toBeFocused();
    await tombol("Ya, Simpan").click();
    await periksaAksiBilah(page, "Void", (item) => siap(item).toBeEnabled());
    await expect(page.getByText(/tersimpan\./)).toBeVisible();
  }
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "dark"));
  await buat(po);
  await manual();
  const harga = page.getByLabel("Harga satuan", { exact: true });
  await harga.fill("");
  await harga.pressSequentially("111213");
  await expect(harga).toHaveValue("Rp111.213");
  await page.getByLabel("Catatan", { exact: true }).fill("Catatan uji PO");
  await tombol("Simpan Draf").click();
  await siap(tombol("Ubah")).toBeEnabled();
  await periksaAksiBilah(page, "Hapus", (item) => expect(item).toBeEnabled());
  await expect(tombol("Simpan Final")).toBeEnabled();
  await expect(tombol("Void")).toHaveCount(0);
  await expect(tombol("Cetak")).toHaveCount(0);
  await expect(page.getByLabel("Catatan", { exact: true })).toBeDisabled();
  const [draft] = await call("ck_purchase_order?supplier_id=eq." + sid);
  expect(draft.status).toBe("Draf");
  expect(draft.peran_pembuat).toBe("manager");
  await expect(harga).toHaveValue("Rp111.213");
  expect((await call("ck_purchase_order_baris?po_id=eq." + draft.id))[0].harga_satuan).toBe(111213);
  await expect(tombol("Buat Faktur Pembelian")).toHaveCount(0);
  await tombol("Ubah").click();
  await harga.fill("300000");
  await simpan();
  await periksa();
  await tombol("Cetak").click();
  await page.evaluate(() => {
    window.print = () => {
      document.documentElement.dataset.cetak = "ya";
    };
  });
  await tombol("Ya, Lanjutkan").click();
  await expect(page.locator("html")).toHaveAttribute("data-cetak", "ya");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".po-cetak")).toContainText(draft.nomor);
  await expect(page.locator(".po-cetak img")).toBeVisible();
  const cetak = page.locator(".po-cetak");
  await cekPencatatCetak(cetak, "po");
  await cekWarnaCetak(cetak);
  await expect(cetak.getByRole("columnheader")).toHaveText(["No", "Barang", "Jumlah", "Satuan", "Harga", "Subtotal"]);
  await cekJarakCetak(cetak.getByRole("table"), "Jumlah", "Satuan");
  for (const uang of ["Harga", "Subtotal"]) {
    await expect(cetak.getByRole("columnheader", { name: uang, exact: true })).toHaveCSS("text-align", "right");
  }
  await expect(cetak.locator("tbody tr").first().getByRole("cell").nth(4)).toHaveCSS("text-align", "right");
  await expect(cetak.locator("tbody tr").first().getByRole("cell").nth(5)).toHaveCSS("text-align", "right");
  await expect(cetak.locator(".ck-info-cetak")).toContainText("Catatan uji PO");
  if (info.project.name === "chromium-1280") {
    const pdf = await page.pdf({ preferCSSPageSize: true });
    expect(pdf.toString("latin1")).toMatch(/\/MediaBox\s*\[\s*0\s+0\s+59[45](?:\.\d+)?\s+84[12](?:\.\d+)?/);
  }
  await page.emulateMedia({ media: "screen" });
  const aksiPO = page.getByRole("region", { name: "Ringkasan" }).locator("button[data-aksi]");
  await expect(aksiPO).toHaveText(["Void", "Kirim ke WA", "Cetak", "Buat Faktur Pembelian"]);
  await page.getByRole("link", { name: "Kembali ke Purchase Order" }).click();
  await page.getByRole("textbox", { name: "Cari dokumen" }).fill(draft.nomor);
  await tombol("Aksi " + draft.nomor).click();
  await expect(page.getByRole("menuitem")).toHaveText([
    "Lihat detail",
    "Void",
    "Cetak",
    "Buat Faktur Pembelian",
    "Kirim ke WA",
  ]);
  await page.getByRole("menuitem", { name: "Lihat detail", exact: true }).click();
  const namaBarangFaktur = page.getByRole("table", { name: "Penerimaan Faktur", exact: true })
    .getByTestId("baris-barang").getByText(nama, { exact: true });
  async function penerimaan() {
    await buat(fp);
    await page.getByRole("combobox", { name: "Sumber" }).click();
    await page.getByRole("option", { name: "Dari PO", exact: true }).click();
    await page.getByRole("combobox", { name: "Purchase Order", exact: true }).click();
    await page.getByRole("option", { name: draft.nomor, exact: true }).click();
    await siap(namaBarangFaktur).toBeVisible();
    await expect(tombol("Atur Barang")).toHaveCount(0);
    await expect(tombol("Simpan Final")).toBeDisabled();
  }
  const statusPO = async () => (await call("ck_purchase_order?id=eq." + draft.id))[0].status;
  await tombol("Buat Faktur Pembelian").click();
  await expect(page).toHaveURL((url) => url.pathname === fp && url.searchParams.get("po") === draft.id);
  await siap(page.getByRole("combobox", { name: "Purchase Order", exact: true })).toContainText(
    draft.nomor,
  );
  await expect(page.getByLabel("Sumber", { exact: true })).toContainText("Dari PO");
  await siap(namaBarangFaktur).toBeVisible();
  await pilihTanggal(page, tanggal);
  await page.getByLabel("Diterima", { exact: true }).fill("3");
  await expect(tombol("Simpan Final")).toBeDisabled();
  await expect(page.getByLabel("Sisa", { exact: true })).toHaveValue("0");
  await page.getByLabel("Diterima", { exact: true }).fill("1");
  await lampirkanNotaUji(page);
  await tombol("Simpan Draf").click();
  await expect(tombol("Ubah")).toBeEnabled({ timeout: 20_000 });
  expect(await statusPO()).toBe("Menunggu");
  await expect(tombol("Void")).toHaveCount(0);
  await simpan();
  expect(await statusPO()).toBe("Diproses");
  await penerimaan();
  await page.getByLabel("Diterima", { exact: true }).fill("1");
  await lampirkanNotaUji(page);
  await periksa();
  await simpan();
  expect(await statusPO()).toBe("Diterima");
  await klikAksiBilah(page, "Void");
  await page.getByLabel("Alasan Void").fill("Koreksi penerimaan uji");
  const [barisSesudahVoid] = await Promise.all([
    page.waitForResponse((r) => new URL(r.url()).pathname.endsWith("/ck_faktur_baris") && r.ok()),
    tombol("Void dokumen").click(),
  ]);
  await barisSesudahVoid.finished();
  await expect(page.getByText("Dokumen berhasil di-Void.")).toBeVisible();
  expect(await statusPO()).toBe("Diproses");
  await expect(page.getByLabel("Sisa", { exact: true })).toHaveValue("25.000");
  await expect(tombol("Void")).toHaveCount(0);
  await buat(fp);
  await manual();
  await pilihTanggal(page, "2026-10-19");
  const nomorSupplier = "SUP-" + kode;
  await page.getByLabel("No. Faktur Supplier", { exact: true }).fill(nomorSupplier);
  await lampirkanNotaUji(page);
  await page.getByLabel("Total (Rp)", { exact: true }).fill("300000");
  await expect(page.getByText("= 50.000 g", { exact: true })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Sisa", exact: true })).toHaveCount(0);
  await simpan();
  await expect(page.getByText(/Faktur bertanggal mundur/)).toBeVisible();
  await periksa();
  await expect(page.getByLabel("No. Faktur Supplier", { exact: true })).toBeDisabled();
  await expect(page.getByLabel("No. Faktur Supplier", { exact: true })).toHaveValue(nomorSupplier);
  await expect(page.getByLabel("Supplier", { exact: true })).toHaveValue(supplier);
  await page.emulateMedia({ media: "print" });
  const cetakFaktur = page.locator(".faktur-cetak");
  await cekWarnaCetak(cetakFaktur);
  await cekPencatatCetak(cetakFaktur, "faktur");
  await expect(cetakFaktur).toContainText(nomorSupplier);
  await page.emulateMedia({ media: "screen" });
  const kartu = await call("ck_kartu_stok?item_id=eq." + bahan + "&tanggal=eq.2026-10-19");
  expect(kartu).toEqual([expect.objectContaining({ kolom_daftar: "Faktur", perubahan: 50000 })]);
  const [rekap] = await call("rpc/ck_rekap_stok?item_id=eq." + bahan, { mulai: "2026-10-19", akhir: "2026-10-19" });
  expect(rekap).toMatchObject({ masuk: 50000 });
  expect((await call("ck_daftar_stok?item_id=eq." + bahan))[0].harga_modal).toBe(8);
  await terbuangDenganFoto(call, {
    tanggal,
    baris: [{ item_id: bahan, qty: 60000, satuan: "g", alasan: "Lainnya", catatan: "Uji konsumsi stok" }],
  });
  await klikAksiBilah(page, "Void");
  await page.getByLabel("Alasan Void").fill("Koreksi uji");
  await tombol("Void dokumen").click();
  await expect(page.getByRole("alert").filter({ hasText: "minus" })).toContainText("minus");
  await expect(page.getByRole("alert").filter({ hasText: "minus" })).toContainText(nama);
  expect((await call("ck_daftar_stok?item_id=eq." + bahan))[0].saldo).toBe(15000);
  expect((await call("ck_riwayat_harga_bahan?bahan_id=eq." + bahan + "&void=eq.false")).length).toBe(2);
  const draf = { tanggal, supplier_id: sid, draf: true, baris: [] };
  const [a, b] = await Promise.all([rpc("simpan_po", draf), rpc("simpan_po", draf)]);
  expect(a.nomor).not.toBe(b.nomor);
  await page.goto(po);
  await tombol("Filter Supplier").click();
  await page.getByRole("option", { name: supplier, exact: true }).click();
  await page.keyboard.press("Escape");
  await tombol("Filter Status").click();
  await page.getByRole("option", { name: "Draf", exact: true }).click();
  await page.keyboard.press("Escape");
  await page.clock.setFixedTime(new Date(tanggal + "T05:00:00Z"));
  await tombol("Filter Tanggal").click();
  await tombol("Hari Ini").click();
  await tombol("Terapkan").click();
  await page.clock.setFixedTime(new Date());
  await expect(page.getByRole("table", { name: "Purchase Order" }).getByRole("row")).toHaveCount(3);
  await periksa();
  await tombol("Aksi " + a.nomor).click();
  await expect(page.getByRole("menuitem", { name: "Void", exact: true })).toHaveCount(0);
  await page.getByRole("menuitem", { name: "Hapus", exact: true }).click();
  const hapus = page.getByRole("alertdialog", { name: "Hapus draf Purchase Order" });
  await expect(hapus.getByRole("button", { name: "Batal", exact: true })).toBeFocused();
  await hapus.getByRole("button", { name: "Ya, hapus", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(a.nomor + " dihapus.");
  await expect(page.getByRole("table", { name: "Purchase Order" }).getByRole("row")).toHaveCount(2);
  expect(await call("ck_purchase_order?id=eq." + a.id)).toEqual([]);
  await tombol("Aksi " + b.nomor).click();
  await page.getByRole("menuitem", { name: "Lihat detail", exact: true }).click();
  await page.getByRole("link", { name: "Kembali ke Purchase Order" }).click();
  await expect(page.getByText(a.nomor + " dihapus.")).toHaveCount(0);

  await page.goto(fp);
  await page.getByRole("textbox", { name: "Cari dokumen" }).fill(nomorSupplier.toLowerCase());
  const [dicari] = await call("ck_faktur?nomor_supplier=eq." + nomorSupplier);
  const tabelFaktur = page.getByRole("table", { name: "Faktur Pembelian" });
  await siap(tabelFaktur.getByRole("cell", { name: dicari.nomor, exact: true })).toBeVisible();
  await expect(tabelFaktur.getByRole("row")).toHaveCount(2);

  const drafFaktur = await rpc("simpan_faktur", draf);
  await page.goto(fp + "?id=" + drafFaktur.id);
  await klikAksiBilah(page, "Hapus");
  await page.getByRole("alertdialog").getByRole("button", { name: "Ya, hapus" }).click();
  await siap(tombol("Buat dokumen")).toBeEnabled();
  expect(await call("ck_faktur?id=eq." + drafFaktur.id)).toEqual([]);
  const tanpaHarga = await api("hrd", "hrd-" + kode);
  for (const view of [
    "ck_purchase_order",
    "ck_purchase_order_baris",
    "ck_faktur",
    "ck_faktur_baris",
    "ck_daftar_stok",
    "ck_bahan_satuan",
    "ck_riwayat_harga_bahan",
  ]) {
    expect(await tanpaHarga(view + "?select=*")).toEqual([]);
  }
});

test("P4 · tautan langsung kedua dokumen", async ({ page, browser, baseURL, viewport }) => {
  const hasilMuat = expect.configure({ timeout: 20_000 });
  const kode = randomUUID().slice(0, 8);
  const call = await api("purchasing", kode);
  const supplier_id = await call("rpc/ck_simpan_supplier", {
    data: { nama: "[C#2] Tautan " + kode, telepon: "0".repeat(10) },
  });
  const data = { tanggal: "2026-11-10", supplier_id, draf: true, baris: [] };
  const hrd = await browser.newContext({ baseURL, viewport, storageState: await storagePeran("hrd") });
  try {
    const terbatas = await hrd.newPage();
    for (const [rpc, slug, judul] of [
      ["po", "purchase-order", "Purchase Order"],
      ["faktur", "faktur-pembelian", "Faktur Pembelian"],
    ]) {
      const doc = await call("rpc/ck_simpan_" + rpc, { data });
      const daftar = "/central-kitchen/" + slug + "/";
      const alamat = daftar + "?id=" + doc.id;
      await page.goto(alamat);
      await hasilMuat(page.getByRole("heading", { name: "Informasi Dokumen" })).toBeVisible();
      await expect(page.getByLabel("Nomor dokumen")).toHaveValue(doc.nomor);
      await page.reload();
      await hasilMuat(page.getByRole("button", { name: "Ubah" })).toBeVisible();
      await page.getByRole("link", { name: "Kembali ke " + judul }).click();
      await expect(page).toHaveURL(new URL(daftar, baseURL!).href);
      await hasilMuat(page.getByRole("button", { name: "Buat dokumen" })).toBeEnabled();
      for (const id of [randomUUID(), "bukan-id"]) {
        await page.goto(daftar + "?id=" + id);
        await hasilMuat(page.getByRole("alert").filter({ hasText: judul + " tidak ditemukan." })).toBeVisible();
        const kembali = page.getByRole("link", { name: "Kembali ke " + judul });
        await expect(kembali).toHaveAttribute("href", daftar);
        await kembali.click();
        await hasilMuat(page.getByRole("button", { name: "Buat dokumen" })).toBeEnabled();
      }
      await page.goto(alamat + "&stok=barang-uji");
      await hasilMuat(page.getByRole("link", { name: "Kembali ke Detail Stok" })).toHaveAttribute(
        "href",
        "/central-kitchen/inventori-stok/?stok=barang-uji",
      );
      await terbatas.goto(alamat);
      await expect(terbatas.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
      await expect(terbatas.getByText(doc.nomor, { exact: true })).toHaveCount(0);
      const area = terbatas.getByRole("link", { name: /^Kembali ke / });
      await expect(area).toHaveAttribute("href", "/head-office/");
      await area.click();
      await expect(terbatas).toHaveURL(new URL("/head-office/", baseURL!).href);
    }
  } finally {
    await hrd.close();
  }
});

test("P21f · gagal muat daftar pembelian menampilkan satu pesan", async ({ page }) => {
  const owner = await storagePeran("owner");
  await page.addInitScript((simpanan) => {
    for (const { name, value } of simpanan) localStorage.setItem(name, value);
  }, owner.origins[0].localStorage);
  for (const [slug, view] of [["purchase-order", "ck_purchase_order"], ["faktur-pembelian", "ck_faktur"]]) {
    const endpoint = "**/rest/v1/" + view + "?**";
    await page.route(endpoint, (route) => route.fulfill({ status: 503, body: "Uji gagal muat" }));
    await page.goto("/central-kitchen/" + slug + "/");
    const galat = page.getByRole("alert").filter({ hasText: "Data belum berhasil dimuat" });
    await expect(galat).toHaveCount(1);
    await expect(galat.getByRole("button", { name: "Coba lagi" })).toBeVisible();
    await expect(page.getByText("Dokumen tidak ditemukan.", { exact: true })).toHaveCount(0);
    await page.unroute(endpoint);
  }
});
