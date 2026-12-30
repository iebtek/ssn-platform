import { pngUji } from "./foto-uji";
import { klikAksiBilah, periksaAksiBilah } from "./bilah-aksi";
import { cariBarang } from "./inventori-stok-fixture";
import { lampirkanNotaUji } from "./p14b-nota-fixture";
import { cariDaftarLog, bukaBarisLog } from "./siap-daftar-log";
import { expect, test } from "@playwright/test";
import { fixtureSatuHari, peranAlur } from "./p11l-fixture";
import { simpanRencanaSebagaiOperator } from "./p11o-rencana";

const ck = "/central-kitchen/";
const angkaRupiah = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

type Beranda = {
  hari: string;
  nilaiStok: number;
  penjualan: { tanggal: string; nilai: number }[];
};

for (const peran of peranAlur) test(
  peran === "owner" ? "P11l · PO sampai penjualan satu hari, saldo dan modal konsisten antarmenu"
    : "P11o · alur satu hari dan batas akses " + (peran === "manager" ? "Manager" : "Inventory"),
  async ({ browser, viewport }, info) => {
  test.skip(peran !== "owner" && info.project.name === "chromium-1280", "Peran operator diuji di dua mesin browser HP.");
  const f = await test.step("Siapkan data uji satu hari", () => fixtureSatuHari(peran));
  const context = await browser.newContext({ ...info.project.use, storageState: f.storageState, colorScheme: "light" });
  try {
    const page = await context.newPage();
    const tombol = (name: string) => page.getByRole("button", { name, exact: true });
    const isi = (name: string) => page.getByRole("textbox", { name, exact: true });
    const pesan = (teks: string | RegExp) => expect(page.getByRole("status").filter({ hasText: teks })).toBeVisible();
    const barisBarang = (nama: string) => page.getByTestId("baris-barang").filter({ hasText: nama });
    const stok = (id: string) => f.baca<{ saldo: number; harga_modal: number | null }[]>("ck_daftar_stok?item_id=eq." + id);
    async function ditolak(rpc: string, data: object, pesanBisnis?: string) {
      const hasil = await f.permintaan("rpc/" + rpc, data);
      expect(hasil.status, rpc).toBe(pesanBisnis ? 400 : 403);
      expect(await hasil.json(), rpc).toMatchObject(pesanBisnis
        ? { code: "P0001", message: pesanBisnis }
        : { code: "42501", message: "AKSES_DITOLAK" });
    }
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
        await expect(kartu.getByText("Rp" + angkaRupiah.format(nilai), { exact: true })).toBeVisible();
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
      const tabel = page.getByRole("table", { name: "Inventori Stok", exact: true });
      await tabel.and(page.locator("table:not([aria-busy=true])")).waitFor();
      await cariBarang(isi("Cari barang"), nama);
      await tombol("Lihat stok " + nama).click();
      await expect(page).toHaveURL(daftar + "?stok=" + id);
      await expect(page.locator("dt").filter({ hasText: /^Stok sekarang$/ }).locator("..").locator("dd p").first()).toHaveText(saldo);
    }

    expect(await f.baca("rpc/peran_saya")).toBe(peran);

    const sebelum = await test.step("Ambil angka Beranda sebelum transaksi", () => beranda());
    const setelahFaktur = await test.step("PO diterima lewat Faktur dan stok bahan bertambah", async () => {
      if (peran === "inventory") {
        const po = await f.buatPOSebagaiPurchasing();
        await page.goto(ck + "purchase-order/?id=" + po.id);
        await page.getByRole("table", { name: "Barang Dipesan", exact: true }).waitFor();
        await expect(tombol("Cetak")).toBeEnabled();
        await expect(tombol("Void")).toHaveCount(0);
      } else {
        await page.goto(ck + "purchase-order/");
        await tombol("Buat dokumen").click();
        await page.getByRole("combobox", { name: "Supplier", exact: true }).click();
        await page.getByRole("option", { name: f.pemasok, exact: true }).click();
        await tombol("Atur Barang").click();
        for (const nama of [f.namaTepung, f.namaWadah]) {
          await page.getByLabel("Cari barang").fill(nama);
          await page.getByRole("checkbox", { name: nama }).check();
        }
        await tombol("Terapkan (2)").click();
        // Selama transisi tutup, dialog masih menahan fokus keyboard.
        await expect(page.locator('[data-slot="dialog-content"]')).toHaveCount(0);
        for (const [nama, jumlah, harga] of [[f.namaTepung, "100", "10"], [f.namaWadah, "20", "2"]]) {
          const baris = barisBarang(nama);
          const isiJumlah = baris.getByLabel("Jumlah", { exact: true });
          const isiHarga = baris.getByLabel("Harga satuan", { exact: true });
          for (const [input, nilai] of [[isiJumlah, jumlah], [isiHarga, harga]] as const) {
            // InputAngka terkontrol perlu menerima peristiwa ketik sebelum pindah fokus.
            await input.press("ControlOrMeta+a");
            await input.pressSequentially(nilai);
          }
          await expect(isiJumlah).toHaveValue(jumlah);
          await expect(isiHarga).toHaveValue("Rp" + harga);
        }
        await konfirmasi("Simpan Final");
        await expect(tombol("Cetak")).toBeEnabled();
      }
      const [po] = await f.baca<{ id: string; status: string }[]>("ck_purchase_order?supplier_id=eq." + f.supplierId);
      expect(po.status).toBe("Menunggu");
      expect((await stok(f.tepung))[0]?.saldo ?? 0).toBe(0);

      await tombol("Buat Faktur Pembelian").click();
      for (const [nama, jumlah, harga] of [[f.namaTepung, "100", "10"], [f.namaWadah, "20", "2"]]) {
        const baris = barisBarang(nama);
        await baris.getByLabel("Diterima", { exact: true }).fill(jumlah);
        await expect(baris.getByLabel("Harga Beli", { exact: true })).toBeDisabled();
        await expect(baris.getByLabel("Harga Beli", { exact: true })).toHaveValue("Rp" + harga);
      }
      await lampirkanNotaUji(page);
      await konfirmasi("Simpan Final");
      await expect(page.locator("[data-kepala-detail]")).toContainText("Diterima");
      if (peran === "inventory") await expect(tombol("Void")).toHaveCount(0);
      else await periksaAksiBilah(page, "Void", (item) => expect(item).toBeEnabled({ timeout: 20_000 }));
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

    const { kecil, besar } = await test.step("Acuan resep dan batas hak aktivasi", async () => {
      if (peran === "owner") {
        await f.aktifkanSebagaiOwner();
      } else {
        const identitas = { nama: f.nama + " Uji", jenis: "Sub Produk", satuan_hasil: "g" };
        const aktivasi = { versi_id: f.acuan.versi_id, alasan_perubahan: "Uji batas hak" };
        await page.goto(ck + "acuan-produksi/");
        const tabelAcuan = page.getByRole("table", { name: "Acuan Produksi", exact: true });
        await expect(tabelAcuan).toBeVisible();
        await expect(tabelAcuan).not.toHaveAttribute("aria-busy", "true");
        const cariAcuan = page.getByRole("searchbox", { name: "Cari produk atau bahan" });
        await cariAcuan.fill(f.nama);
        await expect(cariAcuan).toHaveValue(f.nama);
        const ubah = tombol("Ubah " + f.nama);
        await expect(ubah).toBeVisible();
        if (peran === "inventory") {
          await expect(tombol("Acuan Baru")).toHaveCount(0);
          await ditolak("ck_acuan_baru", identitas);
        } else {
          await expect(tombol("Acuan Baru")).toBeEnabled({ timeout: 20_000 });
        }
        await ubah.click();
        await expect(tombol("Simpan Draf")).toBeEnabled({ timeout: 20_000 });
        await expect(page.getByLabel("Takaran " + f.namaTepung, { exact: true })).toHaveValue("80");
        if (peran === "manager") {
          await tombol("Aktifkan").click();
          const dialog = page.getByRole("dialog", { name: "Aktifkan resep" });
          await dialog.getByLabel("Alasan perubahan").fill("Versi pertama uji Manager");
          await dialog.getByRole("button", { name: "Aktifkan versi", exact: true }).click();
          await expect(page.getByText("Versi 1 berhasil diaktifkan.")).toBeVisible();
        } else {
          await expect(tombol("Aktifkan")).toHaveCount(0);
          await ditolak("ck_aktifkan_resep", aktivasi);
          await tombol("Simpan Draf").click();
          await expect(page.getByText("Draf versi 1 tersimpan.")).toBeVisible();
          await f.aktifkanSebagaiOwner();

          await page.goto(ck + "acuan-packing/");
          await page.getByRole("searchbox", { name: "Cari packing" }).fill(f.label[0]);
          await tombol("Ubah " + f.label[0]).click();
          await expect(tombol("Simpan")).toBeVisible();
          await expect(tombol("Hapus")).toHaveCount(0);
          await ditolak("ck_hapus_acuan_packing", { id: f.packing[0] });
        }
      }
      return f.katalogAktif();
    });

    if (peran !== "owner") {
      await test.step("Peran operator menyimpan Rencana melalui layar", () => simpanRencanaSebagaiOperator(page, f, info));
    }

    const setelahProduksi = await test.step("Rencana → masak → dua kemasan, Tidak layak, Log selesai", async () => {
      const rencanaId = await test.step("Tambahkan baris Rencana untuk produksi hari ini", () => f.siapkanRencana(kecil, besar));
      await test.step("Buka daftar Rencana", async () => {
        if (peran === "owner") await page.goto(ck + "rencana-produksi/");
        else await page.getByRole("link", { name: "Kembali ke Rencana Produksi", exact: true }).click();
      });
      const hariTampil = new Intl.DateTimeFormat("id-ID", {
        day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC",
      }).format(new Date(f.hari + "T00:00:00Z"));
      const namaAksi = "Lihat rencana " + hariTampil;
      const tabel = page.getByRole("table", { name: "Rencana Produksi", exact: true })
        .and(page.locator('table:not([aria-busy="true"])'));
      const baris = tabel.getByRole("row").filter({ hasText: f.nama, has: tombol(namaAksi) });
      await test.step("Cari produk dan tunggu baris Rencana hari ini", async () => {
        await tabel.waitFor({ state: "visible" });
        const buatRencana = tombol("Buat Rencana");
        await buatRencana.waitFor();
        await expect(buatRencana).toBeEnabled();
        const cari = isi("Cari tanggal atau produk");
        await cariBarang(cari, f.nama);
        await expect(cari).toHaveValue(f.nama);
        await baris.waitFor({ state: "visible" });
      });
      await test.step("Buka detail dari baris Rencana yang ditemukan", () =>
        baris.getByRole("button", { name: namaAksi, exact: true }).click());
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
      const daftarLog = await cariDaftarLog(page, f.nama);
      const barisLog = daftarLog.getByRole("row").filter({ hasText: f.nama });
      await bukaBarisLog(barisLog, "Catat hasil masak " + f.nama);
      const hasilReal = isi("Hasil Real");
      await hasilReal.pressSequentially("100");
      await expect(hasilReal).toHaveValue("100");
      await konfirmasi("Simpan hasil masak");
      await pesan(/Hasil masak tersimpan\. Lanjut packing\./);
      await expect(isi("Layak jual " + f.label[0])).toHaveValue("4");
      await expect(isi("Layak jual " + f.label[1])).toHaveValue("3");
      const layak = isi("Layak jual " + f.label[0]);
      const tidakLayak = isi("Tidak layak " + f.label[0]);
      // Pakai ketikan pengguna agar state isian angka terkontrol diproses WebKit.
      await layak.press("ControlOrMeta+a");
      await layak.pressSequentially("3");
      await tidakLayak.press("ControlOrMeta+a");
      await tidakLayak.pressSequentially("1");
      await isi("Catatan").fill("Wadah bocor");
      await expect(layak).toHaveValue("3");
      await expect(tidakLayak).toHaveValue("1");
      await page.locator('input[type="file"][accept="image/*"]').setInputFiles({ name: "uji.png", mimeType: "image/png", buffer: pngUji });
      await expect(page.getByRole("img", { name: "Foto QC 1" })).toBeVisible();
      await expect(layak).toHaveValue("3");
      await expect(tidakLayak).toHaveValue("1");
      await expect(page.getByText("Tidak layak (1 kemasan)", { exact: true })).toBeVisible();
      const [simpanPacking] = await Promise.all([
        page.waitForResponse((r) => new URL(r.url()).pathname === "/rest/v1/rpc/ck_simpan_packing"),
        konfirmasi("Simpan packing"),
      ]);
      expect(simpanPacking.request().postDataJSON()).toMatchObject({ data: {
        baris: expect.arrayContaining([{ varian_id: kecil.id, layak_jual: 3, tidak_layak: 1 }]),
        catatan_qc: "Wadah bocor",
        foto: [expect.any(String)],
      } });
      expect(simpanPacking.ok(), "Simpan packing QC berhasil").toBe(true);
      await expect(page.getByRole("alertdialog")).toBeHidden();
      await pesan(/Packing ke-1 tersimpan.*Tidak layak/);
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
      await expect(terbuang.getByRole("textbox", { name: /^Alasan / })).toHaveValue("Tidak layak");
      await expect(page.getByRole("link", { name: /^Log LP-/ })).toBeVisible();
      await expect(tombol("Void")).toHaveCount(0);
      const idTerbuang = new URL(page.url()).searchParams.get("id");
      expect(idTerbuang).toBeTruthy();
      await ditolak("ck_void_terbuang", { id: idTerbuang, alasan_void: "Uji batas Void" },
        "Stok Terbuang Tidak layak hanya dapat di-Void lewat Log Produksi.");

      await bukaStok(kecil.nama, kecil.id, "3 " + kecil.satuan_hasil);
      await bukaStok(besar.nama, besar.id, "3 " + besar.satuan_hasil);
      expect((await stok(kecil.id))[0]).toMatchObject({ saldo: 3, harga_modal: 82 });
      expect((await stok(besar.id))[0]).toMatchObject({ saldo: 3, harga_modal: 162 });
      const angka = await beranda("Selesai");
      expect(angka.status).toBe("Selesai");
      expect(angka.stok - setelahFaktur.stok, "Nilai stok turun sebesar modal satu kemasan gagal QC").toBe(-82);
      return angka;
    });

    await test.step("Nota final mengurangi stok dan bisa dibuka dari pergerakan Terjual", async () => {
      await page.goto(ck + "penjualan-ke-outlet/");
      // Daftar kosong memunculkan tombol kedua, jadi pakai tombol di kepala halaman.
      await page.getByRole("main").locator("header").getByRole("button", { name: "Buat dokumen", exact: true }).click();
      await page.getByRole("combobox", { name: /Pembeli/ }).click();
      await page.getByRole("option", { name: f.pembeli, exact: true }).click();
      await tombol("Atur Barang").click();
      const dialog = page.getByRole("dialog", { name: "Atur Barang" });
      await dialog.getByRole("searchbox", { name: "Cari barang untuk dijual" }).fill(kecil.nama);
      await dialog.getByRole("checkbox", { name: kecil.nama, exact: true }).check();
      await tombol("Terapkan (1)").click();
      await page.getByLabel("Jumlah " + kecil.nama, { exact: true }).fill("2");
      const hargaBaris = page.getByLabel("Harga Jual " + kecil.nama, { exact: true });
      const hargaJual = peran === "manager" ? 150 : 125;
      if (peran === "inventory") {
        await expect(hargaBaris).toHaveCount(0);
        await expect(page.getByRole("table", { name: "Barang Dijual" }).getByRole("cell", { name: "Rp125", exact: true })).toBeVisible();
        await ditolak("ck_final_penjualan", {
          tanggal: f.hari, pembeli_id: f.pembeliId,
          baris: [{ jenis_item: "produk", item_id: kecil.id, qty: 2, harga: 98765, harga_diubah: true }],
        }, "Harga baris hanya bisa diubah Owner atau Manager.");
        expect(await f.baca("ck_penjualan?pembeli_id=eq." + f.pembeliId)).toEqual([]);
        await expect(page.getByText("Rp98.765", { exact: true })).toHaveCount(0);
      } else {
        await expect(hargaBaris).toHaveValue("125");
        if (peran === "manager") await hargaBaris.fill(String(hargaJual));
      }
      await konfirmasi("Simpan Final");
      await pesan(/tersimpan\./);
      const [nota] = await f.baca<{ id: string; nomor: string; status: string; total: number }[]>("ck_penjualan?pembeli_id=eq." + f.pembeliId);
      expect(nota).toMatchObject({ status: "Final", total: 2 * hargaJual });
      const [rincian] = await f.baca<{ harga: number; harga_diubah: boolean }[]>("ck_penjualan_baris?penjualan_id=eq." + nota.id);
      expect(rincian).toMatchObject({ harga: hargaJual, harga_diubah: peran === "manager" });
      await bukaStok(kecil.nama, kecil.id, "1 " + kecil.satuan_hasil);
      const terjual = page.getByRole("row").filter({ has: page.getByRole("cell", { name: "Terjual", exact: true }) });
      await expect(terjual).toContainText("−2");
      await terjual.getByRole("link", { name: "Buka " + nota.nomor, exact: true }).click();
      await expect(page).toHaveURL(ck + "penjualan-ke-outlet/?id=" + nota.id + "&stok=" + kecil.id);
      await expect(page.getByRole("table", { name: "Barang Dijual" })).toContainText(kecil.nama);
      const akhir = await beranda("Selesai");
      expect(akhir.jual - sebelum.jual, "Penjualan hari ini bertambah sebesar total nota").toBe(2 * hargaJual);
      expect(akhir.stok - setelahProduksi.stok, "Nilai stok berkurang sebesar modal dua kemasan yang terjual").toBe(-164);

      if (peran !== "owner") {
        await page.goto(ck + "penjualan-ke-outlet/?id=" + nota.id);
        await klikAksiBilah(page, "Void");
        const voidNota = page.getByRole("alertdialog");
        const alasan = voidNota.getByLabel("Alasan Void");
        const teksAlasan = "Uji pembatalan penjualan";
        await alasan.click();
        await expect(alasan).toBeFocused();
        await alasan.pressSequentially(teksAlasan);
        await expect(alasan).toHaveValue(teksAlasan);
        await voidNota.getByRole("button", { name: "Void dokumen", exact: true }).click();
        await pesan(/dibatalkan\./);
        expect((await stok(kecil.id))[0]?.saldo).toBe(3);
        expect(f.ukurBeranda().jual - sebelum.jual).toBe(0);
      }
    });

    await test.step("Harga Produk menampilkan HPP kedua kemasan dari harga Faktur", async () => {
      await page.goto(ck + "harga-produk/");
      const tabel = page.getByRole("table", { name: "Harga Produk" });
      for (const [varian, modal] of [[kecil, "Rp82"], [besar, "Rp162"]] as const) {
        await page.getByRole("searchbox", { name: "Cari barang" }).fill(varian.nama);
        const input = page.getByLabel("Harga Jual " + varian.nama, { exact: true });
        const baris = tabel.getByRole("row").filter({ has: page.getByText(f.label[varian.id === kecil.id ? 0 : 1], { exact: true }) });
        await expect(baris.getByText(viewport?.width === 360 ? "Modal " + modal : modal, { exact: true })).toBeVisible();
        if (peran !== "owner") {
          await expect(input).toHaveCount(0);
          await expect(tombol("Simpan")).toHaveCount(0);
        }
      }
      if (peran !== "owner") {
        await ditolak("ck_ubah_harga_jual", { jenis_item: "produk", item_id: kecil.id, harga: 98765 });
        const [harga] = await f.baca<{ harga_jual: number; harga_modal: number }[]>("ck_harga_produk?item_id=eq." + kecil.id);
        expect(harga).toMatchObject({ harga_jual: 125, harga_modal: 82 });
        await expect(page.getByText("Rp98.765", { exact: true })).toHaveCount(0);
      }
    });
  } finally {
    await context.close();
  }
});
