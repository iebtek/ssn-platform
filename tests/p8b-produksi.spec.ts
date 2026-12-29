import { buktiPopupCK } from "./p181-c-bukti";
import { klikAksiBilah, periksaAksiBilah } from "./bilah-aksi";
import { cariDaftarLog, bukaBarisLog } from "./siap-daftar-log";
import { cekTabelGeser, cekTabTabel, gambarTabel } from "./cek-tabel-geser";
import { cekJarakCetak, cekWarnaCetak } from "./cek-jarak-cetak";
import { auditAksesibilitas } from "./audit-aksesibilitas";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";
import { hariProduksi } from "./fixture-produksi-db";
import { fixtureP8b } from "./p8b-fixture";

const ruta = "/central-kitchen/";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

async function menuProduksi(page: Page, menu: string) {
  const sidebar = tombol(page, "Buka atau tutup menu");
  if (await sidebar.getAttribute("aria-expanded") !== "true") await sidebar.click();
  const nav = page.getByRole("navigation", { name: "Menu Central Kitchen", exact: true });
  await nav.getByRole("link", { name: menu, exact: true }).click();
  if (await sidebar.getAttribute("aria-expanded") === "true") await sidebar.click();
  await expect(page.getByRole("heading", { name: menu, exact: true, level: 1 })).toBeVisible();
}

async function layout(page: Page, lebar: number, dua: boolean) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  const ringkasan = page.locator("[data-ringkasan]");
  const isian = page.locator("[data-isian]");
  const [a, b] = await Promise.all([ringkasan.boundingBox(), isian.boundingBox()]);
  expect(a).not.toBeNull();
  expect(b).not.toBeNull();
  if (dua) {
    expect(a!.x).toBeGreaterThan(b!.x + b!.width - 1);
    await expect(page.locator("[data-angka-bilah]")).toBeHidden();
  } else {
    expect(a!.y + a!.height).toBeLessThan(b!.y);
    const angka = page.locator("[data-angka-bilah]");
    const label = angka.locator("span");
    const nilai = angka.locator("output");
    await expect(angka).toBeVisible();
    await expect(nilai).toHaveCSS("font-size", lebar >= 768 ? "24px" : "20px");
    await expect(nilai).toHaveCSS("font-weight", "700");
    expect((await label.boundingBox())!.x).toBeLessThan((await nilai.boundingBox())!.x);
  }
}

for (const tema of ["terang", "gelap"]) {
  test("P8b · rencana, masak, dua packing, selesai · " + tema, async ({ page, viewport, browserName, hasTouch }, info) => {
    const uji = await fixtureP8b(info.parallelIndex, info.config.workers);
    const { minyak, adonan, botol150, botol250, pouch } = uji;
    const tanggalPanjang = new Intl.DateTimeFormat("id-ID", {
      day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
    });
    const tanggalDari = (iso: string) => new Date(iso + "T00:00:00Z");
    const aksi = (nama: string) => tombol(page, nama);
    async function pilihHari(asal: string, tujuan: string, rentang = false) {
      const awal = tanggalDari(asal);
      const akhir = tanggalDari(tujuan);
      const jumlahBulan = (akhir.getUTCFullYear() - awal.getUTCFullYear()) * 12 + akhir.getUTCMonth() - awal.getUTCMonth();
      for (let n = 0; n < Math.abs(jumlahBulan); n++) {
        await aksi(jumlahBulan < 0 ? "Bulan sebelumnya" : "Bulan berikutnya").click();
      }
      const hari = aksi(tanggalPanjang.format(akhir));
      await hari.click();
      if (rentang) await hari.click();
    }
    async function pilihTanggalRencana(tujuan: string) {
      await page.locator("#tanggal-rencana").click();
      const kalender = page.getByRole("dialog", { name: "Pilih tanggal" });
      const [namaBulan, tahun] = (await kalender.getByRole("region").getByRole("heading").innerText()).split(" ");
      const formatBulan = new Intl.DateTimeFormat("id-ID", { month: "long", timeZone: "UTC" });
      const bulan = Array.from({ length: 12 }, (_, i) => formatBulan.format(Date.UTC(2000, i)))
        .indexOf(namaBulan) + 1;
      expect(bulan, "Bulan kalender Rencana").toBeGreaterThan(0);
      await pilihHari(tahun + "-" + String(bulan).padStart(2, "0") + "-01", tujuan);
    }
    const lebar = viewport!.width;
    const gambarP8h2 = tema === "terang" && process.env.P8H2_SCREENSHOTS && browserName === "chromium";
    await page.addInitScript(() => {
      window.open = (url) => { document.documentElement.dataset.waTujuan = String(url); return null; };
      Object.defineProperty(navigator, "canShare", { value: ({ files }: ShareData) => files?.length === 1 });
      Object.defineProperty(navigator, "share", { value: async ({ files, text }: ShareData) => {
        const file = files![0];
        const awalPdf = await file.slice(0, 5).text();
        Object.assign(window, { rencanaDibagikan: { nama: file.name, tipe: file.type, teks: text, awalPdf } });
      } });
    });
    const permintaan: string[] = [];
    page.on("request", (r) => {
      const p = new URL(r.url()).pathname;
      if (/^\/rest\/v1\/(rpc\/)?ck_/.test(p)) permintaan.push(p);
    });
    async function tangkap(nama: string) {
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
      if (tema === "terang" && process.env.P8B_SCREENSHOTS && nama.startsWith("log-")) {
        await page.evaluate(() => {
          (document.activeElement as HTMLElement | null)?.blur();
          document.querySelector("main > .overflow-y-auto")?.scrollTo({ top: 0, behavior: "instant" });
        });
        await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8e2/" + nama + "-" + lebar + ".png", animations: "disabled" });
        const judulRincian: Record<string, string> = {
          "log-packing-2": "Packing ke-2",
          "log-selesai": "Modal Aktual",
        };
        const rincian = judulRincian[nama];
        if (lebar === 360 && rincian) {
          await page.getByRole("heading", { name: rincian, exact: true }).scrollIntoViewIfNeeded();
          await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8e2/" + nama + "-rincian-360.png", animations: "disabled" });
        }
      }
    }
    async function axe() {
      const { violations } = await auditAksesibilitas(page);
      expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
    }
    async function posisiPesan(pesan: Locator) {
      await expect(pesan).toBeVisible();
      const judul = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
      const kotak = (await pesan.boundingBox())!;
      const ringkasan = (await page.locator("[data-ringkasan]").boundingBox())!;
      expect(kotak.y).toBeGreaterThan(judul.y + judul.height);
      expect(kotak.y + kotak.height).toBeLessThanOrEqual(ringkasan.y);
    }
    async function kartuFaseSatu() {
      for (const kartu of await page.locator("[data-isian] > [data-slot=card], [data-ringkasan] > [data-slot=card]").all()) {
        await expect(kartu).toHaveClass(/\bbg-sidebar\b/);
        await expect(kartu).toHaveCSS("padding-top", lebar === 1280 ? "24px" : "16px");
        await expect(kartu).not.toHaveCSS("box-shadow", "none");
      }
    }
    async function kotakRingkasan(judul: string) {
      const ringkasan = page.locator("[data-ringkasan]");
      const kotak = ringkasan.locator("[data-kotak-ringkasan]");
      await expect(ringkasan.getByRole("heading", { name: judul, exact: true })).toBeVisible();
      await expect(kotak).toHaveCSS("padding", "12px");
      await expect(kotak).toHaveCSS("border-radius", "8px");
      await expect(kotak).toHaveCSS("border-top-width", "1px");
      await expect(kotak.locator("div").first()).toHaveCSS("column-gap", "12px");
      if (lebar === 1280) expect((await ringkasan.boundingBox())!.width).toBe(300);

      const ukuran = await kotak.evaluate((el) => {
        const batas = el.getBoundingClientRect();
        const teks = (node: Element) => {
          const jangkauan = document.createRange();
          jangkauan.selectNodeContents(node);
          return Array.from(jangkauan.getClientRects(), ({ left, right, top, bottom }) => ({ left, right, top, bottom }));
        };
        return Array.from(el.querySelectorAll("dt"), (label) => {
          const nilai = label.nextElementSibling!;
          return {
            label: label.textContent,
            jumlahBaris: teks(label).length,
            tinggi: label.getBoundingClientRect().height,
            tinggiBaris: Number.parseFloat(getComputedStyle(label).lineHeight),
            diDalamKotak: teks(nilai).every(({ left, right, top, bottom }) =>
              left >= batas.left && right <= batas.right && top >= batas.top && bottom <= batas.bottom),
            barisNilai: teks(nilai).length,
          };
        });
      });
      expect(ukuran.length).toBeGreaterThan(0);
      for (const baris of ukuran) {
        expect(baris.barisNilai, baris.label ?? "").toBeGreaterThan(0);
        expect(baris.diDalamKotak, baris.label ?? "").toBe(true);
        expect(baris.jumlahBaris, baris.label ?? "").toBe(1);
        expect(baris.tinggi, baris.label ?? "").toBeCloseTo(baris.tinggiBaris);
      }
      return ukuran;
    }
    async function bilahMenempel() {
      const bilah = page.locator("[data-bilah]");
      await expect(bilah).toHaveCSS("position", "sticky");
      const jarak = await bilah.evaluate((el) => {
        const wadah = el.closest("section")!;
        const gulir = document.querySelector("main > .overflow-y-auto")!;
        const bilah = el.getBoundingClientRect();
        return { bawah: gulir.getBoundingClientRect().bottom - bilah.bottom, lebar: bilah.width - wadah.getBoundingClientRect().width };
      });
      expect(Math.abs(jarak.bawah)).toBeLessThanOrEqual(1);
      expect(jarak.lebar).toBeGreaterThanOrEqual(-1);
    }
    async function warnaBaris(tabel: Locator) {
      const contoh = tabel.locator("tbody tr").first();
      await expect(contoh.getByRole("cell").first()).toBeVisible();
      const warna = () => contoh.getByRole("cell").evaluateAll((sel) => sel.map((td) => {
        let elemen: Element | null = td;
        while (elemen) {
          const latar = getComputedStyle(elemen).backgroundColor;
          if (latar !== "rgba(0, 0, 0, 0)") return latar;
          elemen = elemen.parentElement;
        }
      }));
      expect(new Set(await warna()).size).toBe(1);
      await contoh.getByRole("cell").first().hover();
      await expect.poll(async () => new Set(await warna()).size).toBe(1);
    }
    async function tahap(aktif: number, sejajar = lebar === 1280, tanpaPacking = false) {
      const daftar = page.getByRole("list", { name: "Tahap Log Produksi" });
      const langkah = daftar.getByRole("listitem");
      await expect(langkah).toHaveCount(4);
      const identitas = (await page.locator("[data-kepala-detail] p").boundingBox())!;
      const penanda = (await daftar.boundingBox())!;
      if (sejajar) {
        expect(penanda.x).toBeGreaterThan(identitas.x + identitas.width);
        expect(Math.abs(penanda.y + penanda.height - (identitas.y + identitas.height))).toBeLessThanOrEqual(2);
      } else {
        expect(penanda.y).toBeGreaterThanOrEqual(identitas.y + identitas.height);
        expect(penanda.x).toBe(identitas.x);
      }
      await expect(daftar).toHaveCSS("font-size", "13px");
      for (const [i, nama] of ["Dimasak", tanpaPacking ? "Tanpa packing" : "Dipacking", "Periksa", "Selesai"].entries()) {
        const keadaan = tanpaPacking && i === 1 ? "dilewati" : aktif === 3 || i < aktif ? "selesai" : i === aktif ? "sekarang" : "belum";
        const suara = { dilewati: "Dipacking dilewati", selesai: "selesai", sekarang: "posisi sekarang", belum: "belum" }[keadaan];
        const butir = langkah.nth(i);
        const titik = butir.locator("[data-titik]");
        await expect(butir).toHaveText((keadaan === "sekarang" || keadaan === "belum" ? String(i + 1) : "") + nama + ", " + suara);
        await expect(butir).toHaveAttribute("data-keadaan", keadaan);
        await expect(titik).toHaveCSS("width", "20px");
        await expect(titik.locator("svg.lucide-check")).toHaveCount(keadaan === "selesai" ? 1 : 0);
        await expect(titik.locator("svg.lucide-minus")).toHaveCount(keadaan === "dilewati" ? 1 : 0);
      }
      await expect(daftar.locator("[aria-current]")).toHaveCount(1);
      await expect(langkah.nth(aktif)).toHaveAttribute("aria-current", "step");
      const tengah = await langkah.evaluateAll((butir) => butir.map((li) => Math.round(li.getBoundingClientRect().y)));
      expect(new Set(tengah).size).toBe(1);
    }
    const input = (nama: string) => page.getByRole("textbox", { name: nama, exact: true });
    async function kirim(nama: string) {
      await aksi(nama).click();
      const dialog = page.getByRole("alertdialog", { name: nama + "?", exact: true });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("status").filter({ hasText: "Memeriksa patokan opname…" })).toBeHidden({ timeout: 15_000 });
      await dialog.getByRole("button", { name: "Ya, Simpan", exact: true }).click();
    }

    await page.goto(ruta + "rencana-produksi/");
    await expect(page.getByText("Prototipe", { exact: true })).toHaveCount(0);
    if (tema === "gelap") await aksi("Ganti tema terang atau gelap").click();
    if (tema === "gelap") await expect(page.locator("html")).toHaveClass(/dark/);
    const daftarRencana = page.getByRole("table", { name: "Rencana Produksi", exact: true });
    const cariRencana = page.getByRole("textbox", { name: "Cari tanggal atau produk" });
    const daftarLog = page.getByRole("table", { name: "Log Produksi", exact: true });
    const rencanaHariIni = daftarRencana.getByRole("row").filter({ hasText: "Berjalan" }).filter({ hasText: uji.kode });
    await expect(page.getByRole("status").filter({ hasText: "Memuat dokumen…" })).toBeHidden({ timeout: 15_000 });
    await cariRencana.fill(uji.kode);
    const bukaRencanaHariIni = () => rencanaHariIni.getByRole("button", { name: /Lihat rencana/ }).click();
    await expect(rencanaHariIni).toContainText("1/4 batch");
    await warnaBaris(daftarRencana);
    await tangkap("rencana-daftar");
    await aksi("Buat Rencana").click();
    await expect(page.getByText("Belum ada produk pada tanggal ini.")).toBeVisible();
    await expect(aksi("Cetak")).toHaveCount(0);
    await expect(aksi("Kirim ke WA")).toHaveCount(0);
    await pilihTanggalRencana(uji.tanggal);
    await aksi("Simpan").click();
    await expect(page.getByRole("alert").filter({ hasText: "Rencana pada tanggal ini sudah ada." })).toBeVisible();
    await aksi("Batal").click();
    await expect(daftarRencana).toBeVisible();
    await bukaRencanaHariIni();
    await layout(page, lebar, lebar === 1280);
    if (lebar === 1280) {
      await page.setViewportSize({ width: 820, height: 900 });
      await layout(page, 820, false);
      await page.setViewportSize(viewport!);
    }
    await expect(aksi("Atur Produk").locator("svg.lucide-plus")).toBeVisible();
    await kartuFaseSatu();
    await warnaBaris(page.getByRole("table", { name: "Produk yang Dimasak" }));
    await aksi("Atur Produk").click();
    const aturProduk = page.getByRole("dialog", { name: "Atur Produk" });
    await expect(aturProduk.getByRole("columnheader", { name: "Satuan" })).toBeVisible();
    await aturProduk.getByRole("searchbox", { name: "Cari produk" }).fill(adonan);
    await expect(aturProduk.getByRole("checkbox", { name: adonan })).toBeDisabled();
    await tangkap("rencana-atur-produk");
    await aturProduk.getByRole("searchbox", { name: "Cari produk" }).fill(minyak);
    await expect(aturProduk.getByRole("checkbox", { name: adonan })).toHaveCount(0);
    await expect(aturProduk.getByRole("checkbox", { name: "Pilih semua hasil" })).toHaveCount(0);
    await aturProduk.getByRole("checkbox", { name: minyak }).uncheck();
    if (tema === "terang") await buktiPopupCK(aturProduk, "rencana-produksi");
    await expect(aturProduk.getByRole("checkbox", { name: minyak })).not.toBeChecked();
    await aturProduk.getByRole("button", { name: "Batal", exact: true }).click();
    await expect(input("Batch " + adonan)).toBeDisabled();
    const barangRencana = page.getByRole("table", { name: "Produk yang Dimasak" });
    const bahanRencana = page.getByRole("table", { name: "Total Kebutuhan Bahan" });
    if (lebar === 360) {
      await cekTabelGeser(barangRencana);
      await cekTabelGeser(bahanRencana);
      await cekTabTabel(input("Batch " + minyak), input("PIC " + minyak),
        barangRencana.getByRole("combobox", { name: "Prioritas " + minyak }));
    }
    if (tema === "terang") {
      await gambarTabel(page, barangRencana, "rencana-produk");
      await gambarTabel(page, bahanRencana, "rencana-bahan");
    }
    await expect(page.getByRole("button", { name: /Aktifkan|Acuan Baru|Tambah Acuan Packing/i })).toHaveCount(0);
    await expect(input("PIC " + minyak)).toHaveAccessibleDescription("14/40");
    await input("Batch " + minyak).fill("0");
    await aksi("Simpan").click();
    await expect(page.getByRole("alert").filter({ hasText: "Batch minimal 1" })).toBeVisible();
    await input("Batch " + minyak).fill("2");
    await expect(page.getByRole("textbox", { name: new RegExp("Jumlah .*" + adonan) })).toHaveCount(0);
    const botolRencana = input("Jumlah " + botol150 + " " + minyak);
    await botolRencana.fill("61");
    await aksi("Simpan").click();
    await expect(page.getByRole("alert").filter({ hasText: "melebihi hasil standar" })).toBeVisible();
    await botolRencana.fill("30");
    await input("Jumlah " + pouch + " " + minyak).fill("10");
    await expect(page.getByText(uji.satuanBotol + " · total 4.500 g", { exact: true })).toBeVisible();
    await expect(page.getByText("Sisa belum dikemas ± 2.000 g", { exact: true })).toBeVisible();
    await expect(page.getByRole("table", { name: "Total Kebutuhan Bahan" })
      .getByRole("row").filter({ hasText: uji.bahan("label") })).toContainText("40 pcs");
    await aksi("Simpan").click();
    await posisiPesan(page.getByRole("status").filter({ hasText: "Rencana produksi tersimpan" }));
    await kotakRingkasan("Ringkasan Rencana");
    await tangkap("rencana");
    if (tema === "terang" && process.env.P8G2_SCREENSHOTS) {
      await page.evaluate(() => document.querySelector("main > .overflow-y-auto")?.scrollTo(0, 0));
      await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8g2/rencana-" + lebar + ".png", animations: "disabled" });
      await page.getByRole("heading", { name: "Produk yang Dimasak", exact: true })
        .evaluate((el) => el.scrollIntoView({ block: "start" }));
      await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8g2/packing-" + lebar + ".png", animations: "disabled" });
      await page.getByRole("heading", { name: "Total Kebutuhan Bahan", exact: true })
        .evaluate((el) => el.scrollIntoView({ block: "start" }));
      await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8g2/kebutuhan-" + lebar + ".png", animations: "disabled" });
    }
    await page.evaluate(() => { window.print = () => { document.body.dataset.rencanaDicetak = "ya"; }; });
    await periksaAksiBilah(page, "Cetak", (item) => expect(item).toBeVisible());
    await aksi("Kirim ke WA").click();
    const wa = page.getByRole("dialog", { name: "Kirim Rencana ke WhatsApp" });
    await expect(wa.getByRole("textbox", { name: "Penerima" })).toHaveValue("");
    const pesanWA = wa.getByRole("textbox", { name: "Pesan" });
    await expect(pesanWA).toHaveValue(/^Halo Tim Dapur,\nberikut Rencana Produksi tanggal .+\(3 produk\)\.\n— Snara Food Central Kitchen$/);
    const namaPDF = "Rencana-" + uji.nomor + ".pdf";
    await expect(wa.getByText(namaPDF, { exact: true })).toBeVisible();
    await expect(wa.getByRole("status")).toContainText("A4 · 1 halaman");
    await expect(wa.getByText("PDF akan terunduh. Lampirkan ke chat di WhatsApp Web.")).toBeVisible({ visible: !hasTouch });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
    if (gambarP8h2) {
      await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8h2/rencana-wa-" + lebar + ".png", animations: "disabled" });
    }
    const teks = "[Contoh] Rencana untuk tim dapur";
    await pesanWA.fill(teks);
    const unduhan = hasTouch ? undefined : page.waitForEvent("download");
    await wa.getByRole("button", { name: "Kirim ke WA", exact: true }).click();
    await expect(wa).toHaveCount(0);
    if (unduhan) {
      expect((await unduhan).suggestedFilename()).toBe(namaPDF);
      await expect(page.locator("html")).toHaveAttribute("data-wa-tujuan", "https://web.whatsapp.com/send?" + new URLSearchParams({ text: teks }));
      expect(await page.evaluate(() => Reflect.get(window, "rencanaDibagikan"))).toBeUndefined();
    } else {
      expect(await page.evaluate(() => Reflect.get(window, "rencanaDibagikan"))).toEqual({
        nama: namaPDF, tipe: "application/pdf", teks, awalPdf: "%PDF-",
      });
      await expect(page.locator("html")).not.toHaveAttribute("data-wa-tujuan");
    }
    await klikAksiBilah(page, "Cetak");
    await expect(page.locator("body")).toHaveAttribute("data-rencana-dicetak", "ya");
    await page.emulateMedia({ media: "print" });
    const cetakRencana = page.getByRole("article", { name: "Cetak Rencana Produksi" });
    await cekWarnaCetak(cetakRencana);
    await expect(cetakRencana.getByRole("img", { name: "Logo Snara Food" })).toBeVisible();
    await expect(cetakRencana.locator("time")).not.toBeEmpty();
    if (gambarP8h2) {
      await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8h2/rencana-cetak-" + lebar + ".png", fullPage: true });
    }
    await expect(cetakRencana.getByRole("table", { name: "Produk yang dimasak" }).getByRole("row")
      .filter({ hasText: botol150 })).toContainText("30 " + uji.satuanBotol);
    await expect(cetakRencana.getByRole("table", { name: "Kebutuhan bahan" })).toContainText("Bahan packing");
    await cekJarakCetak(cetakRencana.getByRole("table", { name: "Kebutuhan bahan" }), "Butuh", "Satuan");
    await cekJarakCetak(cetakRencana.getByRole("table", { name: "Produk yang dimasak" }), "Hasil / Isi", "PIC");
    await expect(cetakRencana).toContainText("Diperiksa");
    await expect(cetakRencana).toContainText("INVENTORY");
    await expect(cetakRencana).not.toContainText("Rp");
    if (browserName === "chromium" && tema === "terang") {
      const pdf = await page.pdf({ preferCSSPageSize: true });
      const kertas = pdf.toString("latin1").match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
      expect(Math.round(Number(kertas?.[1]))).toBe(595);
      expect(Math.round(Number(kertas?.[2]))).toBe(842);
      expect(pdf.toString("latin1").match(/\/Type \/Page\b/g)).toHaveLength(1);
      if (process.env.P8G2_SCREENSHOTS && lebar === 1280) {
        await page.setViewportSize({ width: 794, height: 1123 });
        await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8g2/rencana-cetak.png" });
        await page.setViewportSize(viewport!);
      }
    }
    await page.emulateMedia({ media: "screen" });
    await axe();
    await input("Batch " + minyak).fill("4");
    await aksi("Batal").click();
    await bukaRencanaHariIni();
    await expect(input("Batch " + minyak)).toHaveValue("2");

    await menuProduksi(page, "Log Produksi");
    await cariDaftarLog(page, uji.kode);
    if (lebar === 360) {
      const wadah = page.getByRole("table", { name: "Log Produksi" }).locator("..");
      await wadah.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
      await expect.poll(() => wadah.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
      await wadah.evaluate((el) => { el.scrollLeft = 0; });
    }
    if (lebar === 360) {
      const pagination = page.getByRole("navigation", { name: "Pagination tabel" });
      await expect(pagination).toHaveCount(0);
    }
    await tangkap("log-daftar");
    await aksi("Di luar rencana").click();
    const kartuBahan = page.locator("[data-slot=card]").filter({ has: page.getByRole("heading", { name: "Kebutuhan Bahan" }) });
    const pilihProduk = kartuBahan.getByRole("combobox", { name: "Produk" });
    const tabelBahan = kartuBahan.getByRole("table", { name: "Kebutuhan Bahan" });
    const stok = tabelBahan.getByRole("columnheader", { name: "Stok tersedia" });
    await expect(aksi("Selesaikan Log")).toHaveCount(0);
    await expect(tabelBahan).toHaveCount(0);
    await pilihProduk.click();
    await page.getByRole("option", { name: minyak }).click();
    await expect(tabelBahan.getByText(uji.bahan("bawang"))).toBeVisible();
    await pilihProduk.click();
    await page.getByRole("option", { name: uji.bumbu }).click();
    await expect(tabelBahan.getByText(uji.bahan("bawang"))).toHaveCount(0);
    const kencur = tabelBahan.getByRole("row").filter({ hasText: uji.bahan("kencur") });
    await expect(kencur).toContainText("menyusut");
    const garam = tabelBahan.getByRole("row").filter({ hasText: uji.bahan("garam") });
    await expect(garam.getByRole("textbox", { name: "Berat sebelum diproses " + uji.bahan("garam") })).toHaveValue("1.000");
    await expect(garam.getByRole("textbox", { name: "Berat setelah diproses " + uji.bahan("garam") })).toHaveCount(0);
    await input("Berat setelah diproses " + uji.bahan("kencur")).fill("7200");
    await expect(kencur).toContainText("10%");
    await expect(kartuBahan.getByText("Susut dihitung otomatis.", { exact: false })).toBeVisible();
    const gulir = tabelBahan.locator("..");
    const lebarTabel = await gulir.evaluate((el) => el.scrollWidth - el.clientWidth);
    if (lebar === 1280) {
      expect(lebarTabel).toBeLessThanOrEqual(1);
      await expect(tabelBahan.locator("th br")).toHaveCount(2);
      expect((await stok.boundingBox())!.x).toBeGreaterThanOrEqual(
        await tabelBahan.getByRole("columnheader", { name: "Bahan", exact: true }).evaluate((el) => el.getBoundingClientRect().right),
      );
    } else {
      await cekTabelGeser(tabelBahan);
      await cekTabTabel(input("Berat sebelum diproses " + uji.bahan("kencur")), input("Berat setelah diproses " + uji.bahan("kencur")));
    }
    if (tema === "terang") await gambarTabel(page, tabelBahan, "log-bahan");
    await tangkap("log-luar-rencana");
    await aksi("Batal").click();

    const logAdonan = daftarLog.getByRole("row").filter({ hasText: adonan });
    await bukaBarisLog(logAdonan, "Lihat " + adonan);
    await expect(page.getByText("Jenis produk ini adalah Sub Produk. Hasil layak langsung masuk stok.")).toBeVisible();
    await expect(page.getByText(/curah/i)).toHaveCount(0);
    await expect(aksi("Simpan packing")).toHaveCount(0);
    await expect(aksi("Selesaikan Log")).toBeVisible();
    await tahap(2, lebar === 1280, true);
    await bilahMenempel();
    await kotakRingkasan("Stok Sub Produk");
    await tangkap("log-sub-produk");
    await aksi("Ubah hasil masak").click();
    await expect(aksi("Selesaikan Log")).toHaveCount(0);
    await input("Hasil Real").fill("24500");
    await kirim("Simpan hasil masak");
    await expect(page.getByRole("status").filter({ hasText: "Koreksi hasil masak tersimpan" })).toBeVisible();
    await expect(page.locator("[data-ringkasan]")).toContainText("24.500 g");
    await aksi("Batal").click();
    const rencana = daftarLog.getByRole("row").filter({ hasText: minyak }).filter({ hasText: "Belum dicatat" });
    await bukaBarisLog(rencana, "Catat hasil masak " + minyak);
    await expect(kartuBahan.getByText(minyak, { exact: true })).toBeVisible();
    await expect(pilihProduk).toHaveCount(0);
    await layout(page, lebar, lebar === 1280);
    if (lebar === 1280) {
      await page.setViewportSize({ width: 820, height: 900 });
      await layout(page, 820, false);
      await tahap(0, false);
      await page.setViewportSize(viewport!);
    }
    await input("Hasil Real").fill("9007199254740991");
    const nilaiPanjang = await kotakRingkasan("Ringkasan masak");
    if (lebar === 1280) expect(nilaiPanjang.find((r) => r.label === "Hasil real")!.barisNilai).toBeGreaterThan(1);
    await input("Hasil Real").fill("8700");
    await input("Berat setelah diproses " + uji.bahan("kulitAyam")).fill("5100");
    await input("Berat setelah diproses " + uji.bahan("bawang")).fill("1080");
    await expect(page.locator("[data-ringkasan]")).toContainText(/Rp\s*4\.552/);
    const peringatan = page.getByRole("status").filter({ hasText: "akan minus" });
    await expect(peringatan).toContainText("300 g");
    await posisiPesan(peringatan);
    await tahap(0);
    await kotakRingkasan("Ringkasan masak");
    await tangkap("log-masak");
    await axe();
    await kirim("Simpan hasil masak");
    await posisiPesan(page.getByRole("status").filter({ hasText: "Hasil masak tersimpan. Lanjut packing." }));
    await aksi("Batal").click();
    await bukaBarisLog(daftarLog.getByRole("row").filter({ hasText: minyak }).filter({ hasText: "Dipacking" }),
      "Lihat " + minyak);
    await expect(page.getByRole("heading", { name: "Packing ke-1" })).toBeVisible();
    await bilahMenempel();
    await warnaBaris(page.getByRole("table", { name: "Packing ke-1" }));
    await aksi("Atur Kemasan").click();
    const aturKemasan = page.getByRole("dialog", { name: "Atur Kemasan" });
    await expect(aturKemasan.getByRole("columnheader", { name: "Isi", exact: true })).toBeVisible();
    await tangkap("log-atur-kemasan");
    await axe();
    await aturKemasan.getByRole("searchbox", { name: "Cari kemasan" }).fill("Refill");
    await expect(aturKemasan.getByRole("row").filter({ hasText: pouch })).toContainText("250 g");
    await expect(aturKemasan.getByRole("checkbox", { name: botol150 })).toHaveCount(0);
    await aturKemasan.getByRole("button", { name: "Terapkan (3)", exact: true }).click();

    await expect(input("Layak jual " + botol150)).toHaveValue("30");
    await expect(input("Layak jual " + pouch)).toHaveValue("10");
    await input("Layak jual " + botol150).fill("5");
    const packingPertama = page.getByRole("table", { name: "Packing ke-1" });
    await expect(packingPertama.getByText("750 g")).toBeVisible();
    if (lebar === 360) {
      await cekTabelGeser(packingPertama);
      await cekTabTabel(input("Layak jual " + botol150), input("Tidak layak " + botol150));
    }
    if (tema === "terang") await gambarTabel(page, packingPertama, "log-packing");
    await expect(packingPertama.getByText(/Terbuang sebelum dikemas/)).toHaveCount(0);
    await input("Layak jual " + botol150).fill("18");
    await input("Tidak layak " + botol150).fill("2");
    await input("Layak jual " + botol250).fill("10");
    await input("Layak jual " + pouch).fill("8");
    await aksi("Simpan packing").click();
    const galatCatatanQC = page.getByRole("alert").filter({ hasText: "Isi Catatan" });
    await expect(galatCatatanQC).toBeVisible();
    await input("Catatan").fill("Segel bocor");
    await expect(galatCatatanQC).toBeHidden();
    await aksi("Simpan packing").click();
    await expect(page.getByRole("alert").filter({ hasText: "Tambahkan minimal 1 foto" })).toBeVisible();
    const gambarUji = await page.evaluate(() => {
      const kanvas = document.createElement("canvas");
      kanvas.width = 2000;
      kanvas.height = 1000;
      const ctx = kanvas.getContext("2d")!;
      ctx.fillStyle = "#e6e6e6";
      ctx.fillRect(0, 0, 2000, 1000);
      ctx.fillStyle = "#802b31";
      ctx.fillRect(580, 180, 840, 640);
      return kanvas.toDataURL().split(",")[1];
    });
    const berkasQC = { name: "foto-qc-uji.png", mimeType: "image/png", buffer: Buffer.from(gambarUji, "base64") };
    const pemilihFoto = page.locator('input[type="file"][aria-label="Foto QC"]');
    await expect(pemilihFoto).toHaveAttribute("capture", "environment");
    await pemilihFoto.setInputFiles(Array(4).fill(berkasQC));
    await expect(page.getByText("Maksimal 3 foto QC.")).toBeVisible();
    await pemilihFoto.setInputFiles(Array(3).fill(berkasQC));
    await expect(page.getByRole("img", { name: /^Foto QC/ })).toHaveCount(3);
    await expect(aksi("Ambil / pilih foto")).toBeDisabled();
    await aksi("Hapus foto QC 3").click();
    await aksi("Hapus foto QC 2").click();
    const fotoQC = page.getByRole("img", { name: "Foto QC 1", exact: true });
    await expect(fotoQC).toHaveAttribute("src", /^data:image\/jpeg;base64,/);
    await expect.poll(() => fotoQC.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight])).toEqual([1600, 800]);
    if (tema === "terang" && process.env.P8G2_QC_SCREENSHOTS) {
      await page.getByRole("heading", { name: "Foto", exact: true }).evaluate((el) => el.scrollIntoView({ block: "center" }));
      await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8g2/foto-qc-" + lebar + ".png", animations: "disabled" });
    }

    await expect(aksi("Atur Kemasan").locator("svg.lucide-plus")).toBeVisible();
    await tahap(1);
    await kotakRingkasan("Hasil masak dari Log ini");
    await tangkap("log-packing-1");
    await axe();
    await kirim("Simpan packing");
    await expect(page.getByRole("status").filter({ hasText: "Stok Terbuang Tidak layak" })).toContainText("300 g");
    await expect(aksi("Selesaikan Log")).toBeVisible();
    await expect(aksi("Simpan packing")).toHaveCount(0);
    await bilahMenempel();
    await tahap(2);
    await tangkap("log-dipacking");

    await aksi("Tambah packing").click();
    await tahap(1);
    if (uji.tanggal !== hariProduksi) {
      await page.locator("#tanggal-packing").click();
      await pilihHari(hariProduksi, uji.tanggal);
    }
    await input("Layak jual " + pouch).fill("5");
    await expect(aksi("Simpan packing")).toBeDisabled();
    await expect(page.getByRole("alert").filter({ hasText: "Melebihi hasil masak" })).toContainText("Hasil masak 1.200 g, kemasan memakai 1.250 g (kelebihan 50 g).");
    for (const galat of [page.getByRole("alert").filter({ hasText: "Melebihi hasil masak" }), input("Layak jual " + pouch)]) {
      const kotak = (await galat.boundingBox())!;
      expect(kotak.x).toBeGreaterThanOrEqual(0);
      expect(kotak.x + kotak.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    }
    await expect(input("Layak jual " + pouch)).toHaveAttribute("aria-invalid", "true");
    await tangkap("log-packing-2");
    await input("Layak jual " + pouch).fill("4");
    await input("Terbuang sebelum dikemas").fill("50");
    await expect(page.getByText("Terbuang sebelum dikemas (g)", { exact: true })).toBeVisible();
    if (tema === "terang" && process.env.P8B_SCREENSHOTS) {
      await input("Terbuang sebelum dikemas").evaluate((el: HTMLElement) => {
        el.blur();
        el.scrollIntoView({ block: "center" });
      });
      await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8e2/log-dibuang-" + lebar + ".png", animations: "disabled" });
    }
    await aksi("Simpan packing").click();
    await expect(page.getByRole("alert").filter({ hasText: "Isi Catatan bila ada yang terbuang sebelum dikemas" })).toBeVisible();
    await input("Catatan").fill("QC packing kedua diperiksa");
    await expect(galatCatatanQC).toBeHidden();
    await aksi("Simpan packing").click();
    await expect(page.getByRole("alert").filter({ hasText: "Tambahkan minimal 1 foto" })).toBeVisible();
    await pemilihFoto.setInputFiles(berkasQC);
    await expect(aksi("Simpan packing")).toBeEnabled();
    await kirim("Simpan packing");
    await aksi("Selesaikan Log").click();
    await expect(page.getByRole("alertdialog")).toContainText("150 g");
    if (tema === "terang" && process.env.P8B_SCREENSHOTS)
      await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8e2/log-konfirmasi-" + lebar + ".png", animations: "disabled" });
    await aksi("Selesaikan").click();
    await expect(page.locator("[data-ringkasan]")).toContainText("650 g · 7,2%");
    await expect(page.getByRole("heading", { name: "Modal Aktual" })).toBeVisible();
    const ringkasanTahap = page.getByRole("table", { name: "Ringkasan Tahap" });
    await expect(ringkasanTahap).toContainText("Terbuang sebelum dikemas 50 g");
    await expect(ringkasanTahap.getByRole("row").filter({ hasText: botol150 })).toContainText("18");
    await expect(ringkasanTahap.getByRole("row").filter({ hasText: botol150 })).toContainText("2 Tidak layak");
    await expect(ringkasanTahap.getByRole("row").filter({ hasText: botol150 })).not.toContainText(botol250);
    await expect(page.getByRole("img", { name: "Foto QC 1", exact: true })).toHaveCount(2);
    if (tema === "terang" && process.env.P8G2_QC_SCREENSHOTS) {
      await page.getByRole("heading", { name: "Foto · Packing ke-1", exact: true })
        .evaluate((el) => el.scrollIntoView({ block: "center" }));
      await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8g2/foto-qc-detail-" + lebar + ".png", animations: "disabled" });
    }
    await tahap(3);
    await kartuFaseSatu();
    await kotakRingkasan("Waste");
    await tangkap("log-selesai");
    await axe();
    if (tema === "gelap") {
      await page.emulateMedia({ media: "print" });
      await cekWarnaCetak(page.getByRole("article", { name: "Cetak Log Produksi" }));
      await page.emulateMedia({ media: "screen" });
    }
    if (browserName === "chromium" && tema === "terang") {
      await page.evaluate(() => { window.print = () => { document.body.dataset.cetakDiminta = "ya"; }; });
      await klikAksiBilah(page, "Cetak");
      await expect(page.locator("body")).toHaveAttribute("data-cetak-diminta", "ya");
      await page.emulateMedia({ media: "print" });
      await cekWarnaCetak(page.getByRole("article", { name: "Cetak Log Produksi" }));
      const cetak = page.getByRole("article", { name: "Cetak Log Produksi" });
      await expect(cetak.getByRole("img", { name: "Logo Snara Food" })).toBeVisible();
      if (gambarP8h2) {
        await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8h2/log-cetak-" + lebar + ".png", fullPage: true });
      }
      await expect(cetak.getByRole("heading", { level: 1 })).toHaveText("Log Produksi");
      await expect(cetak.getByText("Tim masak pagi", { exact: true })).toBeVisible();
      await expect(cetak.getByRole("table")).toHaveCount(4);
      await cekJarakCetak(cetak.getByRole("table", { name: "Ringkasan Tahap" }), "Masuk stok");
      await cekJarakCetak(cetak.getByRole("table", { name: "Berat bahan menyusut" }), "Susut");
      await expect(cetak.getByText(uji.bahan("kulitAyam"), { exact: true })).toBeVisible();
      await expect(cetak.getByRole("table", { name: "Ringkasan Tahap" })).toContainText(pouch);
      await expect(cetak).toContainText("650 g · 7,2%");
      await expect(cetak).toContainText("Foto: 2 foto");
      await expect(cetak.getByRole("img", { name: /^Foto QC/ })).toHaveCount(0);
      await expect(cetak.getByRole("table", { name: "Ringkasan Tahap" }).getByRole("row").filter({ hasText: botol150 })).toContainText("18");
      await expect(cetak.getByRole("table", { name: "Ringkasan Tahap" })).toContainText("Terbuang sebelum dikemas 50 g");
      await expect(page.getByRole("link", { name: "Kembali ke Log Produksi" })).toBeHidden();
      await expect(page.getByText("Log Produksi selesai.", { exact: true })).toBeHidden();
      await expect(page.getByText("Prototipe")).toBeHidden();
      await expect(page.getByRole("list", { name: "Tahap Log Produksi" })).toBeHidden();
      const pdf = await page.pdf({ preferCSSPageSize: true });
      expect(pdf.toString("latin1").match(/\/Type \/Page\b/g)).toHaveLength(1);
      const ukuranKertas = pdf.toString("latin1").match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
      expect(ukuranKertas).not.toBeNull();
      expect(Math.round(Number(ukuranKertas![1]))).toBe(595);
      expect(Math.round(Number(ukuranKertas![2]))).toBe(842);
      if (process.env.P8B_SCREENSHOTS && lebar === 1280) {
        await page.setViewportSize({ width: 794, height: 1123 });
        await page.screenshot({ path: "docs/modul/produksi-ck/qa-screenshot/p8e2/log-cetak-a4.png", fullPage: true });
        await page.setViewportSize(viewport!);
      }
      await page.emulateMedia({ media: "screen" });
    }

    await page.getByRole("link", { name: "Kembali ke Log Produksi" }).click();
    await expect(page.getByRole("row").filter({ hasText: minyak }).filter({ hasText: "Selesai" })).toBeVisible();
    await menuProduksi(page, "Rencana Produksi");
    await cariRencana.fill(uji.kode);
    await expect(rencanaHariIni).toContainText("3/4 batch");
    await bukaRencanaHariIni();
    await expect(input("Batch " + minyak)).toBeDisabled();
    await klikAksiBilah(page, "Void");
    await page.getByRole("alertdialog", { name: "Void Rencana?" }).getByLabel("Alasan Void").fill("Penyesuaian jumlah produksi hari ini.");
    await aksi("Void Rencana").click();
    await expect(page.getByRole("status").filter({ hasText: "1 produk dibatalkan. 2 produk sudah dimasak tetap berjalan." })).toBeVisible();
    await expect(page.getByRole("alertdialog", { name: "Void Rencana?" })).toBeHidden();
    await expect(input("Batch " + minyak)).toBeDisabled();
    await page.getByRole("link", { name: "Kembali ke Rencana Produksi", exact: true }).click();
    await expect(rencanaHariIni).toContainText("3/3 batch");
    await menuProduksi(page, "Log Produksi");
    await cariDaftarLog(page, uji.kode);
    await bukaBarisLog(logAdonan, "Lihat " + adonan);
    await aksi("Selesaikan Log").click();
    await expect(page.getByRole("alertdialog")).toContainText("24.500 g tercatat sebagai stok Sub Produk");
    await aksi("Selesaikan").click();
    await expect(page.getByText(/curah/i)).toHaveCount(0);
    await expect(aksi("Ubah hasil masak")).toHaveCount(0);
    await tahap(3, lebar === 1280, true);
    await tangkap("log-sub-produk-selesai");
    await menuProduksi(page, "Rencana Produksi");
    await cariRencana.fill(uji.kode);
    await expect(daftarRencana.getByRole("row").filter({ hasText: "Selesai" }).filter({ hasText: adonan })).toContainText("3/3 batch");

    await aksi("Buat Rencana").click();
    await pilihTanggalRencana(uji.tanggalBaru);
    await aksi("Atur Produk").click();
    await aturProduk.getByRole("searchbox", { name: "Cari produk" }).fill(minyak);
    await aturProduk.getByRole("checkbox", { name: minyak }).check();
    await aturProduk.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
    await input("PIC " + minyak).fill("Tim masak");
    await expect(input("PIC " + minyak)).toHaveAccessibleDescription("9/40");
    const [simpanBaru] = await Promise.all([
      page.waitForResponse((r) => new URL(r.url()).pathname === "/rest/v1/rpc/ck_simpan_rencana"),
      aksi("Simpan").click(),
    ]);
    const hasilSimpan = await simpanBaru.json();
    expect(simpanBaru.ok(), "Simpan Rencana · " + simpanBaru.status() + " · " + (hasilSimpan.message ?? "")).toBe(true);
    expect(hasilSimpan).toMatchObject({ id: expect.any(String), status: "Aktif" });
    await expect(page.getByRole("status").filter({ hasText: "Rencana produksi tersimpan" })).toBeVisible();
    await aksi("Batal").click();
    const tanggalSimpan = new Intl.DateTimeFormat("id-ID", {
      day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC",
    }).format(tanggalDari(uji.tanggalBaru));
    const direncanakan = daftarRencana.getByRole("row").filter({ hasText: "Direncanakan" }).filter({ hasText: minyak })
      .filter({ has: page.getByRole("cell", { name: tanggalSimpan, exact: true }) });
    await expect(direncanakan).toContainText("0/1");
    await cariRencana.press("ControlOrMeta+A");
    await cariRencana.pressSequentially("tidak cocok");
    await expect(cariRencana).toHaveValue("tidak cocok");
    await expect(direncanakan).toHaveCount(0);
    await page.getByRole("textbox", { name: "Cari tanggal atau produk" }).fill(minyak);
    await expect(direncanakan).toBeVisible();
    await direncanakan.getByRole("button", { name: /Lihat rencana/ }).click();
    await klikAksiBilah(page, "Void");
    await page.getByRole("alertdialog", { name: "Void Rencana?" }).getByLabel("Alasan Void").fill("Jadwal produksi dibatalkan.");
    await aksi("Void Rencana").click();
    await page.getByRole("link", { name: "Kembali ke Rencana Produksi" }).click();
    const diVoid = daftarRencana.getByRole("row").filter({ hasText: "Void" }).filter({ hasText: minyak });
    const selesai = daftarRencana.getByRole("row").filter({ hasText: "Selesai" }).filter({ hasText: minyak });
    await expect(diVoid).toContainText("0/1");
    await aksi("Filter Tanggal").click();
    await aksi("Hari Ini").click();
    await aksi("Terapkan").click();
    await expect(selesai).toHaveCount(uji.tanggal === hariProduksi ? 1 : 0);
    await expect(diVoid).toHaveCount(0);
    await page.getByRole("button", { name: /^Filter Tanggal/ }).click();
    await aksi("Hapus filter").click();
    await aksi("Filter Tanggal").click();
    await pilihHari(hariProduksi, uji.tanggal, true);
    await aksi("Terapkan").click();
    await expect(selesai).toBeVisible();
    await expect(diVoid).toHaveCount(0);
    await page.getByRole("button", { name: /^Filter Tanggal/ }).click();
    await aksi("Hapus filter").click();
    await expect(page.getByRole("dialog", { name: "Pilih rentang tanggal" })).toBeHidden();
    await aksi("Filter Status").click();
    await page.getByRole("option", { name: "Void", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(diVoid).toBeVisible();
    await expect(selesai).toHaveCount(0);
    await diVoid.getByRole("button", { name: /Lihat rencana/ }).click();
    await expect(aksi("Cetak")).toHaveCount(0);
    await expect(aksi("Kirim ke WA")).toHaveCount(0);
    await menuProduksi(page, "Log Produksi");
    await cariDaftarLog(page, uji.kode);
    await aksi("Di luar rencana").click();
    await pilihProduk.click();
    await page.getByRole("option", { name: uji.wonton, exact: true }).click();
    await input("Hasil Real").fill("400");
    await kirim("Simpan hasil masak");
    await expect(input("Layak jual " + uji.plastik10)).toBeVisible();
    await expect(page.getByText("Terbuang sebelum dikemas (pcs)", { exact: true })).toBeVisible();
    await expect(aksi("Selesaikan Log")).toHaveCount(0);
    await tangkap("log-packing-wonton");
    await input("Terbuang sebelum dikemas").fill("2");
    await aksi("Simpan packing").click();
    await expect(page.getByRole("alert").filter({ hasText: "Isi Catatan bila ada yang terbuang sebelum dikemas" })).toBeVisible();
    expect(permintaan).toEqual(expect.arrayContaining([
      "/rest/v1/rpc/ck_data_produksi", "/rest/v1/rpc/ck_rencana", "/rest/v1/rpc/ck_log_produksi",
    ]));
    expect(permintaan.filter((r) => /\/ck_(simpan_rencana|simpan_log_masak|simpan_packing|selesaikan_log|void_rencana)$/.test(r))
      .map((r) => r.split("/").pop())).toEqual([
      "ck_simpan_rencana", "ck_simpan_log_masak", "ck_simpan_log_masak", "ck_simpan_packing", "ck_simpan_packing",
      "ck_selesaikan_log", "ck_void_rencana", "ck_selesaikan_log", "ck_simpan_rencana", "ck_void_rencana", "ck_simpan_log_masak",
    ]);
  });
}
