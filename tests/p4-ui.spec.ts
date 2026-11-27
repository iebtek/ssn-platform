import { cekJarakTabel, buktiJarakTabel } from "./cek-jarak-tabel";
import { buktiPutaranB } from "./bukti-putaran-b";
import { test, expect, type Locator, type Page } from "@playwright/test";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";

// Data tampilan tetap untuk perbandingan. Tes transaksi P4 memakai Supabase lokal.
const states = ["Draf", "Menunggu", "Diproses", "Diterima", "Void"];
const namaLama = "Tepung Terigu Contoh Kemasan Lama CK";
function docs(prefix: string, statuses: string[]) {
  return statuses.map((status, i) => ({
    id: prefix + i,
    nomor: prefix + "-20261127-00" + (i + 1),
    tanggal: i === 0 ? "2026-11-25" : "2026-11-27",
    dibuat_pada: "2026-11-27T00:00:00Z",
    status,
    supplier_id: "s",
    total: 61000,
    catatan: "Catatan contoh",
    ...(prefix === "FP" ? { nomor_supplier: "REF-" + (i + 1) } : {}),
  }));
}
const baris = {
  id: "b1",
  bahan_id: "b",
  satuan: "kg",
  konversi: 1,
  qty: 1,
  qty_diterima: 1,
  harga_satuan: 61000,
  subtotal: 61000,
};
const data: Record<string, unknown> = {
  ck_purchase_order: docs("PO", states),
  ck_faktur: docs("FP", ["Draf", "Diterima", "Void"]),
  ck_supplier: [{ id: "s", nama: "Supplier Tepung", status: "aktif", kota: "Kota Contoh" }],
  ck_kategori: [
    { id: "k", nama: "Bahan kering" },
    { id: "k2", nama: "Rempah" },
  ],
  ck_bahan: [
    { id: "b", nama: namaLama, sku: "P4-UI", kategori_id: "k", status: "aktif" },
    { id: "b2", nama: "Jahe", sku: "P4-JAHE", kategori_id: "k2", status: "aktif" },
  ],
  ck_bahan_satuan: [
    { bahan_id: "b2", satuan: "g", urutan: 1, konversi_ke_dasar: 1, status: "aktif" },
    { bahan_id: "b", satuan: "sak", urutan: 2, konversi_ke_dasar: 25, status: "aktif" },
    {
      sku: "IMP-unit",
      bahan_id: "b",
      satuan: "kg",
      urutan: 1,
      konversi_ke_dasar: 1,
      harga_beli: 61000,
      status: "aktif",
    },
  ],
  ck_purchase_order_baris: [baris],
  ck_faktur_baris: [baris],
  ck_sisa_po: [{ po_baris_id: "b1", sudah_diterima: 0 }],
};
async function cocok(label: string, nyata: Locator, acuan: Locator, properti: string[]) {
  const css = (l: Locator) =>
    l.first().evaluate((el, keys) => keys.map((k) => getComputedStyle(el).getPropertyValue(k)), properti);
  await expect(nyata.first(), label).toBeVisible();
  expect(await css(nyata), label + " · " + properti.join(", ")).toEqual(await css(acuan));
}
async function cekBeku(tabel: Locator, index: number) {
  const wadah = tabel.locator("..");
  const batas = tabel.locator("tbody tr").first().getByRole("cell").nth(index);
  const before = (await batas.boundingBox())!;
  const shadow = () => batas.evaluate((el) => getComputedStyle(el, "::after").content);
  expect(await shadow()).toBe("none");
  await wadah.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
  });
  await expect.poll(() => wadah.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await expect.poll(shadow).not.toBe("none");
  expect(Math.abs((await batas.boundingBox())!.x - before.x)).toBeLessThan(1);
  await wadah.evaluate((el) => {
    el.scrollLeft = 0;
  });
  await expect.poll(shadow).toBe("none");
}
async function banding(kiri: Page, kanan: Page, nama: string) {
  if (!process.env.P4_SCREENSHOTS) return;
  const images = await Promise.all(
    [kiri, kanan].map(async (p) => (await p.screenshot({ animations: "disabled" })).toString("base64")),
  );
  const hasil = await kanan.evaluate(async (sumber) => {
    const [a, b] = await Promise.all(
      sumber.map(async (src) => {
        const im = new Image();
        im.src = "data:image/png;base64," + src;
        await im.decode();
        return im;
      }),
    );
    const c = document.createElement("canvas");
    c.width = a.width + b.width;
    c.height = Math.max(a.height, b.height);
    const ctx = c.getContext("2d")!;
    ctx.drawImage(a, 0, 0);
    ctx.drawImage(b, a.width, 0);
    return c.toDataURL("image/png").split(",")[1];
  }, images);
  const dir = "docs/modul/produksi-ck/qa-screenshot/p4";
  await mkdir(dir, { recursive: true });
  await writeFile(dir + "/banding-" + nama + ".png", Buffer.from(hasil, "base64"));
}
for (const tema of ["terang", "gelap"])
  test("P4 · kesamaan visual " + tema, async ({ page, browser, baseURL, viewport }, info) => {
    const ref = await browser.newPage({
      baseURL,
      viewport,
      reducedMotion: "reduce",
      storageState: storageUji(await sesiUji("qa-p4-ui-" + randomUUID(), "manager", true)),
    });
    for (const tab of [page, ref])
      await tab.addInitScript(
        (t) => localStorage.setItem("ssn-theme", t),
        tema === "gelap" ? "dark" : "light",
      );
    await page.route("**/rest/v1/ck_*", (r) => {
      const url = new URL(r.request().url());
      const view = url.pathname.split("/").pop()!;
      if (url.searchParams.get("po_id") === "eq.PO2") {
        if (view === "ck_purchase_order_baris")
          return r.fulfill({ json: [baris, { ...baris, id: "b2-bar", bahan_id: "b2", satuan: "g" }] });
        if (view === "ck_sisa_po") return r.fulfill({ json: [{ po_baris_id: "b1", sudah_diterima: 1 }] });
      }
      return r.fulfill({ json: data[view] ?? [] });
    });
    const bentuk = ["height", "border-radius", "font-size", "padding-left", "padding-right"];

    const judul = ["font-size", "font-weight", "letter-spacing", "line-height"];
    const kartu = ["padding-top", "padding-left", "gap", "border-radius", "box-shadow", "background-color"];
    for (const [jenis, slug] of [
      ["PO", "purchase-order"],
      ["FP", "faktur-pembelian"],
    ]) {
      await ref.goto("/gaya/b/stok/", { waitUntil: "domcontentloaded" });
      await expect(ref.getByRole("button", { name: "Filter Kategori" })).toBeVisible();
      await page.goto("/central-kitchen/" + slug + "/");
      await expect(page.getByRole("button", { name: "Buat Dokumen" })).toBeEnabled();
      for (const tab of [page, ref])
        expect(await tab.locator("html").evaluate((el) => el.classList.contains("dark"))).toBe(
          tema === "gelap",
        );
      const shot = (layar: string) =>
        info.project.name.startsWith("chromium") &&
        (process.env.P4_SCREENSHOTS !== "kompat" || (jenis === "FP" && ["form", "detail"].includes(layar)))
          ? banding(ref, page, [jenis, layar, page.viewportSize()!.width, tema].join("-"))
          : Promise.resolve();
      await cocok("judul daftar", page.locator("h1"), ref.locator("h1"), judul);
      await cocok(
        "isian cari",
        page.getByRole("textbox", { name: "Cari dokumen" }),
        ref.getByRole("textbox", { name: "Cari barang" }),
        bentuk,
      );
      const buatDokumen = page.getByRole("button", { name: "Buat Dokumen" });
      await cocok(
        "tombol utama",
        buatDokumen,
        ref.getByRole("link", { name: "Buat faktur" }),
        viewport!.width === 360 ? bentuk.filter((p) => p !== "height") : bentuk,
      );
      if (viewport!.width === 360) expect((await buatDokumen.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      for (const selector of [
        "[role=toolbar]",
        ...(viewport!.width === 360 ? [] : ["[role=toolbar] > div:first-child"]),
        "thead th",
        "tbody tr",
        "tbody td",
        "button[aria-label^=Aksi]",
        'button[aria-label="Halaman berikutnya"]',
      ]) {
        await cocok(
          selector,
          page.locator(selector),
          ref.locator(selector),
          selector.includes("toolbar") ? ["gap", "align-items"] :
            /^(thead th|tbody td)$/.test(selector) ? bentuk.filter((p) => !p.startsWith("padding-")) : bentuk,
        );
      }
      for (const status of jenis === "PO" ? states : ["Draf", "Diterima", "Void"]) {
        const nada = (
          {
            Draf: "bg-muted",
            Menunggu: "bg-warning",
            Diproses: "bg-blue-100",
            Diterima: "bg-success",
            Void: "bg-destructive",
          } as Record<string, string>
        )[status];
        await expect(
          page.locator("tbody span").filter({ hasText: new RegExp("^" + status + "$") }),
        ).toHaveClass(new RegExp(nada));
        const acuan = ref.locator(status === "Diterima" ? "tbody span.bg-success" : "tbody span.bg-warning");
        await cocok(
          "badge " + status,
          page.locator("tbody span").filter({ hasText: new RegExp("^" + status + "$") }),
          acuan,
          ["border-radius", "font-size", "font-weight"],
        );
      }
      const ukuranHalaman = await page.getByLabel("Baris per halaman").boundingBox();
      const halamanBerikut = await page.getByRole("button", { name: "Halaman berikutnya" }).boundingBox();
      expect(
        Math.abs(ukuranHalaman!.y - halamanBerikut!.y),
        slug + " · pager satu baris",
      ).toBeLessThanOrEqual(1);
      expect(halamanBerikut!.x + halamanBerikut!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
      await cocok(
        "filter tanggal",
        page.getByRole("button", { name: "Filter Tanggal", exact: true }),
        ref.getByRole("button", { name: "Filter Kategori" }),
        [...bentuk, "border-style"],
      );
      await expect(
        page.getByRole("table").getByRole("cell", { name: "27/11/2026", exact: true }).first(),
      ).toBeVisible();
      if (viewport!.width === 360)
        await cekBeku(
          page.getByRole("table", { name: jenis === "PO" ? "Purchase Order" : "Faktur Pembelian" }),
          0,
        );
      await shot("daftar");
      const tanggal = page.getByRole("button", { name: "Filter Tanggal", exact: true });
      const tabelDokumen = page.getByRole("table");
      const totalKolom = tabelDokumen.getByRole("columnheader", { name: "Total", exact: true });
      await expect(totalKolom).toHaveCSS("text-align", "right");
      await expect(tabelDokumen.getByRole("cell", { name: "Rp61.000", exact: true }).first()).toHaveCSS("text-align", "right");
      const jumlahBaris = jenis === "PO" ? 6 : 4;
      await expect(tabelDokumen.getByRole("row")).toHaveCount(jumlahBaris);
      await cekJarakTabel(tabelDokumen);
      if (tema === "terang") await buktiJarakTabel(tabelDokumen, info, slug + "-daftar");
      await page.clock.setFixedTime(new Date("2026-11-26T18:00:00Z"));
      await tanggal.click();
      const kalender = page.getByRole("dialog", { name: "Pilih rentang tanggal" });
      await expect(kalender.getByText("Sen", { exact: true })).toHaveCount(viewport!.width === 360 ? 1 : 2);
      for (const nama of [
        "Hari Ini",
        "Kemarin",
        "7 Hari Terakhir",
        "Minggu Ini",
        "Minggu Lalu",
        "30 Hari Terakhir",
        "Bulan Ini",
        "Bulan Lalu",
      ]) {
        await expect(kalender.getByRole("button", { name: nama, exact: true })).toBeVisible();
      }
      await buktiPutaranB(page, info, slug + "-filter-" + tema);
      if (process.env.P4_SCREENSHOTS !== "tinjauan-b") await shot("filter-tanggal");
      await kalender.getByRole("button", { name: "Kemarin", exact: true }).click();
      await kalender.getByRole("button", { name: "Batal", exact: true }).click();
      await expect(tanggal).toBeVisible();
      await expect(tabelDokumen.getByRole("row")).toHaveCount(jumlahBaris);
      await tanggal.click();
      await kalender.getByRole("button", { name: "26 November 2026", exact: true }).click();
      await expect(kalender.getByRole("button", { name: "Terapkan" })).toBeDisabled();
      await kalender.getByRole("button", { name: "27 November 2026", exact: true }).click();
      await kalender.getByRole("button", { name: "Terapkan" }).click();
      await expect(tabelDokumen.getByRole("row")).toHaveCount(jumlahBaris - 1);
      const filterTanggal = page.getByRole("button", { name: /^Filter Tanggal/ });
      const reset = page.getByRole("button", { name: "Reset", exact: true });
      const cariDokumen = page.getByRole("textbox", { name: "Cari dokumen" });
      const kolom = page.getByRole("button", { name: "Kolom", exact: true });
      const [cariBox, kolomBox, tanggalBox, resetBox] = await Promise.all(
        [cariDokumen, kolom, filterTanggal, reset].map((kontrol) => kontrol.boundingBox()),
      );
      await expect(filterTanggal).toHaveCSS("white-space", "nowrap");
      if (viewport!.width === 360) {
        expect(cariBox!.y).toBeCloseTo(kolomBox!.y, 0);
        expect(tanggalBox!.y).toBeGreaterThan(cariBox!.y);
        expect(resetBox!.y).toBeCloseTo(tanggalBox!.y, 0);
        expect(resetBox!.height).toBeCloseTo(tanggalBox!.height, 0);
      }
      await buktiPutaranB(page, info, "revisi-" + slug + "-daftar-" + tema);
      await page
        .getByRole("button", { name: viewport!.width === 360 ? "Filter Tanggal · 26–27 Nov 2026" : "Filter Tanggal · 26 Nov 2026 – 27 Nov 2026", exact: true })
        .click();
      await kalender.getByRole("button", { name: "Hapus filter" }).click();
      await expect(tabelDokumen.getByRole("row")).toHaveCount(jumlahBaris);
      await page.clock.setFixedTime(new Date());
      if (jenis === "PO") {
        await page.getByRole("button", { name: "Aksi PO-20261127-003" }).click();
        await page.getByRole("menuitem", { name: "Buat Faktur Pembelian" }).click();
        await expect(page.getByRole("combobox", { name: "Purchase Order", exact: true })).toContainText(
          "PO-20261127-003",
        );
        const tabel = page.getByRole("table", { name: "Penerimaan Faktur" });
        const lengkap = tabel.getByRole("row").filter({ hasText: namaLama });
        await expect(lengkap.getByText("Lengkap", { exact: true })).toBeVisible();
        await expect(lengkap.getByLabel("Diterima", { exact: true })).toBeDisabled();
        await expect(tabel.getByRole("row").filter({ hasText: "Jahe" }).getByLabel("Diterima")).toBeEnabled();
        await expect(tabel.getByRole("button", { name: /^Hapus / })).toHaveCount(0);
        const produk = lengkap.getByRole("cell").first();
        const nama = produk.getByText(namaLama, { exact: true });
        const catatan = produk.getByText("Dipesan 1 · Sudah diterima 1", { exact: true });
        await expect(catatan).toHaveAttribute("title", "Dipesan 1 · Sudah diterima 1");
        await expect(catatan).toHaveCSS("font-size", "12px");
        expect((await catatan.boundingBox())!.y).toBeGreaterThan((await nama.boundingBox())!.y);
        await expect(tabel.getByText("P4-UI", { exact: true })).toHaveCount(0);
        const manual = await page.context().newPage();
        await manual.route("**/rest/v1/ck_*", (r) =>
          r.fulfill({ json: data[new URL(r.request().url()).pathname.split("/").pop()!] ?? [] }),
        );
        await manual.goto("/central-kitchen/faktur-pembelian/?id=FP0");
        const tanpaKeterangan = manual.getByTestId("baris-barang").first();
        await expect(tanpaKeterangan).toBeVisible();
        expect(Math.abs((await lengkap.boundingBox())!.height - (await tanpaKeterangan.boundingBox())!.height))
          .toBeLessThanOrEqual(1);
        await manual.close();
        await expect(produk).toHaveCSS("white-space", "nowrap");
        if (viewport!.width === 360)
          expect(
            (await produk.getByText(namaLama, { exact: true }).boundingBox())!.width,
          ).toBeLessThanOrEqual(160);
      }
      await page.goto("/central-kitchen/" + slug + "/?id=" + jenis + "0");
      await expect(page.getByRole("button", { name: "Ubah" })).toBeEnabled();
      await ref.goto("/gaya/b/faktur/", { waitUntil: "domcontentloaded" });
      await expect(ref.getByRole("button", { name: "Simpan final" })).toBeVisible();
      for (const layar of ["detail", "form"]) {
        if (layar === "form") await page.getByRole("button", { name: "Ubah" }).click();
        const tabelTransaksi = page.getByRole("table", { name: jenis === "PO" ? "Barang Dipesan" : "Penerimaan Faktur" });
        await expect(tabelTransaksi.getByText("P4-UI", { exact: true })).toHaveCount(0);
        const judulUang = tabelTransaksi.getByRole("columnheader", { name: /Harga|Subtotal|Total/ });
        for (const kolom of await judulUang.all()) await expect(kolom).toHaveCSS("text-align", "right");
        await expect(tabelTransaksi.locator('[id^="harga-"]').first().locator("..")).toHaveCSS("text-align", "right");
        if (jenis === "PO" && layar === "detail") {
          const sel = tabelTransaksi.getByTestId("baris-barang").first().getByRole("cell").first();
          const nama = sel.getByText(namaLama, { exact: true });
          const sisa = sel.getByText("Sisa 1 kg", { exact: true });
          await expect(sisa).toHaveAttribute("title", "Sisa 1 kg");
          expect((await sisa.boundingBox())!.y).toBeGreaterThan((await nama.boundingBox())!.y);
        }
        const nyata = page.locator("[data-slot=card]:visible"),
          contoh = ref.locator("[data-slot=card]:visible");
        const balik = page.getByRole("link", { name: /Kembali ke (Purchase Order|Faktur Pembelian)/ });
        expect((await balik.boundingBox())!.y).toBeLessThan(
          (await page.locator("h1:visible").boundingBox())!.y,
        );
        await expect(page.locator("#harga-0")).toHaveValue("Rp61.000");
        if (layar === "detail") {
          const ringkasan = page.getByRole("region", { name: "Ringkasan" });
          await expect(ringkasan.getByRole("button")).toHaveText(["Hapus", "Ubah", "Simpan Final"]);
          await expect(page.getByRole("button", { name: /Hapus baris|Atur Barang/ })).toHaveCount(0);
          for (const input of await page.locator("[data-slot=card]:visible input:visible").all()) {
            await expect(input).toBeDisabled();
          }
          await expect(page.getByLabel("Catatan")).toBeDisabled();
          if (jenis === "FP") {
            await expect(page.getByLabel("No. Faktur Supplier")).toHaveValue("REF-1");
            await expect(page.getByLabel("Supplier", { exact: true })).toHaveValue("Supplier Tepung");
            await expect(page.getByLabel("Detail supplier")).toContainText("Kota Contoh");
          }
        }
        await cocok("judul " + layar, page.locator("h1:visible"), ref.locator("h1"), judul);
        for (let i = 0; i < 2; i++) await cocok("kartu " + i, nyata.nth(i), contoh.nth(i), kartu);
        const posisi = (l: Locator) =>
          l.first().evaluate((el) => {
            const { x, y, width, height } = el.getBoundingClientRect();
            return { x, y, width, height };
          });
        expect((await posisi(nyata)).x).toEqual((await posisi(contoh)).x);
        expect((await posisi(nyata)).width).toEqual((await posisi(contoh)).width);
        const tanggalForm = page.getByLabel("Tanggal", { exact: true });
        await cocok("tanggal", tanggalForm, ref.locator("#date"), bentuk);
        if (layar === "detail") {
          await expect(tanggalForm).toBeDisabled();
          const latarNonaktif = await page.getByLabel("Nomor dokumen").evaluate((el) => getComputedStyle(el).backgroundColor);
          await expect(tanggalForm).toHaveCSS("background-color", latarNonaktif);
        }
        else {
          await tanggalForm.click();
          const kalenderForm = page.getByRole("dialog", { name: "Pilih tanggal", exact: true });
          await expect(kalenderForm.getByRole("button", { pressed: true })).toHaveCount(1);
          await buktiPutaranB(page, info, slug + "-form-" + tema);
          await page.keyboard.press("Escape");
        }
        await cocok(
          "supplier",
          page.locator("#supplier"),
          ref.locator(layar === "detail" ? "#invoice-number" : "#supplier"),
          bentuk,
        );
        await cocok("jumlah", page.locator('[id^="qty-"]'), ref.locator('[id^="qty-"]'), bentuk.filter((p) => p !== "height"));
        if (jenis === "PO") {
          const barang = page.getByRole("table", { name: "Barang Dipesan" });
          await expect(barang.getByRole("columnheader")).toHaveText([
            "Bahan", "Harga Satuan (Rp)", "Satuan", "Jumlah", "Subtotal (Rp)",
            ...(layar === "form" ? ["Aksi"] : []),
          ]);
          await expect(barang.getByText(/^= /)).toHaveCount(0);
          if (viewport!.width === 360) await cekBeku(barang, 0);
          if (layar === "form") {
            const hapus = barang.getByRole("button", { name: /^Hapus / }).first();
            const jumlah = barang.getByLabel("Jumlah", { exact: true });
            expect(Math.abs((await hapus.boundingBox())!.y - (await jumlah.boundingBox())!.y)).toBeLessThan(1);
            const satuan = barang.getByRole("combobox", { name: "Satuan", exact: true });
            await satuan.press("Enter");
            await page.getByRole("option", { name: "sak", exact: true }).click({ timeout: 5000 });
            await expect(barang.getByText("= 25 kg", { exact: true })).toBeVisible();
          }
        } else {
          const penerimaan = page.getByRole("table", { name: "Penerimaan Faktur" });
          await expect(penerimaan.getByRole("columnheader")).toHaveText([
            "Produk",
            "Harga Beli (Rp)",
            "Satuan",
            "Diterima",
            "Total (Rp)",
            ...(layar === "form" ? ["Aksi"] : []),
          ]);
          await expect(penerimaan.getByText(/^= /)).toHaveCount(0);
          const hargaY = (await penerimaan.getByLabel("Harga Beli", { exact: true }).boundingBox())!.y;
          const qtyY = (await penerimaan.getByLabel("Diterima", { exact: true }).boundingBox())!.y;
          expect(Math.abs(hargaY - qtyY)).toBeLessThan(1);
          if (viewport!.width === 360) await cekBeku(penerimaan, 0);
          else {
            const [produk, ...kolomLain] = await penerimaan
              .getByRole("columnheader")
              .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
            expect(produk).toBeGreaterThanOrEqual(288);
            expect(kolomLain[0]).toBeLessThanOrEqual(144);
            expect(produk).toBeLessThanOrEqual(360);
            const nama = penerimaan.getByText(namaLama, { exact: true });
            const ukuran = await nama.evaluate((el) => ({
              tinggi: el.getBoundingClientRect().height,
              satuBaris: parseFloat(getComputedStyle(el).lineHeight),
              tinggiIsi: el.scrollHeight,
            }));
            expect(ukuran.tinggi).toBeLessThanOrEqual(ukuran.satuBaris + 1);
            expect(ukuran.tinggiIsi).toBeLessThanOrEqual(ukuran.tinggi + 1);
          }
        }
        const tabelBarang = page.getByRole("table", { name: jenis === "PO" ? "Barang Dipesan" : "Penerimaan Faktur" });
        await cekJarakTabel(tabelBarang);
        if (tema === "terang") await buktiJarakTabel(tabelBarang, info, slug + "-" + layar);
        if (layar === "form") {
          const hapus = page.getByTestId("baris-barang").first().getByRole("button", { name: /^Hapus / });
          await expect(hapus.locator("svg")).toHaveClass(/text-destructive/);
          if (process.env.P3B_SCREENSHOTS === "revisi" && tema === "terang") {
            await hapus.scrollIntoViewIfNeeded();
            await buktiPutaranB(page, info, "revisi-" + slug + "-ikon-hapus-" + tema);
          }
        }
        await cocok(
          "ringkasan",
          page.getByRole("region", { name: "Ringkasan" }),
          ref.getByRole("region", { name: "Ringkasan" }),
          ["position", "bottom", "gap", "padding-left", "padding-bottom", "background-color"],
        );
        if (layar === "form") {
          const simpan = page.getByRole("button", { name: "Simpan Final", exact: true });
          await cocok(
            "simpan",
            simpan,
            ref.getByRole("button", { name: "Simpan final", exact: true }),
            viewport!.width === 360 ? bentuk.filter((p) => p !== "height") : bentuk,
          );
          if (viewport!.width === 360) expect((await simpan.boundingBox())!.height).toBeGreaterThanOrEqual(44);
          const catatan = page.getByLabel("Catatan");
          await expect(catatan).toHaveAttribute("rows", "4");
          await expect(catatan).toBeEnabled();
          const latar = await catatan.evaluate((el) => [
            getComputedStyle(el).backgroundColor,
            getComputedStyle(el.closest("[data-slot=card]")!).backgroundColor,
          ]);
          expect(latar[0]).not.toBe(latar[1]);
          if (jenis === "FP")
            await expect(page.locator("fieldset").first().getByRole("combobox").first()).toHaveAttribute(
              "id",
              "sumber",
            );
        }
        if (process.env.P4_SCREENSHOTS !== "tinjauan-u8") await shot(layar);
        if (layar === "form") {
          await page.getByRole("button", { name: "Atur Barang" }).click();
          const tabel = page.getByRole("table", { name: "Pilih barang" });
          await expect(tabel.getByRole("columnheader")).toHaveCount(5);
          const pilihSemua = tabel.getByRole("checkbox", { name: "Pilih semua hasil" });
          await expect(pilihSemua).toHaveJSProperty("indeterminate", true);
          await expect(tabel.getByRole("cell", { name: "sak, kg", exact: true })).toBeVisible();
          if (viewport!.width === 360) await cekBeku(tabel, 1);
          await expect(tabel.locator("tbody tr td:nth-child(2)")).toHaveText(["Jahe", namaLama]);
          await page.getByRole("button", { name: "Filter Kategori" }).click();
          await page.getByRole("option", { name: "Rempah", exact: true }).click();
          await page.keyboard.press("Escape");
          await expect(tabel.getByText(namaLama)).toHaveCount(0);
          await pilihSemua.check();
          await expect(page.getByText("2 dipilih")).toBeVisible();
          await pilihSemua.uncheck();
          await page.getByRole("button", { name: /^Kategori/ }).click();
          await page.getByText("Hapus filter", { exact: true }).click();
          await page.keyboard.press("Escape");
          await expect(tabel.getByText(namaLama)).toBeVisible();
          await page.getByLabel("Cari barang").fill("P4-UI");
          await expect(pilihSemua).toBeChecked();
          await page.getByLabel("Cari barang").fill("");
          await expect(page.getByText("1 dipilih")).toBeVisible();
          if (process.env.P4_SCREENSHOTS !== "tinjauan-b") await shot("atur-barang");
          await page.getByRole("button", { name: "Batal" }).click();
          const barisBarang = page.getByTestId("baris-barang");
          const jumlahBarang = await barisBarang.count();
          await barisBarang.first().getByRole("button", { name: /^Hapus / }).press("Enter");
          await expect(barisBarang).toHaveCount(jumlahBarang - 1);
        }
      }
    }
    await page.route("**/rest/v1/ck_faktur?*", (r) => r.fulfill({ json: docs("FP", ["Diterima", "Void"]) }));
    await page.goto("/central-kitchen/faktur-pembelian/");
    const ikon = page.getByRole("button", { name: "Lihat detail FP-20261127-001" });
    await expect(ikon).toBeVisible();
    await expect(page.getByRole("button", { name: "Void FP-20261127-001" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Void FP-20261127-002" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Aksi FP-/ })).toHaveCount(0);
    await ikon.focus();
    await expect(page.getByRole("tooltip")).toHaveText("Lihat detail");

    await page.route("**/rest/v1/ck_faktur_baris?*", (r) => r.fulfill({
      json: [{ ...baris, satuan: "Pack", konversi: 3, qty: 11, qty_diterima: 11 }],
    }));
    await page.route("**/rest/v1/ck_bahan_satuan?*", (r) => r.fulfill({
      json: [{ bahan_id: "b", satuan: "Pcs", urutan: 1, konversi_ke_dasar: 1, status: "aktif" }],
    }));
    await page.goto("/central-kitchen/faktur-pembelian/?id=FP0");
    const fakturPack = page.getByRole("table", { name: "Penerimaan Faktur" });
    const pack = fakturPack.getByText("Pack", { exact: true });
    await expect(pack).toBeVisible();
    expect(await pack.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(
      await pack.evaluate((el) => el.clientWidth),
    );
    await expect(fakturPack.getByText("= 33 Pcs", { exact: true })).toBeVisible();
    await cekJarakTabel(fakturPack);
    if (tema === "terang") {
      await buktiJarakTabel(fakturPack, info, "faktur-pack-detail", true);
      if (process.env.P3_U19_SCREENSHOTS && info.project.name === "chromium-360") {
        await pack.evaluate((el) => {
          const tabel = el.closest("table")!;
          const wadah = tabel.parentElement!;
          const beku = tabel.querySelector("th")!.getBoundingClientRect().right;
          wadah.scrollLeft += el.getBoundingClientRect().left - beku - 6;
        });
        await buktiJarakTabel(fakturPack, info, "faktur-pack-satuan");
      }
    }

    await page.route("**/rest/v1/ck_purchase_order?*", (r) => r.fulfill({ json: docs("PO", ["Draf"]) }));
    await page.goto("/central-kitchen/faktur-pembelian/?po=PO0");
    await expect(page.getByRole("alert").filter({ hasText: "PO ini tidak tersedia" })).toBeVisible();
    await expect(page.getByText("Belum ada PO final. Simpan final PO dulu.")).toBeVisible();
    await expect(page.getByTestId("baris-barang")).toHaveCount(0);
    await page.getByRole("button", { name: "Simpan Draf" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Pilih PO final terlebih dahulu" })).toBeVisible();
    await page.route("**/rpc/boleh_lihat_harga", (r) => r.fulfill({ json: false }));
    await page.goto("/central-kitchen/purchase-order/?id=PO0");
    const tanpaHarga = page.getByRole("table", { name: "Barang Dipesan" });
    await expect(tanpaHarga.getByRole("columnheader")).toHaveText(["Bahan", "Satuan", "Jumlah"]);
    await ref.close();
  });
