import { klikAksiBilah, periksaAksiBilah } from "./bilah-aksi";
import { dataFotoNotaUji, lampirkanNotaUji } from "./p14b-nota-fixture";
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { terbuangDenganFoto, unggahFotoUji } from "./p5-foto-fixture.mjs";
import { pilihTanggal } from "./pilih-tanggal";

const po = "/central-kitchen/purchase-order/";
const faktur = "/central-kitchen/faktur-pembelian/";

test("Alur pembelian CK dari PO sampai stok dan Void Faktur", async ({ browser }, info) => {
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-alur-p4-" + kode, "purchasing", true);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;

  const call = Object.assign(
    async (path: string, data?: unknown) => {
      const hasil = await fetch(url + "/rest/v1/" + path, {
        method: data === undefined ? "GET" : "POST",
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          Authorization: "Bearer " + sesi.access_token,
          "Content-Type": "application/json",
        },
        body: data === undefined ? undefined : JSON.stringify(data),
      });
      if (!hasil.ok) throw new Error(path.split("?")[0] + " gagal: " + (await hasil.json()).message);
      return hasil.json();
    },
    { foto: (path: string) => unggahFotoUji(url, sesi, path) },
  );
  const rpc = (nama: string, data: unknown) => call("rpc/ck_" + nama, { data });
  const nama = "[C#2] Tepung " + kode;
  const namaLain = "[C#2] Bumbu " + kode;
  const pemasok = "[C#2] Supplier " + kode;
  const supplier_id = await rpc("simpan_supplier", { nama: pemasok, telepon: "0".repeat(10) });
  const buatBahan = (nama: string, sku: string, sak = false) =>
    rpc("simpan_bahan", {
      nama,
      sku,
      satuan: [
        { satuan: "g", konversi_ke_dasar: 1, harga_beli: 10 },
        ...(sak ? [{ satuan: "sak", konversi_ke_dasar: 25000, harga_beli: 250000 }] : []),
      ],
    });
  const bahan = await buatBahan(nama, kode + "A", true);
  const bahanLain = await buatBahan(namaLain, kode + "B");
  const tanggal = "2026-11-27";
  const sebelum = "2026-11-26";
  const sesudah = "2026-11-28";
  const kartuStok = () => call("ck_kartu_stok?item_id=eq." + bahan);
  const riwayatHarga = () =>
    call("ck_riwayat_harga_bahan?bahan_id=eq." + bahan + "&void=eq.false&order=tanggal.asc");
  async function saldo(saldo: number, modal: number) {
    const [item] = await call("ck_daftar_stok?item_id=eq." + bahan);
    expect(item).toMatchObject({ saldo, harga_modal: modal });
  }

  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(sesi) });
  try {
    const page = await context.newPage();
    async function tangkap(nama: string) {
      if (process.env.P4_SCREENSHOTS && info.project.name.startsWith("chromium")) {
        if (page.viewportSize()!.width === 360 && nama !== "void-ditolak") {
          await page
            .getByTestId("baris-barang")
            .first()
            .evaluate((el) => el.scrollIntoView({ block: "center" }));
        }
        await page.screenshot({
          path: `docs/modul/produksi-ck/qa-screenshot/p4/alur-${info.project.name}-${nama}.png`,
          animations: "disabled",
        });
      }
    }
    const tombol = (name: string) => page.getByRole("button", { name, exact: true });
    const baris = (barang: string) => page.getByTestId("baris-barang").filter({ hasText: barang });
    async function tambahBarang(daftar: string[]) {
      await tombol("Atur Barang").click();
      for (const barang of daftar) {
        await page.getByLabel("Cari barang").fill(barang);
        await page.getByRole("checkbox", { name: new RegExp(barang.split(" ").slice(1).join(" ")) }).check();
      }
      await tombol("Terapkan (" + daftar.length + ")").click();
    }
    async function bukaForm(alamat: string) {
      await page.goto(alamat);
      await tombol("Buat dokumen").click();
      await page.getByRole("combobox", { name: "Supplier", exact: true }).click();
      await page.getByRole("option", { name: pemasok, exact: true }).click();
    }
    async function simpanFinal(aksiDetail = "Void") {
      await tombol("Simpan Final").click();
      await expect(tombol("Batal")).toBeFocused();
      await tombol("Ya, Simpan").click();
      await periksaAksiBilah(page, aksiDetail, (item) => expect(item).toBeEnabled({ timeout: 20_000 }));
      await expect(page.getByText(/tersimpan\./)).toBeVisible();
    }
    async function mulaiVoid() {
      await klikAksiBilah(page, "Void");
      await page.getByLabel("Alasan Void").fill("Koreksi uji pembelian");
      await tombol("Void dokumen").click();
    }
    const pilihSak = async (barang: string) => {
      await baris(barang).getByRole("combobox", { name: "Satuan", exact: true }).click();
      await page.getByRole("option", { name: "sak", exact: true }).click();
    };

    await bukaForm(po);
    await pilihTanggal(page, tanggal);
    await expect(page.getByLabel("Nomor dokumen")).toHaveValue("");
    await tambahBarang([nama, namaLain]);
    await pilihSak(nama);
    await baris(nama).getByLabel("Jumlah", { exact: true }).fill("2");
    await baris(namaLain).getByLabel("Jumlah", { exact: true }).fill("1");
    await simpanFinal("Cetak");
    const [pesanan] = await call("ck_purchase_order?supplier_id=eq." + supplier_id);
    expect(pesanan).toMatchObject({ nomor: /^PO-20261127-\d+$/, status: "Menunggu" });
    const statusPO = async () => (await call("ck_purchase_order?id=eq." + pesanan.id))[0].status;
    const [pesanTepung] = await call(
      "ck_purchase_order_baris?po_id=eq." + pesanan.id + "&bahan_id=eq." + bahan,
    );
    expect(pesanTepung).toMatchObject({ qty: 2, qty_dasar: 50000, satuan: "sak" });
    await expect(page.getByLabel("Nomor dokumen")).toHaveValue(pesanan.nomor);

    await tangkap("detail-po");
    await page.evaluate(() => {
      window.print = () => {
        document.documentElement.dataset.cetak = "ya";
      };
    });
    await tombol("Cetak").click();
    await tombol("Ya, Lanjutkan").click();
    await expect(page.locator("html")).toHaveAttribute("data-cetak", "ya");
    await page.emulateMedia({ media: "print" });
    const cetak = page.locator(".po-cetak");
    await expect(cetak.getByRole("img", { name: "Logo Snara Food" })).toBeVisible();
    await expect(cetak.locator("tbody tr")).toHaveCount(2);
    await expect(cetak.getByText("-", { exact: true })).toHaveCount(0);
    await expect(cetak).not.toContainText(/diskon|pajak|sisa tagihan|Catatan:/i);
    if (info.project.name === "chromium-1280") {
      const pdf = await page.pdf({ preferCSSPageSize: true });
      expect(pdf.toString("latin1")).toMatch(/\/MediaBox\s*\[\s*0\s+0\s+59[45](?:\.\d+)?\s+84[12](?:\.\d+)?/);
    }
    await page.emulateMedia({ media: "screen" });

    await tombol("Buat Faktur Pembelian").click();
    await pilihTanggal(page, tanggal);
    await expect(tombol("Simpan Final")).toBeDisabled();
    await expect(page.getByText("Isi Diterima pada minimal satu barang.")).toBeVisible();
    await baris(nama).getByLabel("Diterima", { exact: true }).fill("3");
    await expect(tombol("Simpan Final")).toBeDisabled();
    await expect(page.getByText("Diterima melebihi sisa.").first()).toBeVisible();
    await expect(baris(nama).getByLabel("Sisa", { exact: true })).toHaveValue("0");
    await baris(nama).getByLabel("Diterima", { exact: true }).fill("1");
    await lampirkanNotaUji(page);
    await tombol("Simpan Draf").click();
    await expect(tombol("Ubah")).toBeVisible();
    expect(await statusPO()).toBe("Menunggu");
    expect(await kartuStok()).toEqual([]);
    await simpanFinal();
    expect(await statusPO()).toBe("Diproses");
    await saldo(25000, 10);

    await page.goto(po + "?id=" + pesanan.id);
    await tombol("Buat Faktur Pembelian").click();
    await pilihTanggal(page, tanggal);
    await baris(nama).getByLabel("Diterima", { exact: true }).fill("1");
    await expect(baris(nama).getByLabel("Harga Beli", { exact: true })).toBeDisabled();
    await baris(namaLain).getByLabel("Diterima", { exact: true }).fill("1");
    await lampirkanNotaUji(page);
    await tangkap("faktur-dari-po");
    await simpanFinal();
    expect(await statusPO()).toBe("Diterima");
    await saldo(50000, 10);
    expect(await kartuStok()).toEqual([
      expect.objectContaining({ kolom_daftar: "Faktur", perubahan: 25000 }),
      expect.objectContaining({ kolom_daftar: "Faktur", perubahan: 25000 }),
    ]);
    expect(await riwayatHarga()).toHaveLength(2);

    const [barisSesudahVoid] = await Promise.all([
      page.waitForResponse((r) => new URL(r.url()).pathname.endsWith("/ck_faktur_baris") && r.ok()),
      mulaiVoid(),
    ]);
    await barisSesudahVoid.finished();
    await expect(page.getByText("Dokumen berhasil di-Void.")).toBeVisible();
    expect(await statusPO()).toBe("Diproses");
    await saldo(25000, 10);
    const [stokLain] = await call("ck_daftar_stok?item_id=eq." + bahanLain);
    expect(stokLain.saldo).toBe(0);
    expect(await riwayatHarga()).toEqual([
      expect.objectContaining({ harga_faktur_per_dasar: 10, harga_modal_sesudah: 10 }),
    ]);

    await bukaForm(faktur);
    await pilihTanggal(page, sebelum);
    await tambahBarang([nama]);
    await pilihSak(nama);
    await baris(nama).getByLabel("Diterima", { exact: true }).fill("2");
    await lampirkanNotaUji(page);
    await baris(nama).getByLabel("Total (Rp)", { exact: true }).fill("200000");
    await expect(baris(nama).getByText("= 50.000 g", { exact: true })).toBeVisible();
    await simpanFinal();
    await expect(page.getByText(/Faktur bertanggal mundur/)).toHaveCount(1);
    await saldo(75000, 6);
    const [masuk] = await call("rpc/ck_rekap_stok?item_id=eq." + bahan, { mulai: sebelum, akhir: sebelum });
    expect(masuk.masuk).toBe(50000);
    expect(await riwayatHarga()).toEqual([
      expect.objectContaining({ harga_faktur_per_dasar: 4, harga_modal_sesudah: 4 }),
      expect.objectContaining({ harga_faktur_per_dasar: 10, harga_modal_sesudah: 6 }),
    ]);
    expect(await kartuStok()).toContainEqual(
      expect.objectContaining({
        tanggal: sebelum,
        kolom_daftar: "Faktur",
        perubahan: 50000,
      }),
    );

    await terbuangDenganFoto(call, {
      tanggal,
      baris: [{ item_id: bahan, satuan: "g", qty: 60000, alasan: "Lainnya", catatan: "Uji konsumsi stok" }],
    });
    await saldo(15000, 6);
    await rpc("simpan_faktur", {
      ...await dataFotoNotaUji(sesi.access_token),
      tanggal: sesudah,
      supplier_id,
      baris: [{ bahan_id: bahan, satuan: "g", qty: 50000, harga_satuan: 6 }],
    });
    await saldo(65000, 6);
    await mulaiVoid();
    const galat = page.getByRole("alert").filter({ hasText: /minus/i });
    await expect(galat).toContainText(nama);
    await tangkap("void-ditolak");
    await saldo(65000, 6);
    const draf = { tanggal, supplier_id, draf: true, baris: [] };
    const [poPertama, poKedua] = await Promise.all([rpc("simpan_po", draf), rpc("simpan_po", draf)]);
    expect(poPertama.nomor).toMatch(/^PO-20261127-\d+$/);
    expect(poKedua.nomor).toMatch(/^PO-20261127-\d+$/);
    expect(poPertama.nomor).not.toBe(poKedua.nomor);
  } finally {
    await context.close();
  }
});
