import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test, type Page } from "@playwright/test";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storageUji } from "./local-auth.mjs";

const { PDFDocument, decodePDFRawStream, PDFRawStream, PDFArray } = createRequire(
  process.cwd() + "/apps/web/package.json",
)("pdf-lib") as typeof import("../apps/web/node_modules/pdf-lib");
const contoh = JSON.parse(readFileSync("docs/modul/produksi-ck/referensi-surat-jalan/contoh-35-barang.json", "utf8")) as {
  nomor: string; tanggal: string; pembeli: string; catatan_pengiriman: string;
  barang: { no: number; nama: string; varian: string; jumlah: number; satuan: string }[];
};
const alamat = "/central-kitchen/penjualan-ke-outlet/";
const hargaUji = 98765;
const petik = (s: string) => "'" + s.replaceAll("'", "''") + "'";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function fixture() {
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
  const nomor = contoh.nomor + "-" + kode;
  const produk = contoh.barang.map((b) => ({ ...b, induk: randomUUID(), id: randomUUID() }));
  const produkSQL = produk.flatMap((b) => [
    "(" + [petik(b.induk), petik("P12F-" + kode + "-I" + b.no), petik(b.nama), "'Produk'", "null", "'g'", "null"].join(",") + ")",
    "(" + [petik(b.id), petik("P12F-" + kode + "-V" + b.no), petik(b.nama + " " + b.varian), "'Varian'", petik(b.induk), petik(b.satuan), petik(b.varian)].join(",") + ")",
  ]);
  sql(`begin;
    insert into ck.produk(id,kode,nama,jenis_produk,produk_induk_id,satuan_hasil,kemasan) values ${produkSQL.join(",")};
    insert into ck.pembeli(id,nama,telepon) values (${petik(pembeli)},${petik("Pembeli Uji " + kode)},'uji');
    insert into ck.penjualan(id,nomor,tanggal,pembeli_id,pembeli_nama,status,catatan,total,dibuat_oleh,peran_pembuat)
    values (${petik(id)},${petik(nomor)},${petik(contoh.tanggal)},${petik(pembeli)},${petik(contoh.pembeli)},'Final',
      ${petik(contoh.catatan_pengiriman)},${produk.reduce((sum, b) => sum + b.jumlah * hargaUji, 0)},${petik(sesi.user.id)},'inventory');
    insert into ck.penjualan_baris(penjualan_id,urutan,jenis_item,item_id,nama_barang,satuan,konversi,qty,qty_dasar,harga_jual_master,harga,subtotal,harga_diubah)
    values ${produk.map((b) => "(" + [
      petik(id), b.no, "'produk'", petik(b.id), petik(b.nama + " " + b.varian), petik(b.satuan), 1, b.jumlah, b.jumlah,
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

function teksPdf(pdf: Awaited<ReturnType<typeof PDFDocument.load>>) {
  return pdf.getPages().map((p) => {
    const aliran = p.node.Contents();
    const daftar = aliran instanceof PDFArray ? aliran.asArray().map((ref) => pdf.context.lookup(ref)) : [aliran];
    return daftar.flatMap((isi) => {
      if (!(isi instanceof PDFRawStream)) return [];
      const instruksi = Buffer.from(decodePDFRawStream(isi).decode()).toString("latin1");
      return Array.from(instruksi.matchAll(/<([0-9A-F]+)> Tj/g),
        ([, hex]) => Buffer.from(hex, "hex").toString("latin1"));
    });
  });
}

test("Surat Jalan sama dari daftar, detail, cetak, dan lampiran WA; Nota tetap A4", async ({ browser, baseURL, browserName }, info) => {
  const bukti = Boolean(process.env.P12F_GAMBAR) && browserName === "chromium";
  const f = await fixture();
  const context = await browser.newContext({
    ...info.project.use, baseURL, storageState: f.storageState, colorScheme: "light", acceptDownloads: true,
  });
  try {
    const page = await context.newPage();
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
      Object.defineProperty(navigator, "canShare", { value: () => true });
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
    const pilihSurat = async () => {
      await expect(dialog.getByRole("radio", { name: /Nota Penjualan/ })).toBeChecked();
      await dialog.getByRole("radio", { name: /Surat Jalan/ }).check();
      await expect(dialog).toContainText("Perkiraan 4 lembar");
      await expect(lanjut).toBeEnabled();
      await expect(page.locator(".nota-outlet")).toHaveCount(0);
    };

    await bukaAksi();
    await menu("Cetak").click();
    await pilihSurat();
    const dariDaftar = await isi();
    expect(dariDaftar.map((h) => h.filter((s) => /^\d\d$/.test(s)))).toEqual([
      ["01", "02", "03", "04", "05", "06", "07", "08"],
      ["09", "10", "11", "12", "13", "14", "15", "16", "17", "18"],
      ["19", "20", "21", "22", "23", "24", "25", "26", "27", "28"],
      ["29", "30", "31", "32", "33", "34", "35"],
    ]);
    expect(dariDaftar.flat().filter((s) => s === "Pembeli" || s === "Dibuat oleh")).toHaveLength(2);
    expect(dariDaftar[0]).toEqual(expect.arrayContaining(["Pembeli", "Dibuat oleh", "Inventory", contoh.pembeli]));
    expect(dariDaftar[3]).toEqual(expect.arrayContaining(["Diterima", "Diserahkan", contoh.catatan_pengiriman]));
    expect(dariDaftar.flat().join(" ")).not.toMatch(/\bRp|98\.765|98765/);
    for (const b of contoh.barang) {
      const lokasi = dariDaftar.find((h) => h.includes(String(b.no).padStart(2, "0")))!;
      expect(lokasi).toEqual(expect.arrayContaining([b.nama, b.varian]));
    }

    if (browserName === "chromium") {
      await page.emulateMedia({ media: "print" });
      const pdf = await PDFDocument.load(await page.pdf({ preferCSSPageSize: true }));
      cekUkuran(pdf, 4, 100, 150);
      if (bukti && info.project.name === "chromium-1280") {
        await lembar.first().screenshot({ path: "/tmp/p12f/hasil1.png", scale: "css" });
        await lembar.last().screenshot({ path: "/tmp/p12f/hasil4.png", scale: "css" });
      }
      await page.emulateMedia({ media: "screen" });
    }
    await dialog.getByRole("button", { name: "Batal" }).click();
    await bukaAksi();
    await menu("Lihat detail").click();
    await tombol(page, "Tindakan").click();
    await menu("Cetak").click();
    await pilihSurat();
    expect(await isi()).toEqual(dariDaftar);
    if (bukti) await page.screenshot({
      path: "docs/modul/produksi-ck/qa-screenshot/p12f/pilih-cetak-" + page.viewportSize()!.width + ".png",
      animations: "disabled", scale: "css",
    });
    const hp = await page.evaluate(() => matchMedia("(pointer: coarse)").matches);
    await lanjut.click();
    if (hp) {
      await expect(page.locator("html")).toHaveAttribute("data-uji-bagikan", /Surat-Jalan/);
      const bagikan = JSON.parse((await page.locator("html").getAttribute("data-uji-bagikan"))!);
      const pdfHP = await PDFDocument.load(Uint8Array.from(bagikan.bytes));
      cekUkuran(pdfHP, 4, 100, 150);
      expect(teksPdf(pdfHP)).toEqual(dariDaftar);
    } else {
      await expect(page.locator("html")).toHaveAttribute("data-uji-cetak", "surat");
    }
    await expect(dialog).toBeHidden();

    await tombol(page, "Tindakan").click();
    await menu("Kirim ke WA").click();
    const wa = page.getByRole("dialog", { name: "Kirim Nota ke WhatsApp" });
    await expect(wa.getByRole("radio", { name: "Nota A4" })).toBeChecked();
    await expect(wa.getByLabel("Pesan")).toHaveValue(/total Rp/);
    await wa.getByText("Surat Jalan", { exact: true }).click();
    await expect(wa.getByRole("radio", { name: "Surat Jalan" })).toBeChecked();
    await expect(wa.getByText("Surat-Jalan-" + f.nomor + ".pdf")).toBeVisible();
    await expect(wa.getByRole("status")).toHaveText("100 × 150 mm · 4 halaman · tanpa harga");
    await expect(wa.getByLabel("Pesan")).toHaveValue(/Surat Jalan .*35 barang dikirim/);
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
    cekUkuran(pdfWA, 4, 100, 150);
    expect(teksPdf(pdfWA)).toEqual(dariDaftar);

    await tombol(page, "Tindakan").click();
    await menu("Cetak").click();
    await expect(dialog.getByRole("radio", { name: /Nota Penjualan/ })).toBeChecked();
    await expect(lembar).toHaveCount(0);
    await lanjut.click();
    await expect(page.locator("html")).toHaveAttribute("data-uji-cetak", "nota");
    await expect(dialog).toBeHidden();
    await page.emulateMedia({ media: "print" });
    const nota = page.locator(".nota-outlet");
    await expect(nota.getByRole("img", { name: "Logo Snara Food" })).toBeVisible();
    await expect(nota).toContainText("Rp98.765");
    if (browserName === "chromium") {
      const pdf = await PDFDocument.load(await page.pdf({ preferCSSPageSize: true }));
      cekUkuran(pdf, pdf.getPageCount(), 210, 297);
    }
    await page.emulateMedia({ media: "screen" });
  } finally {
    await context.close();
    f.bersihkan();
  }
});
