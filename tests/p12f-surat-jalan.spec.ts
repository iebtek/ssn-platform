import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { expect, test, type Page } from "@playwright/test";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storageUji } from "./local-auth.mjs";

const { PDFDocument, decodePDFRawStream, PDFRawStream, PDFArray } = createRequire(
  process.cwd() + "/apps/web/package.json",
)("pdf-lib") as typeof import("../apps/web/node_modules/pdf-lib");
type BarangUji = { no: number; nama: string; varian: string; jumlah: number; satuan: string };
const tanggal = "2026-12-17";
const namaPembeli = "Outlet Contoh";
const alamat = "/central-kitchen/penjualan-ke-outlet/";
const hargaUji = 98765;
const petik = (s: string) => "'" + s.replaceAll("'", "''") + "'";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

const satu = [{ no: 1, nama: "Mie segar kemasan", varian: "", jumlah: 11, satuan: "bungkus" }];
const banyak = [...satu, ...[
  ["Saus cabai botol", 8, "botol"], ["Kaldu ayam pekat", 2.5, "kg"], ["Bawang goreng renyah", 4, "stoples"],
  ["Pangsit isi ayam beku", 20, "buah"], ["Minyak bawang", 1.5, "liter"], ["Tepung bumbu serbaguna", 3, "kg"],
  ["Bumbu kuah rempah", 12, "saset"], ["Kecap manis isi ulang", 3, "kantong"], ["Daun bawang iris", 750, "gram"],
  ["Sambal bawang pedas kemasan besar untuk persediaan outlet", 6, "kemasan"], ["Dumpling sayur beku", 10, "pak"],
].map(([nama, jumlah, satuan], i) => ({ no: i + 2, nama: String(nama), jumlah: Number(jumlah), satuan: String(satuan), varian: "" }))];
const panjang = [{ no: 1, varian: "", jumlah: 1234.567, satuan: "kilogram",
  nama: "Pangsit kukus isi ayam, jamur, dan sayuran bumbu rempah untuk paket makanan beku kemasan besar edisi persediaan dapur outlet RASAISTIMEWAKEMASANBESARUNTUKPENYIMPANANBEKU" }];
const catatan = "Simpan di lemari pendingin saat diterima.";
const kasus = [
  { nama: "satu", barang: satu, tinggi: 118 },
  { nama: "dua-belas", barang: banyak, tinggi: 216 },
  { nama: "panjang", barang: panjang, tinggi: 161 },
] as const;

async function fixture(barang: BarangUji[]) {
  const jalur = portJalur();
  if (process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + (jalur.api ?? 54321)) {
    throw new Error("Fixture Surat Jalan membutuhkan database lokal pada jalur tes.");
  }
  const sql = (input: string) => execFileSync("docker", [
    "exec", "-i", "supabase_db_" + (jalur.id ?? "ssn-platform-local"),
    "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres",
  ], { input, encoding: "utf8" });
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p12f-" + kode, "inventory", true);
  const pembeli = randomUUID();
  const id = randomUUID();
  const nomor = "PJ-P121-" + kode;
  const produk = barang.map((b) => ({ ...b, induk: randomUUID(), id: randomUUID(), namaJual: [b.nama, b.varian].filter(Boolean).join(" ") }));
  const produkSQL = produk.flatMap((b) => [
    "(" + [petik(b.induk), petik("P12F-" + kode + "-I" + b.no), petik(b.nama), "'Produk'", "null", "'g'", "null"].join(",") + ")",
    "(" + [petik(b.id), petik("P12F-" + kode + "-V" + b.no), petik(b.namaJual), "'Varian'", petik(b.induk), petik("g"), petik(b.varian || "Uji")].join(",") + ")",
  ]);
  sql(`begin;
    insert into ck.produk(id,kode,nama,jenis_produk,produk_induk_id,satuan_hasil,kemasan) values ${produkSQL.join(",")};
    insert into ck.pembeli(id,nama,telepon) values (${petik(pembeli)},${petik("Pembeli Uji " + kode)},'uji');
    insert into ck.penjualan(id,nomor,tanggal,pembeli_id,pembeli_nama,status,catatan,total,dibuat_oleh,peran_pembuat)
    values (${petik(id)},${petik(nomor)},${petik(tanggal)},${petik(pembeli)},${petik(namaPembeli)},'Final',
      ${petik(catatan)},${produk.reduce((sum, b) => sum + b.jumlah * hargaUji, 0)},${petik(sesi.user.id)},'inventory');
    insert into ck.penjualan_baris(penjualan_id,urutan,jenis_item,item_id,nama_barang,satuan,konversi,qty,qty_dasar,harga_jual_master,harga,subtotal,harga_diubah)
    values ${produk.map((b) => "(" + [
      petik(id), b.no, "'produk'", petik(b.id), petik(b.namaJual), petik(b.satuan), 1, b.jumlah, b.jumlah,
      hargaUji, hargaUji, b.jumlah * hargaUji, "false",
    ].join(",") + ")").join(",")};
    commit;`);
  return { nomor, storageState: storageUji(sesi), bersihkan: () => sql(`begin;
    delete from ck.penjualan where id=${petik(id)};
    delete from ck.produk where id in (${produk.map((b) => petik(b.id)).join(",")});
    delete from ck.produk where id in (${produk.map((b) => petik(b.induk)).join(",")});
    delete from ck.pembeli where id=${petik(pembeli)};
    commit;`) };
}

function cekUkuran(pdf: Awaited<ReturnType<typeof PDFDocument.load>>, jumlah: number, lebar: number, tinggi: number) {
  expect(pdf.getPageCount()).toBe(jumlah);
  for (const lembar of pdf.getPages()) {
    expect(Math.abs(lembar.getWidth() - lebar * 72 / 25.4)).toBeLessThan(1);
    expect(Math.abs(lembar.getHeight() - tinggi * 72 / 25.4)).toBeLessThan(1);
  }
}

function cekSurat(pdf: Awaited<ReturnType<typeof PDFDocument.load>>, tinggi: number) {
  cekUkuran(pdf, 1, 80, tinggi);
  const halaman = pdf.getPage(0);
  expect(halaman.getCropBox()).toEqual(halaman.getMediaBox());
}

function instruksiPdf(pdf: Awaited<ReturnType<typeof PDFDocument.load>>) {
  return pdf.getPages().map((p) => {
    const aliran = p.node.Contents();
    const daftar = aliran instanceof PDFArray ? aliran.asArray().map((ref) => pdf.context.lookup(ref)) : [aliran];
    return daftar.flatMap((isi) => {
      if (!(isi instanceof PDFRawStream)) return [];
      return Buffer.from(decodePDFRawStream(isi).decode()).toString("latin1");
    }).join("\n");
  });
}

function teksPdf(pdf: Awaited<ReturnType<typeof PDFDocument.load>>) {
  return instruksiPdf(pdf).map((teks) => Array.from(teks.matchAll(/<([0-9A-F]+)> Tj/g),
    ([, hex]) => Buffer.from(hex, "hex").toString("latin1")));
}

function cekLogoPdf(pdf: Awaited<ReturnType<typeof PDFDocument.load>>) {
  const [teks] = instruksiPdf(pdf);
  const logo = teks.match(/1 0 0 1 ([\d.]+) ([\d.]+) cm\n(?:1 0 0 1 0 0 cm\n)?([\d.]+) 0 0 ([\d.]+) 0 0 cm\n(?:1 0 0 1 0 0 cm\n)?\/Image[^\s]+ Do/);
  expect(logo).not.toBeNull();
  expect(Number(logo![1]) * 25.4 / 72).toBeCloseTo(1, 3);
  expect(Number(logo![3]) * 25.4 / 72).toBeCloseTo(22, 3);
  expect(Number(logo![4]) / Number(logo![3])).toBeCloseTo(268 / 720, 5);
}

for (const skenario of kasus) test("Surat Jalan " + skenario.nama + " dari daftar, detail, cetak dan WA; Nota tetap A4", async ({ browser, baseURL, browserName }, info) => {
  const bukti = Boolean(process.env.P12F_GAMBAR) && browserName === "chromium";
  const f = await fixture(skenario.barang);
  const context = await browser.newContext({
    ...info.project.use, viewport: { width: info.project.use.viewport!.width, height: info.project.use.viewport!.width === 360 ? 800 : 720 },
    baseURL, storageState: f.storageState, colorScheme: "light", acceptDownloads: true,
  });
  try {
    const page = await context.newPage();
    const folder = "docs/modul/produksi-ck/qa-screenshot/p121";
    if (bukti) await mkdir(folder, { recursive: true });
    async function gambar(nama: string) {
      if (!bukti) return;
      for (const gelap of [false, true]) {
        await page.evaluate((gelap) => document.documentElement.classList.toggle("dark", gelap), gelap);
        await page.screenshot({ path: folder + "/" + nama + "-" + skenario.nama + "-" + page.viewportSize()!.width +
          "-" + (gelap ? "gelap" : "terang") + ".png", animations: "disabled", scale: "css" });
      }
      await page.evaluate(() => document.documentElement.classList.remove("dark"));
    }
    await page.addInitScript(() => {
      // page.pdf() juga memicu afterprint. Hanya tombol Cetak yang menutup dialog dalam skenario ini.
      window.addEventListener("afterprint", (e) => {
        if (e.isTrusted) e.stopImmediatePropagation();
      }, true);
      Reflect.set(window, "print", () => {
        const surat = document.querySelector(".surat-jalan-cetak");
        document.documentElement.dataset.ujiCetak = surat ? "surat" : "nota";
        if (surat) window.dispatchEvent(new Event("afterprint"));
      });
      Reflect.set(window, "open", () => null);
      const simpan = async ({ files }: ShareData) => {
        document.documentElement.dataset.ujiBagikan = JSON.stringify({
          nama: files?.[0].name, bytes: Array.from(new Uint8Array(await files![0].arrayBuffer())),
        });
      };
      Object.defineProperty(navigator, "canShare", { value: () => document.documentElement.dataset.tanpaBagikan !== "true" });
      Object.defineProperty(navigator, "share", { value: simpan });
    });
    await page.goto(alamat);
    await page.getByRole("searchbox", { name: "Cari penjualan" }).fill(f.nomor);
    const bukaAksi = () => tombol(page, "Aksi " + f.nomor).click();
    const menu = (name: string) => page.getByRole("menuitem", { name, exact: true });
    const lembar = page.locator(".surat-jalan-lembar");
    const isi = () => lembar.evaluateAll((nodes) => nodes.map((n) => Array.from(n.querySelectorAll("text"), (t) => t.textContent!)));
    const dialog = page.getByRole("alertdialog", { name: "Cetak " + f.nomor });
    const lanjut = dialog.getByRole("button", { name: "Ya, Lanjutkan" });
    async function cekTombolPopup(popup: ReturnType<Page["getByRole"]>, utama: string) {
      for (const nama of ["Batal", utama]) {
        const ukuran = await popup.getByRole("button", { name: nama, exact: true }).boundingBox();
        expect(ukuran?.height).toBeCloseTo(36, 0);
      }
    }
    const pilihSurat = async () => {
      await expect(dialog.getByRole("radio", { name: /Nota Penjualan/ })).toBeChecked();
      await dialog.getByRole("radio", { name: /Surat Jalan/ }).check();
      await expect(dialog).toContainText("Xprinter XP-D4601B");
      await expect(dialog).toContainText("tanpa Fit to page");
      await expect(lanjut).toBeEnabled();
      await expect(page.locator(".nota-outlet")).toHaveCount(0);
    };

    await bukaAksi();
    await menu("Cetak").click();
    await pilihSurat();
    await cekTombolPopup(dialog, "Ya, Lanjutkan");
    const dariDaftar = await isi();
    expect(dariDaftar).toHaveLength(1);
    expect(dariDaftar.flat().filter((s) => s === "Pembeli" || s === "Dibuat oleh")).toHaveLength(2);
    expect(dariDaftar[0]).toEqual(expect.arrayContaining(["Pembeli", "Dibuat oleh", "Inventory", namaPembeli]));
    expect(dariDaftar[0]).toEqual(expect.arrayContaining(["Diterima", "Diserahkan", "Garis potong"]));
    expect(dariDaftar[0].join(" ")).toContain(catatan);
    expect(dariDaftar.flat().join(" ")).not.toMatch(/\bRp|98\.765|98765/);
    const isiTanpaSpasi = dariDaftar[0].join("").replace(/\s/g, "");
    for (const b of skenario.barang) {
      expect(isiTanpaSpasi).toContain(b.nama.replace(/\s/g, ""));
      expect(isiTanpaSpasi).toContain(b.satuan);
    }
    const tinggi = await lembar.evaluate((svg) => Number(svg.getAttribute("viewBox")?.split(" ").at(-1)) * 25.4 / 72);
    expect(Math.abs(tinggi - skenario.tinggi), "tinggi " + tinggi + " mm").toBeLessThanOrEqual(12);
    if (bukti) console.log("P121 " + skenario.nama + " · tinggi tata letak " + Math.round(tinggi) + " mm");
    await expect(dialog).toContainText("Perkiraan panjang " + Math.round(tinggi) + " mm");

    if (browserName === "chromium") {
      await page.emulateMedia({ media: "print" });
      const pdf = await PDFDocument.load(await page.pdf({ preferCSSPageSize: true }));
      cekSurat(pdf, Math.round(tinggi) + 1);
      const geometri = await lembar.evaluate((svg) => {
        const gambar = svg.querySelector("image")!;
        const garis = svg.querySelector("line")!;
        return { logo: gambar.width.baseVal.value, href: gambar.href.baseVal, kiri: garis.x1.baseVal.value, kanan: garis.x2.baseVal.value,
          lebarLayar: svg.getBoundingClientRect().width };
      });
      expect(geometri.logo * 25.4 / 72).toBeCloseTo(22, 3);
      expect(geometri.href).toBe("/logo-snara-struk.png");
      expect(geometri.kiri * 25.4 / 72).toBeCloseTo(1, 3);
      expect((geometri.kanan - geometri.kiri) * 25.4 / 72).toBeCloseTo(78, 3);
      expect(geometri.lebarLayar * 25.4 / 96).toBeCloseTo(80, 1);
      const keluarBatas = await lembar.locator("text").evaluateAll((elemen) => elemen.filter((teks) => {
        const batas = (teks as SVGGraphicsElement).getBBox();
        return batas.x < 72 / 25.4 - 1 || batas.x + batas.width > 79 * 72 / 25.4 + 1;
      }).map((teks) => teks.textContent));
      expect(keluarBatas).toEqual([]);
      if (bukti && info.project.name === "chromium-1280") {
        await lembar.screenshot({ path: folder + "/pratinjau-" + skenario.nama + ".png", scale: "css" });
      }
      await page.emulateMedia({ media: "screen" });
    }
    await dialog.getByRole("button", { name: "Batal" }).click();
    await bukaAksi();
    await menu("Lihat detail").click();
    await tombol(page, "Cetak").click();
    await pilihSurat();
    expect(await isi()).toEqual(dariDaftar);
    if (skenario.nama === "satu") await gambar("cetak");
    const hp = await page.evaluate(() => matchMedia("(pointer: coarse)").matches);
    await lanjut.click();
    if (hp) {
      await expect(page.locator("html")).toHaveAttribute("data-uji-bagikan", /Surat-Jalan/);
      const bagikan = JSON.parse((await page.locator("html").getAttribute("data-uji-bagikan"))!);
      const pdfHP = await PDFDocument.load(Uint8Array.from(bagikan.bytes));
      cekSurat(pdfHP, tinggi);
      cekLogoPdf(pdfHP);
      expect(teksPdf(pdfHP)).toEqual(dariDaftar);
    } else {
      await expect(page.locator("html")).toHaveAttribute("data-uji-cetak", "surat");
    }
    await expect(dialog).toBeHidden();
    if (hp) {
      await page.evaluate(() => { document.documentElement.dataset.tanpaBagikan = "true"; });
      await tombol(page, "Cetak").click();
      await pilihSurat();
      await lanjut.click();
      await expect(page.locator("html")).toHaveAttribute("data-uji-cetak", "surat");
      await expect(dialog).toBeHidden();
      await page.evaluate(() => { delete document.documentElement.dataset.tanpaBagikan; });
    }

    await tombol(page, "Kirim ke WA").click();
    const wa = page.getByRole("dialog", { name: "Kirim Nota ke WhatsApp" });
    await expect(wa.getByRole("radio", { name: "Nota A4" })).toBeChecked();
    await expect(wa.getByLabel("Pesan")).toHaveValue(/total Rp/);
    await expect(wa.getByRole("status")).toContainText("A4 · ");
    await wa.getByText("Surat Jalan", { exact: true }).click();
    await expect(wa.getByRole("radio", { name: "Surat Jalan" })).toBeChecked();
    await expect(wa.getByText("Surat-Jalan-" + f.nomor + ".pdf")).toBeVisible();
    await expect(wa.getByRole("status")).toHaveText("80 mm · isi 78 mm · 1 halaman · tanpa harga");
    await cekTombolPopup(wa, "Kirim ke WA");
    if (skenario.nama === "satu") await gambar("wa");
    await expect(wa.getByLabel("Pesan")).toHaveValue(new RegExp("Surat Jalan .*" + skenario.barang.length + " barang dikirim"));
    let bytes: Uint8Array;
    if (hp) {
      await page.evaluate(() => delete document.documentElement.dataset.ujiBagikan);
      await wa.getByRole("button", { name: "Kirim ke WA" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-uji-bagikan", /Surat-Jalan/);
      bytes = Uint8Array.from(JSON.parse((await page.locator("html").getAttribute("data-uji-bagikan"))!).bytes);
    } else {
      await wa.getByRole("textbox", { name: /Penerima/ }).fill("");
      const [unduh] = await Promise.all([page.waitForEvent("download"), (async () => {
        await wa.getByRole("button", { name: "Kirim ke WA" }).click();
        await expect(wa).toBeHidden();
      })()]);
      expect(unduh.suggestedFilename()).toBe("Surat-Jalan-" + f.nomor + ".pdf");
      bytes = readFileSync((await unduh.path())!);
    }
    const pdfWA = await PDFDocument.load(bytes);
    cekSurat(pdfWA, tinggi);
    cekLogoPdf(pdfWA);
    expect(teksPdf(pdfWA)).toEqual(dariDaftar);

    await tombol(page, "Cetak").click();
    await expect(dialog.getByRole("radio", { name: /Nota Penjualan/ })).toBeChecked();
    await expect(lembar).toHaveCount(0);
    await lanjut.click();
    await expect(page.locator("html")).toHaveAttribute("data-uji-cetak", "nota");
    await expect(dialog).toBeHidden();
    await page.emulateMedia({ media: "print" });
    const nota = page.locator(".nota-outlet");
    await expect(nota.getByRole("img", { name: "Logo Snara Food" })).toBeVisible();
    await expect(nota.getByRole("img", { name: "Logo Snara Food" })).toHaveAttribute("src", "/brand/logo-snara-food.png");
    await expect(nota).toContainText("Rp98.765");
    await expect(nota).toContainText("Total");
    if (browserName === "chromium") {
      const pdf = await PDFDocument.load(await page.pdf({ preferCSSPageSize: true }));
      cekUkuran(pdf, pdf.getPageCount(), 210, 297);
    }
    await page.emulateMedia({ media: "screen" });
    if (skenario.nama === "satu") {
      const berikut = await fixture(banyak);
      try {
        await page.goto(alamat);
        await page.getByRole("searchbox", { name: "Cari penjualan" }).fill(berikut.nomor);
        await tombol(page, "Aksi " + berikut.nomor).click();
        await menu("Cetak").click();
        const dialogBerikut = page.getByRole("alertdialog", { name: "Cetak " + berikut.nomor });
        await expect(dialogBerikut.getByRole("radio", { name: /Nota Penjualan/ })).toBeChecked();
        await dialogBerikut.getByRole("radio", { name: /Surat Jalan/ }).check();
        await expect(dialogBerikut.getByRole("button", { name: "Ya, Lanjutkan" })).toBeEnabled();
        const tinggiBerikut = await lembar.evaluate((svg) => svg.getAttribute("viewBox")!.split(" ").at(-1));
        expect(Number(tinggiBerikut) * 25.4 / 72).toBeGreaterThan(tinggi + 80);
        await dialogBerikut.getByRole("button", { name: "Batal" }).click();
        await expect(lembar).toHaveCount(0);
      } finally { berikut.bersihkan(); }
    }
  } finally {
    try { await context.close(); } finally { f.bersihkan(); }
  }
});
