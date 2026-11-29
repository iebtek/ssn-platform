import { expect, test, type Page } from "@playwright/test";
import { cekJarakTabel } from "./cek-jarak-tabel";

const namaBarangLama = "Cabai Rawit Merah dari Gudang Lama";

// Data tetap untuk mengisolasi ukuran, warna, dan susunan layar dari transaksi QA paralel.
async function contoh(page: Page) {
  const nama = ["Ayam Fillet", namaBarangLama, "Kol Putih"];
  const saldo = [25, 3.5, -1];
  const dok = (nomor: string) => ({
    id: nomor,
    nomor,
    tanggal: "2026-11-27",
    status: nomor.endsWith("-002") ? "Draf" : "Tersimpan",
  });
  const baris = { item_id: "0", jenis_item: "bahan", urutan: 1, catatan: "" };
  const data: Record<string, unknown> = {
    ck_bahan: nama.map((nama, i) => ({
      id: String(i),
      nama,
      sku: "BHN-00" + i,
      status: "aktif",
      monitor: true,
      min_stok: 10,
      kategori_id: "1",
    })),
    ck_produk: [
      {
        id: "3",
        nama: "Produk Contoh",
        kode: "PRD-001",
        status: "aktif",
        satuan_hasil: "pcs",
        jenis_produk: "jadi",
      },
    ],
    ck_riwayat_harga_bahan: [
      {
        id: 1,
        tanggal: "2026-11-26",
        harga_faktur_per_dasar: 48200,
        harga_modal_sesudah: 48200,
        faktur_id: "FP-001",
      },
    ],
    ck_bahan_satuan: nama.map((_, i) => ({
      id: String(i),
      bahan_id: String(i),
      satuan: "kg",
      konversi_ke_dasar: 1,
      urutan: 1,
      status: "aktif",
    })),
    ck_kategori: [{ id: "1", nama: "Bahan" }],
    ck_daftar_stok: saldo.map((s, i) => ({ item_id: String(i), saldo: s })),
    ck_rekap_stok: saldo.map((s, i) => ({
      item_id: String(i),
      saldo_akhir: s,
      awal: s,
    })),
    ck_stok_opname: [dok("SO-20261127-001"), dok("SO-20261127-002")],
    ck_stok_terbuang: [dok("ST-20261127-001"), dok("ST-20261127-002")],
    ck_stok_opname_baris: [
      {
        ...baris,
        rincian_satuan: { kg: 25 },
        stok_fisik: 25,
        stok_sistem: 24,
        selisih: 1,
      },
    ],
    ck_stok_terbuang_baris: [
      { ...baris, satuan: "kg", qty: 1, qty_dasar: 1, alasan: "Rusak" },
    ],
    ck_riwayat_status: [{ id: 1, status: "Tersimpan", waktu: "2026-11-27T02:12:00Z" }],
    ck_kartu_stok: [
      {
        item_id: "0",
        urutan_simpan: 1,
        tanggal: "2026-11-27",
        dokumen_id: "SO-20261127-001",
        jenis_mutasi: "count",
        kolom_daftar: "Awal",
        perubahan: 25,
        stok_setelah: 25,
      },
    ],
  };
  await page.route(/\/rest\/v1\/(?:rpc\/)?ck_/, (route) => {
    const url = new URL(route.request().url()),
      key = url.pathname.split("/").pop()!;
    const out =
      key === "ck_daftar_stok" &&
      url.searchParams.get("select") === "harga_modal"
        ? { harga_modal: 48200 }
        : (data[key] ?? []);
    return route.fulfill({ json: out });
  });
}
test("P5 · periode, detail dan tabel stok", async ({ page, viewport }) => {
  await contoh(page);
  await page.clock.setFixedTime(new Date("2026-11-27T05:00:00Z"));
  const dir = "/central-kitchen/";
  await page.goto(dir + "inventori-stok/");
  const stok = page.getByRole("table", { name: "Inventori Stok" });
  await expect(stok.getByText(namaBarangLama, { exact: true })).toBeVisible();
  await cekJarakTabel(stok);
  const filter = page.getByRole("button", { name: /^Filter Tanggal/ });
  await filter.click();
  const kalender = page.getByRole("dialog", { name: "Pilih rentang tanggal" });
  await expect(kalender.getByRole("button", { name: "Bulan Ini", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(kalender.getByRole("button", { name: "Hapus filter", exact: true })).toHaveCount(0);
  await kalender.getByRole("button", { name: "Batal", exact: true }).click();
  const namaPanjang = page.getByText(namaBarangLama, { exact: true });
  const ukuranNama = await namaPanjang.evaluate((el) => {
    const { width, height } = el.getBoundingClientRect();
    return { width, baris: height / parseFloat(getComputedStyle(el).lineHeight) };
  });
  expect(ukuranNama.width).toBeLessThanOrEqual(192);
  expect(ukuranNama.baris).toBe(1);
  await expect(namaPanjang).toHaveAttribute("title", namaBarangLama);
  await expect(namaPanjang).toHaveCSS("white-space", "nowrap");
  await expect(namaPanjang).toHaveCSS("text-overflow", "ellipsis");
  if (viewport?.width === 360) {
    expect(await namaPanjang.evaluate((el) => el.scrollWidth)).toBeGreaterThan(ukuranNama.width);
  }
  const filterKolom = page.getByRole("button", { name: "Kolom", exact: true });
  const kepala = stok.locator("thead tr");
  const sakelarKeluar = page.getByRole("switch", { name: "Keluar", exact: true });
  const rincianKeluar = page.getByRole("button", { name: "Rincian Keluar", exact: true });
  await expect(rincianKeluar).toHaveAttribute("aria-expanded", "false");
  await expect(kepala.nth(1).locator("th")).toHaveText(["Total", "Total", "Total"]);
  await filterKolom.click();
  await expect(page.getByRole("checkbox")).toHaveCount(7);
  await page.getByRole("checkbox", { name: "Kategori" }).uncheck();
  await expect(stok.getByRole("columnheader", { name: "Kategori" })).toHaveCount(0);
  await page.getByRole("checkbox", { name: "Kategori" }).check();
  await page.getByText("Terjual, Terbuang, Pakai Produksi", { exact: true }).click();
  await expect(sakelarKeluar).toBeChecked();
  await expect(rincianKeluar).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  // Geser tombol ke tengah area yang tersisa di sebelah kanan kolom beku.
  await rincianKeluar.evaluate((el) => {
    const tabel = el.closest("table")!;
    const wadah = tabel.parentElement!;
    const beku = tabel.querySelector("th")!.getBoundingClientRect().width;
    const area = wadah.getBoundingClientRect();
    const tombol = el.getBoundingClientRect();
    wadah.scrollLeft += tombol.left + tombol.width / 2 - (area.left + (area.width + beku) / 2);
  });
  await rincianKeluar.click({ timeout: 8000 });
  await filterKolom.click();
  await expect(sakelarKeluar).not.toBeChecked();
  await page.keyboard.press("Escape");

  await page.goto(dir + "inventori-stok/?stok=0");
  await expect(page.getByRole("heading", { name: "Pergerakan Stok" })).toBeVisible();
  const riwayatHarga = page.getByRole("table", { name: /Harga faktur/ });
  for (const nama of ["Harga faktur", "Modal sesudah"]) {
    const kepalaHarga = riwayatHarga.getByRole("columnheader", { name: nama, exact: true });
    await expect(kepalaHarga).toHaveCSS("text-align", "right");
    const indeks = await kepalaHarga.evaluate((el: HTMLTableCellElement) => el.cellIndex);
    await expect(riwayatHarga.locator("tbody td").nth(indeks)).toHaveCSS("text-align", "right");
  }

  for (const [slug, judul, nomor] of [
    ["stok-opname", "Stok Opname", "SO-20261127-001"],
    ["stok-terbuang", "Stok Terbuang", "ST-20261127-001"],
  ]) {
    await page.goto(dir + slug + "/");
    const daftar = page.getByRole("table");
    await expect(daftar.getByText(nomor, { exact: true })).toBeVisible();
    await cekJarakTabel(daftar);
    await page.getByRole("button", { name: "Aksi " + nomor }).click();
    const aksi = page.getByRole("menuitem", { name: "Lihat detail", exact: true });
    await expect(aksi).toHaveText("Lihat detail");
    await aksi.click();
    await expect(page).toHaveURL((url) => url.searchParams.get("id") === nomor);
    await expect(page.getByRole("heading", { name: judul, exact: true })).toBeVisible();
    const riwayat = page.locator("[data-slot=card]").filter({ has: page.getByRole("heading", { name: "Riwayat status" }) });
    await expect(riwayat.locator("time").first()).toContainText("09.12");
    await expect(riwayat.locator("li svg")).toHaveCount(1);

    const nomorDraf = nomor.replace(/001$/, "002");
    await page.goto(dir + slug + "/?id=" + nomorDraf + "&stok=barang-uji");
    const ubah = page.getByRole("button", { name: "Ubah", exact: true });
    await expect(ubah).toBeEnabled();
    await expect(page.getByRole("textbox", { name: "Catatan", exact: true })).toBeDisabled();
    await expect(page.getByRole("link", { name: "Kembali ke Detail Stok" }))
      .toHaveAttribute("href", "/central-kitchen/inventori-stok/?stok=barang-uji");
    await ubah.click();
    const barang = page.getByRole("table", { name: "Rincian Barang" });
    await expect(barang.getByText("Ayam Fillet", { exact: true })).toBeVisible();
    await expect(barang.getByRole("columnheader", { name: "SKU", exact: true })).toHaveCount(0);
    await expect(barang.getByText("BHN-000", { exact: true })).toHaveCount(0);
    const isian = slug === "stok-opname" ? barang.getByLabel("kg", { exact: true }) : barang.getByRole("combobox", { name: "Satuan", exact: true });
    await expect(isian).toHaveCSS("height", "36px");
    await cekJarakTabel(barang);
    await barang.getByRole("button", { name: "Hapus Ayam Fillet" }).click();
    await expect(barang).toContainText("Data kosong.");
  }
});
