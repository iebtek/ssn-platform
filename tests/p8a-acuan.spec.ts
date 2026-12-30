import { buktiPopupCK } from "./p181-c-bukti";
import { buktiP45 } from "./p45-bukti";
import { klikAksiBilah } from "./bilah-aksi";
import { acuanContohUntukTes } from "./p11c-contoh-fixture";
import { cekTabelGeser, cekTabTabel, gambarTabel } from "./cek-tabel-geser";
import { randomUUID } from "node:crypto";
import { auditAksesibilitas } from "./audit-aksesibilitas";
import { test, expect, type Locator, type Page, type TestInfo } from "@playwright/test";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { bahanContoh, packingContoh, produkContoh } from "./p11g-acuan-data";
import { hitungModal, hitungModalKemasan, modalKemasanVersi, modalPacking, nilaiResep, type Produk, type Versi } from "../apps/web/app/central-kitchen/acuan-produksi/resep";

const minyak = "[Contoh] Minyak Bawang";
const botol = "[Contoh] Botol 150 ml";
const catatanUji = "Saring minyak sesudah bawang matang.";
const kembaliProduksi = "Kembali ke Acuan Produksi";
const tangkapanTerdampak = new Set(["packing-detail", "draf", "cetak", "kemasan-jual",
  "sub-produk", "wonton", "pilihan-satuan", "atur-satuan", "packing-dipakai", "produk-dipakai"]);
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function bukaMenu(page: Page, menu: "Acuan Produksi" | "Acuan Packing") {
  const sidebar = tombol(page, "Buka atau tutup menu");
  await expect(sidebar).toBeVisible();
  if (await sidebar.getAttribute("aria-expanded") !== "true") await sidebar.click();
  const navigasi = page.getByRole("navigation", { name: "Menu Central Kitchen" });
  await navigasi.getByRole("link", { name: menu, exact: true }).click();
  await expect(page.getByRole("heading", { name: menu, exact: true })).toBeVisible();
  if (page.viewportSize()!.width > 768 && await sidebar.getAttribute("aria-expanded") === "true") await sidebar.click();
}

async function cek(page: Page) {
  const { violations } = await auditAksesibilitas(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  expect(violations.map(({ id, nodes }) => [id, nodes.map((n) => [n.target, n.failureSummary])])).toEqual([]);
}
async function aturTema(page: Page, gelap: boolean) {
  await page.locator("html").evaluate((el, gelap) => el.classList.toggle("dark", gelap), gelap);
}
async function tangkap(page: Page, info: TestInfo, layar: string) {
  const pilihan = process.env.P8E1_SCREENSHOTS;
  if (pilihan && info.project.name.startsWith("chromium") && tangkapanTerdampak.has(layar) &&
    (pilihan !== "cetak" || layar === "cetak")) {
    const path = "docs/modul/produksi-ck/qa-screenshot/p8e1/" + page.viewportSize()!.width + "-" + layar + ".png";
    if (pilihan === "cetak") {
      await page.getByRole("heading", { name: "Kemasan jual", exact: true })
        .evaluate((judul) => judul.scrollIntoView({ block: "start" }));
    }
    await page.screenshot({ path, animations: "disabled" });
  }
}
async function bukti(page: Page, info: TestInfo, layar: string) {
  await cek(page);
  await tangkap(page, info, layar);
  await aturTema(page, true);
  try {
    await cek(page);
  } finally {
    await aturTema(page, false);
  }
}

async function cekDuaKolom(page: Page, ringkasan: string, informasi: string, modal: string) {
  const asal = page.viewportSize()!;
  const posisiRingkasan = page.getByRole("heading", { name: ringkasan, exact: true });
  const posisiInformasi = page.getByRole("heading", { name: informasi, exact: true });
  const angkaBilah = page.locator("footer[aria-label='Aksi acuan']").getByText(modal, { exact: true });
  const cekSempit = async () => {
    await expect(angkaBilah).toBeVisible();
    expect((await posisiRingkasan.boundingBox())!.y).toBeLessThan((await posisiInformasi.boundingBox())!.y);
  };
  if (asal.width === 1280) {
    expect((await posisiRingkasan.boundingBox())!.x).toBeGreaterThan((await posisiInformasi.boundingBox())!.x);
    expect((await posisiRingkasan.locator("xpath=ancestor::aside").boundingBox())!.width).toBe(300);
    await expect(angkaBilah).toBeHidden();
    const sidebar = tombol(page, "Buka atau tutup menu");
    await sidebar.click();
    await expect(sidebar).toHaveAttribute("aria-expanded", "true");
    await cekSempit();
    await sidebar.click();
    await expect(angkaBilah).toBeHidden();
  } else {
    await cekSempit();
  }
  await page.setViewportSize({ width: 820, height: asal.height });
  try {
    await cekSempit();
    await cek(page);
    await aturTema(page, true);
    await cek(page);
  } finally {
    await aturTema(page, false);
    await page.setViewportSize(asal);
  }
}

async function cekKotakRingkasan(page: Page) {
  const kotak = page.locator("[data-kotak-ringkasan]");
  await expect(kotak).toBeVisible();
  const ukuran = await kotak.evaluate((el) => {
    const batas = el.getBoundingClientRect();
    const nilai = [...el.querySelectorAll("dd")].map((dd) => {
      const range = document.createRange();
      range.selectNodeContents(dd);
      return [...range.getClientRects()].every((r) =>
        r.left >= batas.left && r.right <= batas.right && r.top >= batas.top && r.bottom <= batas.bottom);
    });
    const label = [...el.querySelectorAll("dt")].map((dt) =>
      Math.abs(dt.getBoundingClientRect().height - parseFloat(getComputedStyle(dt).lineHeight)) < 1);
    return { nilai, label, jarak: getComputedStyle(el.querySelector("div")!).columnGap };
  });
  expect(ukuran.nilai.length).toBeGreaterThan(0);
  expect(ukuran.nilai.every(Boolean)).toBe(true);
  if (page.viewportSize()!.width === 1280) expect(ukuran.label.every(Boolean)).toBe(true);
  expect(ukuran.jarak).toBe("12px");
}

test("Modal Minyak Bawang dan batas sumber produk", () => {
  const [minyakBawang] = produkContoh;
  const hasil = nilaiResep(minyakBawang, minyakBawang.versi[1], produkContoh, bahanContoh).modal;
  expect(hasil).toEqual({ bahan: 180000, tambahan: 18000, batch: 198000, perSatuan: 44 });
  expect(hitungModal([96000, 72000, 12000], 10, 4500).perSatuan * 100).toBe(4400);
  expect(packingContoh.slice(0, 3).map((p) => modalPacking(p, bahanContoh))).toEqual([3000, 3500, 1000]);
  expect(minyakBawang.versi[1].kemasan.map(({ id, isi }) =>
    hitungModalKemasan(isi, hasil.perSatuan, modalPacking(packingContoh.find((p) => p.id === id)!, bahanContoh))))
    .toEqual([9600, 14500, 12000]);

  const [aktif, draf] = minyakBawang.versi;
  const diganti: Versi = { ...aktif, status: "Diganti" };
  const hargaBaru = bahanContoh.map((b) => b.id === "kulit-ayam" ? { ...b, harga: 40 } : b);
  const botolBaru = { ...packingContoh[0], baris: packingContoh[0].baris.map((b) => b.id === "segel" ? { ...b, takaran: 2 } : b) };
  const versiDenganHarga = [diganti, aktif, draf].map((versi) => {
    const { modal, harga } = nilaiResep(minyakBawang, versi, produkContoh, hargaBaru);
    return [harga.get("kulit-ayam"), modal.perSatuan * 100, modalKemasanVersi(versi, versi.kemasan[0], modal.perSatuan, botolBaru, hargaBaru)];
  });
  expect(versiDenganHarga[0]).toEqual([32, 4200, 9300]);
  expect(versiDenganHarga[1]).toEqual([40, 4760, 10440]);
  expect(versiDenganHarga[2][0]).toBe(40);
  expect(versiDenganHarga[2][1]).toBeCloseTo(4986.67);
  expect(versiDenganHarga[2][2]).toBeCloseTo(10780);

  const buat = (id: string, sumber: string): Produk => ({
    ...minyakBawang, id, nama: id, versi: [{ ...minyakBawang.versi[0], baris: [{ id: sumber, takaran: 2 }] }],
  });
  const [a, b, c, d] = [buat("a", "b"), buat("b", "c"), buat("c", "d"), buat("d", "kulit-ayam")];
  expect(nilaiResep(b, b.versi[0], [b, c, d], bahanContoh).modal.batch).toBeGreaterThan(0);
  expect(() => nilaiResep(a, a.versi[0], [a, b, c, d], bahanContoh)).toThrow("maksimal 3");
  expect(() => nilaiResep(a, a.versi[0], [a, buat("b", "a")], bahanContoh)).toThrow("berputar");
});

const ujiOwner = test.extend<{ halamanOwner: Page }>({
  halamanOwner: async ({ browser }, pakai, info) => {
    const akun = await sesiUji("qa-p8a-owner-" + randomUUID().slice(0, 8), "owner", true);
    const context = await browser.newContext({ ...info.project.use, storageState: storageUji(akun) });
    try {
      await context.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
      const page = await context.newPage();
      await acuanContohUntukTes(page);
      await pakai(page);
    } finally {
      await context.close();
    }
  },
});

ujiOwner("Owner menyimpan Acuan Packing dan melihatnya di pemilih kemasan", async ({ halamanOwner: page }, info) => {
  await page.goto("/central-kitchen/acuan-packing/");
  await tombol(page, "Lihat " + botol).click();
  await expect(page.getByRole("link", { name: "Kembali ke Acuan Packing", exact: true })).toBeVisible();
  await cekKotakRingkasan(page);
  await bukti(page, info, "packing-detail");
  await page.locator("footer[aria-label='Aksi acuan']").getByRole("button", { name: "Ubah" }).click();
  await cekDuaKolom(page, "Modal packing", "Informasi", "Rp3.000");
  const jumlahBotol = page.getByLabel("Jumlah " + botol, { exact: true });
  const jumlahAwal = await jumlahBotol.inputValue();
  await jumlahBotol.fill("9000000000000000");
  await cekKotakRingkasan(page);
  await jumlahBotol.fill(jumlahAwal);
  const komposisiHP = page.getByRole("table", { name: "Komposisi", exact: true });
  if (page.viewportSize()!.width === 360) {
    await cekTabelGeser(komposisiHP);
    const baris = komposisiHP.getByRole("row").filter({ has: jumlahBotol });
    await cekTabTabel(jumlahBotol, baris.getByRole("button", { name: /^Hapus / }));
  }
  await gambarTabel(page, komposisiHP, "acuan-packing");
  await bukti(page, info, "packing-form");
  await tombol(page, "Batal").click();
  await expect(tombol(page, "Ubah")).toBeVisible();
  await page.getByRole("link", { name: "Kembali ke Acuan Packing" }).click();
  await tombol(page, "Tambah Acuan Packing").click();
  await page.getByLabel("Nama packing").fill("[Contoh] Botol uji");
  await page.getByRole("combobox", { name: "Satuan kemasan" }).click();
  await page.getByRole("option", { name: "botol", exact: true }).click();
  await tombol(page, "Atur Bahan").click();
  const pemilihPacking = page.getByRole("dialog");
  await expect(pemilihPacking.getByRole("columnheader", { name: "Kategori" })).toBeVisible();
  await bukti(page, info, "packing-atur");
  await pemilihPacking.getByRole("searchbox", { name: "Cari barang" }).fill("segel");
  await expect(pemilihPacking.getByText("segel", { exact: true })).toBeVisible();
  await expect(pemilihPacking.getByRole("checkbox", { name: "Pilih semua hasil" })).toHaveCount(0);
  await pemilihPacking.getByRole("checkbox", { name: /Segel Botol/ }).check();
  await expect(pemilihPacking.getByRole("checkbox", { name: /Segel Botol/ })).toBeChecked();
  await buktiPopupCK(pemilihPacking, "acuan-packing");
  await pemilihPacking.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
  await tombol(page, "Simpan").click();
  await expect(page.getByText("Acuan Packing berhasil disimpan.")).toBeVisible();
  await bukti(page, info, "packing-daftar");

  await bukaMenu(page, "Acuan Produksi");
  await tombol(page, "Ubah " + minyak).click();
  await tombol(page, "Atur Kemasan").click();
  await expect(page.getByRole("dialog").getByRole("checkbox", { name: /Botol uji/ })).toBeVisible();
  await bukti(page, info, "atur-kemasan");
  await tombol(page, "Batal").click();
});

ujiOwner("Owner melihat daftar, detail, dan tata letak draf Acuan Produksi", async ({ halamanOwner: page }, info) => {
  await page.goto("/central-kitchen/acuan-produksi/");
  const daftar = page.getByRole("table", { name: "Acuan Produksi" });
  await expect(daftar.getByRole("row")).toHaveCount(5);
  for (const [nama, jenis] of [[minyak, "Produk"], ["[Contoh] Bumbu Kencur", "Produk"],
    ["[Contoh] Adonan Wonton", "Sub Produk"], ["[Contoh] Wonton", "Produk"]]) {
    const baris = daftar.getByRole("row").filter({ has: page.getByRole("cell", { name: nama, exact: true }) });
    await expect(baris.getByRole("cell", { name: jenis, exact: true })).toHaveCount(1);
  }
  await expect(daftar.getByRole("columnheader", { name: "Jenis" })).toBeVisible();
  await expect(daftar.getByRole("columnheader", { name: "Ringkasan bahan" })).toHaveCount(0);
  const jarak = await daftar.evaluate((tabel) => {
    const header = Array.from(tabel.querySelectorAll("th"));
    const i = header.findIndex((el) => el.textContent === "Hasil standar");
    const sel = tabel.querySelectorAll("tbody tr:first-child td");
    const teks = (el: Element) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect();
    };
    return [
      teks(header[i + 1]).left - teks(header[i]).right,
      sel[i + 1].querySelector("[data-acuan-draf] > span")!.getBoundingClientRect().left - teks(sel[i].firstElementChild!).right,
    ];
  });
  expect(jarak[0]).toBeGreaterThanOrEqual(18);
  expect(jarak[1]).toBeGreaterThanOrEqual(18);
  const wadahDaftar = daftar.locator("..");
  if (page.viewportSize()!.width === 360) await wadahDaftar.evaluate((el) => {
    const judul = Array.from(el.querySelectorAll("th"));
    const hasil = judul.find((th) => th.textContent === "Hasil standar")!;
    const teks = document.createRange();
    teks.selectNodeContents(hasil);
    el.scrollLeft += teks.getBoundingClientRect().left - judul[0].getBoundingClientRect().right - 2;
  });
  await bukti(page, info, "daftar");
  await wadahDaftar.evaluate((el) => { el.scrollLeft = 0; });
  await tombol(page, "Lihat " + minyak).click();
  await expect(page.getByText("Rp4.200", { exact: true }).first()).toBeVisible();
  await bukti(page, info, "detail");
  await tombol(page, "Ubah").click();
  await expect(page.getByRole("textbox", { name: "Nama produk", exact: true })).toBeEditable();
  await cekDuaKolom(page, "Modal resep", "Informasi produk", "Rp4.400");
  await cekKotakRingkasan(page);
  const menyusut = page.getByRole("switch", { name: "Menyusut [Contoh] Kulit Ayam" });
  await expect(menyusut).toBeChecked();
  await menyusut.click();
  await expect(menyusut).not.toBeChecked();
  await menyusut.click();
  await expect(menyusut).toBeChecked();
  await buktiP45(page, "acuan-produksi-menyusut", menyusut);
  await expect(page.getByRole("table", { name: "Kemasan jual" }).getByText("Rp9.600")).toBeVisible();
  const bilah = page.locator("footer[aria-label='Aksi acuan']");
  await expect(bilah.locator("button[data-aksi]")).toHaveText(["Hapus", "Cetak", "Batal", "Simpan Draf", "Aktifkan"]);
  for (const [nama, ikon] of [
    ["Hapus", "trash-2"], ["Cetak", "printer"], ["Batal", "x"], ["Simpan Draf", "save"], ["Aktifkan", "check"],
  ]) {
    const gambar = bilah.locator("button[data-aksi]").filter({ hasText: nama }).locator("svg");
    await expect(gambar).toHaveCount(1);
    await expect(gambar).toHaveClass(new RegExp("\\blucide-" + ikon + "\\b"));
  }
  await expect(bilah.locator('button[data-aksi="hapus"]')).toHaveClass(/border-bahaya\/35.*text-action-bahaya/);
  await bukti(page, info, "draf");
});

ujiOwner("Owner menyimpan draf, mengaktifkan revisi, dan memeriksa versi lama", async ({ halamanOwner: page }, info) => {
  await page.goto("/central-kitchen/acuan-produksi/");
  const bilah = page.getByLabel("Aksi acuan");
  await tombol(page, "Ubah " + minyak).click();
  const bahanHP = page.getByRole("table", { name: "Bahan masak", exact: true });
  const kemasanHP = page.getByRole("table", { name: "Kemasan jual", exact: true });
  if (page.viewportSize()!.width === 360) {
    await cekTabelGeser(bahanHP);
    await cekTabelGeser(kemasanHP);
    const bahan = bahanHP.getByRole("row").filter({ has: page.getByRole("textbox", { name: /^Takaran / }) }).first();
    await cekTabTabel(bahan.getByRole("textbox"), bahan.getByRole("switch", { name: /^Menyusut / }), bahan.getByRole("button", { name: /^Hapus / }));
    const kemasan = kemasanHP.getByRole("row").filter({ has: page.getByRole("textbox", { name: /^Isi / }) }).first();
    await cekTabTabel(kemasan.getByRole("textbox"), kemasan.getByRole("button", { name: /^Hapus / }));
  }
  await gambarTabel(page, bahanHP, "acuan-produksi");
  await gambarTabel(page, kemasanHP, "acuan-kemasan");
  await tombol(page, "Atur Bahan").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("columnheader", { name: "Jenis" })).toBeVisible();
  const pemilih = dialog.getByRole("table", { name: "Pilih barang", exact: true });
  if (page.viewportSize()!.width === 360) {
    await cekTabelGeser(pemilih);
    const badan = pemilih.locator("tbody");
    const centang = badan.getByRole("checkbox");
    await cekTabTabel(centang.nth(0), badan.getByRole("button").first(), centang.nth(1));
  }
  await gambarTabel(page, pemilih, "acuan-pemilih");
  await bukti(page, info, "atur-bahan");
  await dialog.getByRole("searchbox", { name: "Cari barang" }).fill("tanpa-harga");
  await expect(dialog.getByRole("checkbox", { name: "Pilih semua hasil" })).toHaveCount(0);
  await dialog.getByRole("checkbox", { name: /Bahan tanpa harga/ }).check();
  await expect(dialog.getByText("4 dipilih")).toBeVisible();
  await buktiPopupCK(dialog, "acuan-produksi");
  await dialog.getByRole("button", { name: "Terapkan (4)", exact: true }).click();
  await page.getByLabel("Takaran [Contoh] Bahan tanpa harga").fill("1");
  await tombol(page, "Aktifkan").click();
  await tombol(page, "Aktifkan versi").click();
  await expect(dialog.getByRole("alert")).toContainText("Isi alasan perubahan");
  await dialog.getByLabel("Alasan perubahan").fill("Uji versi");
  await tombol(page, "Aktifkan versi").click();
  await expect(dialog.getByRole("alert")).toContainText("[Contoh] Bahan tanpa harga");
  await tombol(page, "Batal").click();
  await page.getByRole("button", { name: "Hapus [Contoh] Bahan tanpa harga" }).click();

  const catatan = page.getByLabel("Catatan", { exact: true });
  await expect(catatan).toHaveValue(/Goreng kulit ayam/);
  await catatan.fill(catatanUji);
  await catatan.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const kotakCatatan = (await catatan.boundingBox())!;
  expect(kotakCatatan.y + kotakCatatan.height).toBeLessThan((await bilah.boundingBox())!.y);
  await bukti(page, info, "catatan");
  await tombol(page, "Simpan Draf").click();
  const tersimpan = page.getByRole("status").filter({ hasText: "Draf versi 3 tersimpan." });
  await expect(tersimpan).toBeInViewport();
  expect((await tersimpan.boundingBox())!.y).toBeGreaterThan((await page.locator("[data-kepala-detail]").boundingBox())!.y);
  await page.locator("[data-kepala-detail]").scrollIntoViewIfNeeded();
  await bukti(page, info, "simpan-draf");
  await bukaMenu(page, "Acuan Packing");
  await bukaMenu(page, "Acuan Produksi");
  await tombol(page, "Ubah " + minyak).click();
  await expect(page.getByText(/versi 3 \(aktif: versi 2\)/)).toBeVisible();
  await expect(catatan).toHaveValue(catatanUji);
  await tombol(page, "Aktifkan").click();
  await dialog.getByLabel("Alasan perubahan").fill("Uji versi");
  await bukti(page, info, "aktivasi");
  await tombol(page, "Aktifkan versi").click();
  await expect(page.getByText("Versi 3 berhasil diaktifkan.")).toBeVisible();
  const riwayat = page.getByRole("table", { name: "Riwayat versi" });
  await expect(riwayat.getByRole("row").filter({ hasText: "Versi 2" })).toContainText("Diganti");
  await riwayat.scrollIntoViewIfNeeded();
  await bukti(page, info, "riwayat");

  await riwayat.getByRole("button", { name: "Versi 2", exact: true }).click();
  await expect(catatan).toBeDisabled();
  await expect(catatan).toHaveValue(/Goreng kulit ayam/);
  await expect(page.getByRole("table", { name: "Kemasan jual" })).toContainText("Rp9.300");
  const namaStok = page.getByText("Nama di Inventori Stok: [Contoh] Minyak Bawang Botol 150 ml", { exact: true });
  await namaStok.scrollIntoViewIfNeeded();
  expect(await namaStok.evaluate((el) => el.scrollWidth <= el.clientWidth && getComputedStyle(el).whiteSpace === "normal")).toBe(true);
  await bukti(page, info, "kemasan-jual");
});

ujiOwner("Owner mencetak kartu resep aktif tanpa modal", async ({ halamanOwner: page }, info) => {
  await page.goto("/central-kitchen/acuan-produksi/");
  await tombol(page, "Ubah " + minyak).click();

  // Siapkan resep aktif dengan catatan yang akan dibuktikan di cetakan.
  await page.getByLabel("Catatan", { exact: true }).fill(catatanUji);
  await tombol(page, "Aktifkan").click();
  await page.getByRole("dialog").getByLabel("Alasan perubahan").fill("Uji versi");
  await tombol(page, "Aktifkan versi").click();
  await expect(page.getByText("Versi 3 berhasil diaktifkan.")).toBeVisible();
  await tombol(page, "Cetak").click();
  const kartu = page.getByRole("article").filter({ has: page.getByRole("heading", { name: /Kartu Resep/ }) });
  await expect(kartu).toBeVisible();
  await expect(kartu.getByRole("heading", { name: /Kartu Resep/ })).toBeInViewport();
  const takaran = kartu.getByRole("table", { name: "Takaran untuk 1 batch" });
  await expect(takaran.getByRole("columnheader")).toHaveText(["No", "Bahan", "Takaran (1 batch)", "Catatan"]);
  await expect(takaran.getByRole("cell", { name: "3.000 g", exact: true })).toBeVisible();
  await expect(kartu.getByText("Berat sebelum diproses / Berat setelah diproses")).toHaveCount(2);
  const cekVarianKemasan = async (wadah: Locator) => {
    const tabel = wadah.getByRole("table", { name: "Kemasan jual" });
    await expect(tabel.getByRole("columnheader")).toHaveText(["Kemasan", "Isi per kemasan"]);
    const baris = tabel.locator("tbody").getByRole("row");
    await expect(baris).toHaveCount(3);
    for (const [indeks, isi] of [
      [botol, "150 g"], ["[Contoh] Botol 250 ml", "250 g"], ["[Contoh] Refill Pouch 250 g", "250 g"],
    ].entries()) {
      await expect(baris.nth(indeks).getByRole("cell")).toHaveText(isi);
    }
  };
  await cekVarianKemasan(kartu);
  await expect(kartu.getByText(catatanUji)).toBeVisible();
  const ikonCetak = tombol(page, "Cetak").locator("svg");
  await expect(ikonCetak).toHaveCount(1);
  await expect(ikonCetak).toHaveClass(/\blucide-printer\b/);
  await expect(kartu).not.toContainText("Rp");
  await bukti(page, info, "cetak");
  await page.emulateMedia({ media: "print" });
  const cetakan = page.locator(".kartu-resep-cetak");
  await expect(cetakan).toBeVisible();
  await expect(cetakan).not.toContainText("Rp");
  await expect(cetakan).toContainText(catatanUji);
  await cekVarianKemasan(cetakan);
  await expect(page.getByRole("navigation", { name: "Jejak halaman" })).toHaveCount(0);
  await page.emulateMedia({ media: "screen" });

  await page.getByRole("link", { name: kembaliProduksi, exact: true }).click();
  await expect(page.getByRole("button", { name: "Versi 3", exact: true })).toBeVisible();
});

ujiOwner("Owner mengelola kategori, menyimpan Sub Produk, dan menghapus draf baru", async ({ halamanOwner: page }, info) => {
  await page.goto("/central-kitchen/acuan-produksi/");
  const daftar = page.getByRole("table", { name: "Acuan Produksi" });
  const dialog = page.getByRole("dialog");
  const bilah = page.getByLabel("Aksi acuan");
  await tombol(page, "Acuan Baru").click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("Nomor otomatis saat disimpan")).toBeVisible();
  await expect(bilah.locator("button[data-aksi]")).toHaveText(["Batal", "Simpan Draf", "Aktifkan"]);
  await bukti(page, info, "acuan-baru");
  await page.getByLabel("Nama produk").fill(" [contoh] minyak bawang ");
  await tombol(page, "Simpan Draf").click();
  await expect(page.getByRole("alert").filter({ hasText: "Nama produk sudah ada." })).toBeVisible();
  await page.getByLabel("Nama produk").fill("[Contoh] Resep baru");
  const satuan = page.getByLabel("Satuan hasil", { exact: true });
  await expect(satuan).toHaveAttribute("maxlength", "15");
  await expect(page.locator("#acuan-saran-satuan option")).toHaveCount(3);
  await satuan.fill("mangkuk");
  const pilihanKategori = page.getByRole("combobox", { name: "Kategori", exact: true });
  const aturKategori = page.getByRole("option", { name: "Atur kategori…", exact: true });
  await pilihanKategori.press("ArrowDown");
  await expect(page.getByRole("option").last()).toHaveText("Atur kategori…");
  await expect(page.locator('[role="option"]:focus')).toHaveCount(1);
  await tangkap(page, info, "pilihan-kategori");
  await page.keyboard.press("End");
  await expect(aturKategori).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("heading", { name: "Atur Kategori" })).toBeVisible();
  await bukti(page, info, "atur-kategori");
  await expect(dialog.getByRole("button", { name: "Hapus Topping Produksi" })).toBeDisabled();
  await dialog.getByLabel("Keterangan hapus Topping Produksi").focus();
  await expect(dialog.getByText("Dipakai 2 produk. Pindahkan dulu produknya ke kategori lain.")).toBeVisible();
  await bukti(page, info, "kategori-dipakai");
  await dialog.getByRole("button", { name: "Ubah Topping Produksi" }).click();
  await dialog.getByLabel("Nama kategori", { exact: true }).fill("Topping Harian");
  await bukti(page, info, "ubah-kategori");
  await tombol(page, "Simpan").click();
  await dialog.getByLabel("Nama kategori baru").fill("Sambal");
  await tombol(page, "Tambah").click();
  await expect(dialog.getByRole("cell", { name: "Sambal", exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Hapus Lainnya" }).click();
  const hapusKategori = page.getByRole("alertdialog");
  await expect(hapusKategori.getByRole("heading", { name: "Hapus kategori?", exact: true })).toBeVisible();
  await expect(hapusKategori.locator("dd")).toHaveText("Lainnya");
  await bukti(page, info, "hapus-kategori");
  await tombol(page, "Batal").click();
  await expect(dialog.getByRole("cell", { name: "Lainnya", exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Hapus Lainnya" }).click();
  await tombol(page, "Hapus").click();
  await expect(dialog.getByRole("cell", { name: "Lainnya", exact: true })).toHaveCount(0);
  await tombol(page, "Selesai").click();
  await pilihanKategori.click();
  await page.getByRole("option", { name: "Sambal", exact: true }).click();
  await page.getByLabel("Hasil standar per batch").fill("100");
  await tombol(page, "Atur Bahan").click();
  await dialog.getByRole("searchbox", { name: "Cari barang" }).fill("Kencur");
  await dialog.getByRole("checkbox", { name: "Pilih [Contoh] Kencur", exact: true }).check();
  await dialog.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
  await tombol(page, "Simpan Draf").click();
  await expect(page.getByRole("alert").filter({ hasText: "Produk wajib memiliki minimal satu Kemasan jual." })).toBeVisible();
  await page.getByRole("combobox", { name: "Jenis", exact: true }).click();
  await page.getByRole("option", { name: "Sub Produk", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Kemasan jual", exact: true })).toHaveCount(0);
  await tombol(page, "Simpan Draf").click();
  await expect(page.getByText("Draf versi 1 tersimpan.")).toBeInViewport();
  await page.getByRole("link", { name: kembaliProduksi, exact: true }).click();
  await tombol(page, "Ubah [Contoh] Resep baru").click();
  await expect(page.getByLabel("Satuan hasil", { exact: true })).toHaveValue("mangkuk");
  await expect(page.getByRole("combobox", { name: "Kategori", exact: true })).toContainText("Sambal");
  await expect(page.getByLabel("Takaran [Contoh] Kencur", { exact: true })).toHaveValue("0");

  for (const nama of [minyak, "[Contoh] Wonton"]) {
    await page.getByRole("link", { name: kembaliProduksi, exact: true }).click();
    await tombol(page, "Lihat " + nama).click();
    await expect(page.getByText("Topping Harian", { exact: true })).toBeVisible();
  }
  const kemasanWonton = page.getByRole("table", { name: "Kemasan jual" });
  await expect(kemasanWonton).toContainText("[Contoh] Plastik isi 10 pcs");
  await expect(kemasanWonton.getByRole("cell", { name: "10 pcs", exact: true })).toBeVisible();
  await kemasanWonton.scrollIntoViewIfNeeded();
  await bukti(page, info, "wonton");
  await page.getByRole("link", { name: kembaliProduksi, exact: true }).click();
  await tombol(page, "Lihat [Contoh] Adonan Wonton").click();
  await expect(page.getByRole("heading", { name: "Kemasan jual", exact: true })).toHaveCount(0);
  await page.getByRole("heading", { name: "Informasi produk" }).scrollIntoViewIfNeeded();
  await bukti(page, info, "sub-produk");
  await page.getByRole("link", { name: kembaliProduksi, exact: true }).click();
  await tombol(page, "Lihat [Contoh] Resep baru").click();
  await klikAksiBilah(page, "Hapus");
  await tombol(page, "Hapus draf").click();
  await expect(page.getByText("Draf berhasil dihapus.")).toBeVisible();
  await expect(daftar.getByText("[Contoh] Resep baru")).toBeVisible();
  await expect(tombol(page, "Lihat [Contoh] Resep baru")).toHaveCount(0);
  await tombol(page, "Ubah [Contoh] Resep baru").click();
  await page.getByRole("link", { name: kembaliProduksi, exact: true }).click();
  await expect(tombol(page, "Lihat [Contoh] Resep baru")).toHaveCount(0);
});

ujiOwner("Owner mengaktifkan versi pertama dan menghapus produk yang belum dipakai", async ({ halamanOwner: page }, info) => {
  await page.goto("/central-kitchen/acuan-produksi/");
  const daftar = page.getByRole("table", { name: "Acuan Produksi" });
  const dialog = page.getByRole("dialog");
  const riwayat = page.getByRole("table", { name: "Riwayat versi" });
  await tombol(page, "Acuan Baru").click();
  await page.getByLabel("Nama produk").fill("[Contoh] Resep langsung aktif");
  await page.getByLabel("Satuan hasil", { exact: true }).fill("g");
  await page.getByLabel("Hasil standar per batch").fill("100");
  await tombol(page, "Atur Bahan").click();
  await dialog.getByRole("searchbox", { name: "Cari barang" }).fill("Kencur");
  await dialog.getByRole("checkbox", { name: "Pilih [Contoh] Kencur", exact: true }).check();
  await dialog.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
  await page.getByLabel("Takaran [Contoh] Kencur", { exact: true }).fill("50");
  await tombol(page, "Aktifkan").click();
  const alasanPertama = dialog.getByLabel("Alasan perubahan");
  await expect(alasanPertama).toHaveValue("Versi pertama");
  await bukti(page, info, "aktivasi-pertama");
  await alasanPertama.fill("Acuan awal untuk dapur");
  await tombol(page, "Aktifkan versi").click();
  await expect(dialog.getByRole("alert")).toContainText("Produk wajib memiliki minimal satu Kemasan jual.");
  await tombol(page, "Batal").click();
  await tombol(page, "Atur Kemasan").click();
  await dialog.getByRole("checkbox", { name: /^Pilih \[Contoh\] Botol 150 ml\b/ }).check();
  await dialog.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
  await page.getByLabel("Isi " + botol, { exact: true }).fill("10");
  await tombol(page, "Aktifkan").click();
  await alasanPertama.fill("Acuan awal untuk dapur");
  await tombol(page, "Aktifkan versi").click();
  await expect(page.getByText("Versi 1 berhasil diaktifkan.")).toBeVisible();
  await expect(riwayat.getByRole("row").filter({ hasText: "Versi 1" })).toContainText("Acuan awal untuk dapur");
  await page.getByRole("link", { name: kembaliProduksi, exact: true }).click();
  await tombol(page, "Lihat [Contoh] Resep langsung aktif").click();
  await klikAksiBilah(page, "Hapus");
  await expect(page.getByRole("alertdialog").getByRole("heading", { name: "Hapus produk?", exact: true })).toBeVisible();
  await tombol(page, "Hapus produk").click();
  await expect(page.getByText("Produk berhasil dihapus.")).toBeVisible();
  await expect(daftar.getByText("[Contoh] Resep langsung aktif")).toHaveCount(0);
});

test("Inventory melihat modal dan bisa menyimpan draf dengan hak terbatas", async ({ browser }, info) => {
  const akun = await sesiUji("qa-p8a-inv-" + randomUUID().slice(0, 8), "inventory", true);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(akun) });
  try {
    await context.addInitScript(() => localStorage.setItem("ssn-theme", "dark"));
    const page = await context.newPage();
    await acuanContohUntukTes(page);
    await page.goto("/central-kitchen/");
    await bukaMenu(page, "Acuan Packing");
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expect(tombol(page, "Tambah Acuan Packing")).toBeVisible();
    await expect(tombol(page, "Ubah " + botol)).toBeVisible();
    await tombol(page, "Lihat " + botol).click();
    await expect(page.getByRole("complementary").getByText("Rp3.000", { exact: true })).toBeVisible();
    await expect(tombol(page, "Simpan")).toHaveCount(0);
    await expect(tombol(page, "Ubah")).toBeVisible();
    await expect(tombol(page, "Hapus")).toHaveCount(0);
    await cek(page);

    await bukaMenu(page, "Acuan Produksi");
    await expect(tombol(page, "Acuan Baru")).toHaveCount(0);
    await tombol(page, "Ubah " + minyak).click();
    await expect(page.getByText("Rp4.400", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("table", { name: "Bahan masak" }).getByText("Rp96.000")).toBeVisible();
    await expect(tombol(page, "Aktifkan")).toHaveCount(0);
    await tombol(page, "Simpan Draf").click();
    await expect(page.getByText("Draf versi 3 tersimpan.")).toBeVisible();
    await cek(page);
  } finally {
    await context.close();
  }
});

test("Owner mengelola satuan kemasan dan hanya menghapus acuan yang belum dipakai", async ({ browser }, info) => {
  const akun = await sesiUji("qa-p8e1-owner-" + randomUUID().slice(0, 8), "owner", true);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(akun) });
  try {
    await context.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    const page = await context.newPage();
    await acuanContohUntukTes(page);
    await page.goto("/central-kitchen/");
    await bukaMenu(page, "Acuan Packing");
    await tombol(page, "Lihat " + botol).click();
    const dialog = page.getByRole("dialog");
    await klikAksiBilah(page, "Hapus");
    const hapusPacking = page.getByRole("alertdialog", { name: "Hapus Acuan Packing?", exact: true });
    await hapusPacking.getByRole("button", { name: "Ya, hapus", exact: true }).click();
    const packingDitolak = page.getByRole("alertdialog", { name: "Acuan Packing tidak bisa dihapus", exact: true });
    await expect(packingDitolak.getByText("Dipakai di 2 resep.")).toBeVisible();
    await expect(tombol(page, "Ya, hapus")).toHaveCount(0);
    await bukti(page, info, "packing-dipakai");
    await packingDitolak.locator('[data-slot="alert-dialog-cancel"]').click();
    await tombol(page, "Ubah").click();
    const pilihanSatuan = page.getByRole("combobox", { name: "Satuan kemasan" });
    const aturSatuan = page.getByRole("option", { name: "Atur satuan…", exact: true });
    await pilihanSatuan.click();
    await expect(page.getByRole("option").last()).toHaveText("Atur satuan…");
    await tangkap(page, info, "pilihan-satuan");
    await aturSatuan.click();
    await expect(dialog.getByRole("heading", { name: "Atur Satuan" })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Hapus botol", exact: true })).toBeDisabled();
    await dialog.getByLabel("Keterangan hapus botol").focus();
    await expect(dialog.getByText("Dipakai 2 acuan packing.", { exact: false })).toBeVisible();
    await bukti(page, info, "atur-satuan");
    await tombol(page, "Ubah botol").click();
    await dialog.getByLabel("Nama satuan", { exact: true }).fill("tabung");
    await tombol(page, "Simpan").click();
    await dialog.getByLabel("Nama satuan baru").fill("kotak");
    await tombol(page, "Tambah").click();
    await expect(dialog.getByRole("cell", { name: "kotak", exact: true })).toBeVisible();
    await tombol(page, "Hapus kotak").click();
    const konfirmasi = page.getByRole("alertdialog");
    await expect(konfirmasi.getByRole("heading", { name: "Hapus satuan?", exact: true })).toBeVisible();
    await expect(konfirmasi.locator("dd")).toHaveText("kotak");
    await konfirmasi.getByRole("button", { name: "Hapus", exact: true }).click();
    await expect(dialog.getByRole("cell", { name: "kotak", exact: true })).toHaveCount(0);
    await tombol(page, "Selesai").click();
    await expect(pilihanSatuan.locator("[data-slot=select-value]")).toHaveText("tabung");
    await tombol(page, "Batal").click();
    await expect(tombol(page, "Ubah")).toBeVisible();
    await page.getByRole("link", { name: "Kembali ke Acuan Packing" }).click();
    const daftar = page.getByRole("table", { name: "Acuan Packing" });
    await expect(daftar.getByRole("row").filter({ hasText: "Botol 250 ml" })).toContainText("tabung");

    await tombol(page, "Tambah Acuan Packing").click();
    await page.getByLabel("Nama packing").fill("[Contoh] Plastik kosong");
    await pilihanSatuan.click();
    await page.getByRole("option", { name: "pack", exact: true }).click();
    await tombol(page, "Atur Bahan").click();
    await dialog.getByRole("searchbox", { name: "Cari barang" }).fill("Label");
    await dialog.getByRole("checkbox", { name: /Label/ }).check();
    await dialog.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
    await tombol(page, "Simpan").click();
    await tombol(page, "Lihat [Contoh] Plastik kosong").click();
    await klikAksiBilah(page, "Hapus");
    await tombol(page, "Ya, hapus").click();
    await expect(page.getByText("Acuan Packing berhasil dihapus.")).toBeVisible();
    await expect(daftar.getByText("[Contoh] Plastik kosong")).toHaveCount(0);

    await bukaMenu(page, "Acuan Produksi");
    await tombol(page, "Lihat " + minyak).click();
    await klikAksiBilah(page, "Hapus");
    const hapusProduk = page.getByRole("alertdialog", { name: "Hapus produk?", exact: true });
    await hapusProduk.getByRole("button", { name: "Hapus produk", exact: true }).click();
    const produkDitolak = page.getByRole("alertdialog", { name: "Produk tidak bisa dihapus", exact: true });
    await expect(produkDitolak.getByText("Produk sudah pernah dipakai.")).toBeVisible();
    await produkDitolak.locator('[data-slot="alert-dialog-cancel"]').click();
    await page.getByRole("link", { name: kembaliProduksi }).click();
    await tombol(page, "Lihat [Contoh] Adonan Wonton").click();
    await klikAksiBilah(page, "Hapus");
    await hapusProduk.getByRole("button", { name: "Hapus produk", exact: true }).click();
    await expect(produkDitolak.getByText("Produk sudah pernah dipakai.")).toBeVisible();
    await expect(tombol(page, "Hapus produk")).toHaveCount(0);
    await bukti(page, info, "produk-dipakai");
    await tombol(page, "Nonaktifkan").click();
    await expect(page.getByText("Produk berhasil dinonaktifkan.")).toBeVisible();
    await expect(page.getByText("Nonaktif", { exact: true })).toBeVisible();
    await expect(page.getByRole("table", { name: "Riwayat versi" })).toContainText("Versi 1");
  } finally {
    await context.close();
  }
});
