import { expect, test } from "@playwright/test";
import { fixtureSatuHari } from "./p11l-fixture";

const ck = "/central-kitchen/";
const foto = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aEksAAAAASUVORK5CYII=", "base64");
const rupiahRingkas = new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 });

type Beranda = {
  hari: string;
  nilaiStok: number;
  penjualan: { tanggal: string; nilai: number }[];
};

test("P11l · PO sampai penjualan satu hari, saldo dan modal konsisten antarmenu", async ({ browser }, info) => {
  test.skip(info.project.name === "webkit-360", "P11l dijalankan di Chromium 360 dan 1280.");
  const f = await fixtureSatuHari();
  const context = await browser.newContext({ ...info.project.use, storageState: f.storageState, colorScheme: "light" });
  try {
    const page = await context.newPage();
    const tombol = (name: string) => page.getByRole("button", { name, exact: true });
    const isi = (name: string) => page.getByRole("textbox", { name, exact: true });
    const pesan = (teks: string | RegExp) => expect(page.getByRole("status").filter({ hasText: teks })).toBeVisible();
    const barisBarang = (nama: string) => page.getByTestId("baris-barang").filter({ hasText: nama });
    const stok = (id: string) => f.baca<{ saldo: number; harga_modal: number | null }[]>("ck_daftar_stok?item_id=eq." + id);
    async function konfirmasi(aksi: string, ok = "Ya, Simpan") {
      await tombol(aksi).click();
      const dialog = page.getByRole("alertdialog");
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("status").filter({ hasText: "Memeriksa patokan opname…" })).toBeHidden();
      await dialog.getByRole("button", { name: ok, exact: true }).click();
    }
    async function beranda(status?: string) {
      const respons = page.waitForResponse((r) => new URL(r.url()).pathname === "/rest/v1/rpc/ck_beranda" && r.ok());
      await page.goto(ck);
      const data = await (await respons).json() as Beranda;
      const bulan = new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" })
        .format(new Date(data.hari + "T00:00:00Z"));
      const omzet = data.penjualan.filter((r) => r.tanggal.slice(0, 7) === data.hari.slice(0, 7))
        .reduce((total, r) => total + r.nilai, 0);
      for (const [judul, nilai] of [["Nilai stok", data.nilaiStok], ["Penjualan " + bulan, omzet]] as const) {
        const kartu = page.locator("[data-kartu-angka]").filter({ has: page.getByText(judul, { exact: true }) });
        await expect(kartu.getByText("Rp" + rupiahRingkas.format(nilai), { exact: true })).toBeVisible();
      }
      const daftar = page.getByRole("region", { name: "Daftar Produksi hari ini" });
      const nama = daftar.getByText(f.nama, { exact: true });
      if (status) {
        await expect(nama).toBeAttached();
        await expect(daftar.getByRole("listitem").filter({ has: page.getByText(f.nama, { exact: true }) })).toContainText(status);
      } else {
        await expect(page.getByText("Produksi hari ini", { exact: true }).last()).toBeVisible();
        await expect(nama).toHaveCount(0);
      }
      return f.ukurBeranda();
    }
    async function bukaStok(nama: string, id: string, saldo: string) {
      const daftar = ck + "inventori-stok/";
      await page.goto(daftar);
      await isi("Cari barang").fill(nama);
      await tombol("Lihat stok " + nama).click();
      await expect(page).toHaveURL(daftar + "?stok=" + id);
      await expect(page.locator("dt").filter({ hasText: /^Stok sekarang$/ }).locator("..").locator("dd p").first()).toHaveText(saldo);
    }

    const sebelum = await test.step("Ambil angka Beranda sebelum transaksi", () => beranda());
    const setelahFaktur = await test.step("PO diterima lewat Faktur dan stok bahan bertambah", async () => {
      await page.goto(ck + "purchase-order/");
      await tombol("Buat Dokumen").click();
      await page.getByRole("combobox", { name: "Supplier", exact: true }).click();
      await page.getByRole("option", { name: f.pemasok, exact: true }).click();
      await tombol("Atur Barang").click();
      for (const nama of [f.namaTepung, f.namaWadah]) {
        await page.getByLabel("Cari barang").fill(nama);
        await page.getByRole("checkbox", { name: nama }).check();
      }
      await tombol("Terapkan").click();
      for (const [nama, jumlah, harga] of [[f.namaTepung, "100", "9"], [f.namaWadah, "20", "1"]]) {
        const baris = barisBarang(nama);
        await baris.getByLabel("Jumlah", { exact: true }).fill(jumlah);
        await baris.getByLabel("Harga satuan", { exact: true }).fill(harga);
      }
      await konfirmasi("Simpan Final");
      await expect(tombol("Cetak")).toBeEnabled();
      const [po] = await f.baca<{ id: string; status: string }[]>("ck_purchase_order?supplier_id=eq." + f.supplierId);
      expect(po.status).toBe("Menunggu");
      expect((await stok(f.tepung))[0]?.saldo ?? 0).toBe(0);

      await tombol("Buat Faktur Pembelian").click();
      for (const [nama, jumlah, harga] of [[f.namaTepung, "100", "10"], [f.namaWadah, "20", "2"]]) {
        const baris = barisBarang(nama);
        await baris.getByLabel("Diterima", { exact: true }).fill(jumlah);
        await baris.getByLabel("Harga Beli", { exact: true }).fill(harga);
      }
      await konfirmasi("Simpan Final");
      await expect(tombol("Void")).toBeEnabled();
      const [faktur] = await f.baca<{ status: string; total: number }[]>("ck_faktur?supplier_id=eq." + f.supplierId);
      expect(faktur).toMatchObject({ status: "Diterima", total: 1040 });
      expect((await f.baca<{ status: string }[]>("ck_purchase_order?id=eq." + po.id))[0]?.status).toBe("Diterima");
      expect((await stok(f.tepung))[0]).toMatchObject({ saldo: 100, harga_modal: 10 });
      expect((await stok(f.wadah))[0]).toMatchObject({ saldo: 20, harga_modal: 2 });
      await bukaStok(f.namaTepung, f.tepung, "100 g");
      await expect(page.getByRole("cell", { name: "Faktur", exact: true })).toBeVisible();
      const angka = f.ukurBeranda();
      expect(angka.stok - sebelum.stok, "Nilai stok bertambah sesuai Faktur").toBe(1040);
      return angka;
    });

    const { angka: setelahProduksi, kecil, besar } = await test.step("Rencana → masak → dua kemasan, Gagal QC, Log selesai", async () => {
      const { rencanaId, kecil, besar } = await f.siapkanRencana();
      await page.goto(ck + "rencana-produksi/");
      await isi("Cari tanggal atau produk").fill(f.nama);
      const baris = page.getByRole("table", { name: "Rencana Produksi" }).getByRole("row").filter({ hasText: f.nama });
      await baris.getByRole("button", { name: /^Lihat rencana/ }).click();
      const produk = page.locator('[data-slot="card"]').filter({
        has: page.getByRole("heading", { name: "Produk yang Dimasak", exact: true }),
      });
      await expect(produk.getByRole("table", { name: "Produk yang Dimasak" })).toBeVisible();
      const batch = produk.getByRole("textbox", { name: "Batch " + f.nama, exact: true });
      const berikut = produk.getByRole("button", { name: "Halaman berikutnya", exact: true });
      while (!(await batch.count()) && await berikut.count() && await berikut.isEnabled()) {
        await berikut.click();
      }
      await expect(batch).toHaveValue("1");
      await expect(isi("Jumlah " + f.label[0] + " " + f.nama)).toHaveValue("4");
      await expect(isi("Jumlah " + f.label[1] + " " + f.nama)).toHaveValue("3");

      await page.goto(ck + "log-produksi/");
      await isi("Cari nomor atau produk").fill(f.nama);
      await tombol("Catat hasil masak " + f.nama).click();
      await isi("Hasil Real").fill("100");
      await konfirmasi("Simpan hasil masak");
      await pesan(/tersimpan sebagai Dimasak/);
      await expect(isi("Dipacking " + f.label[0])).toHaveValue("4");
      await expect(isi("Dipacking " + f.label[1])).toHaveValue("3");
      await isi("Tidak lolos QC " + f.label[0]).fill("1");
      await isi("Catatan QC").fill("Wadah bocor");
      await page.locator('input[type="file"][accept="image/*"]').setInputFiles({ name: "uji.png", mimeType: "image/png", buffer: foto });
      await konfirmasi("Simpan packing");
      await pesan(/Packing ke-1 tersimpan.*Gagal QC/);
      await konfirmasi("Selesaikan Log", "Selesaikan");
      await pesan("Log Produksi selesai.");
      const log = await f.rpc<{ rencana_baris_id: string; status: string; modal_aktual_per_satuan: number }[]>(
        "ck_log_produksi", { tanggal: f.hari },
      );
      expect(log.find((l) => l.rencana_baris_id === rencanaId)).toMatchObject({ status: "Selesai", modal_aktual_per_satuan: 8 });
      await page.getByRole("link", { name: /^Stok Terbuang ST-/ }).click();
      const terbuang = page.getByRole("table", { name: /Barang, Stok Tersedia/ });
      await expect(terbuang).toContainText(kecil.nama);
      await expect(terbuang.getByRole("textbox", { name: "Jumlah " + kecil.nama, exact: true })).toHaveValue("1");
      await expect(terbuang.getByRole("textbox", { name: /^Alasan / })).toHaveValue("Gagal QC");
      await expect(page.getByRole("link", { name: /^Log LP-/ })).toBeVisible();

      await bukaStok(kecil.nama, kecil.id, "3 " + kecil.satuan_hasil);
      await bukaStok(besar.nama, besar.id, "3 " + besar.satuan_hasil);
      expect((await stok(kecil.id))[0]).toMatchObject({ saldo: 3, harga_modal: 82 });
      expect((await stok(besar.id))[0]).toMatchObject({ saldo: 3, harga_modal: 162 });
      const angka = await beranda("Selesai");
      expect(angka.status).toBe("Selesai");
      expect(angka.stok - setelahFaktur.stok, "Nilai stok turun sebesar modal satu kemasan gagal QC").toBe(-82);
      return { angka, kecil, besar };
    });

    await test.step("Nota final mengurangi stok dan bisa dibuka dari pergerakan Terjual", async () => {
      await page.goto(ck + "penjualan-ke-outlet/");
      await tombol("Buat dokumen").click();
      await page.getByRole("combobox", { name: /Pembeli/ }).click();
      await page.getByRole("option", { name: f.pembeli, exact: true }).click();
      await tombol("Atur Barang").click();
      const dialog = page.getByRole("dialog", { name: "Atur Barang" });
      await dialog.getByRole("searchbox", { name: "Cari barang untuk dijual" }).fill(kecil.nama);
      await dialog.getByRole("checkbox", { name: kecil.nama, exact: true }).check();
      await tombol("Terapkan").click();
      await page.getByLabel("Jumlah " + kecil.nama, { exact: true }).fill("2");
      await konfirmasi("Final");
      await pesan(/tersimpan\./);
      const [nota] = await f.baca<{ id: string; nomor: string; status: string; total: number }[]>("ck_penjualan?pembeli_id=eq." + f.pembeliId);
      expect(nota).toMatchObject({ status: "Final", total: 250 });
      await bukaStok(kecil.nama, kecil.id, "1 " + kecil.satuan_hasil);
      const terjual = page.getByRole("row").filter({ has: page.getByRole("cell", { name: "Terjual", exact: true }) });
      await expect(terjual).toContainText("−2");
      await terjual.getByRole("link", { name: "Buka " + nota.nomor, exact: true }).click();
      await expect(page).toHaveURL(ck + "penjualan-ke-outlet/?id=" + nota.id + "&stok=" + kecil.id);
      await expect(page.getByRole("table", { name: "Barang Dijual" })).toContainText(kecil.nama);
      const akhir = await beranda("Selesai");
      expect(akhir.jual - sebelum.jual, "Penjualan hari ini bertambah sebesar total nota").toBe(250);
      expect(akhir.stok - setelahProduksi.stok, "Nilai stok berkurang sebesar modal dua kemasan yang terjual").toBe(-164);
    });

    await test.step("Harga Produk menampilkan HPP kedua kemasan dari harga Faktur", async () => {
      await page.goto(ck + "harga-produk/");
      const tabel = page.getByRole("table", { name: "Harga Produk" });
      for (const [varian, modal] of [[kecil, "Rp82"], [besar, "Rp162"]] as const) {
        await page.getByRole("searchbox", { name: "Cari barang" }).fill(varian.nama);
        const baris = tabel.getByRole("row").filter({ has: page.getByLabel("Harga Jual " + varian.nama, { exact: true }) });
        await expect(baris.getByText(info.project.name === "chromium-360" ? "Modal " + modal : modal, { exact: true })).toBeVisible();
      }
    });
  } finally {
    await context.close();
  }
});
