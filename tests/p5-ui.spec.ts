import { cekJarakTabel, buktiJarakTabel } from "./cek-jarak-tabel";
import { buktiPutaranB } from "./bukti-putaran-b";
import { mkdir, writeFile } from "node:fs/promises";
import { test, expect, type Page, type Locator } from "@playwright/test";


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
    ck_riwayat_status: [{ id: 1, status: "Tersimpan", waktu: "2026-11-27" }],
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
async function css(loc: Locator, props: string[]) {
  return loc
    .first()
    .evaluate(
      (el, keys) => keys.map((k) => getComputedStyle(el).getPropertyValue(k)),
      props,
    );
}
async function sama(a: Locator, b: Locator, keys: string[]) {
  expect(await css(b, keys)).toEqual(await css(a, keys));
}
async function banding(ref: Page, ck: Page, nama: string) {
  if (!process.env.P5_SCREENSHOTS) return;
  if (
    process.env.P5_SCREENSHOTS === "stok" &&
    !/-(daftar|detail)-stok$/.test(nama)
  )
    return;
  if (
    process.env.P5_SCREENSHOTS === "dialog" &&
    !nama.includes("-atur-barang-")
  )
    return;
  if (
    process.env.P5_SCREENSHOTS === "tinjauan-b" &&
    nama.endsWith("-detail-stok")
  )
    return;
  if (
    process.env.P5_SCREENSHOTS === "tinjauan-c" &&
    /-(detail-stok|atur-barang-.*)$/.test(nama)
  )
    return;
  if (
    process.env.P5_SCREENSHOTS === "langkah-15" &&
    !/-(?:terang|gelap)-(daftar-stok|detail-stok|(?:form|detail)-stok-(?:opname|terbuang))$/.test(nama)
  )
    return;
  const [a, b] = await Promise.all([ref.screenshot(), ck.screenshot()]);
  const img = await ck.evaluate(
    async ([a, b]) => {
      const load = async (src: string) => {
        const i = new Image();
        i.src = "data:image/png;base64," + src;
        await i.decode();
        return i;
      };
      const [left, right] = await Promise.all([load(a), load(b)]),
        c = document.createElement("canvas");
      c.width = left.width + right.width;
      c.height = Math.max(left.height, right.height);
      const ctx = c.getContext("2d")!;
      ctx.drawImage(left, 0, 0);
      ctx.drawImage(right, left.width, 0);
      return c.toDataURL().split(",")[1];
    },
    [a.toString("base64"), b.toString("base64")],
  );
  const dir = "docs/modul/produksi-ck/qa-screenshot/p5";
  await mkdir(dir, { recursive: true });
  await writeFile(
    dir + "/banding-" + nama + ".png",
    Buffer.from(img, "base64"),
  );
}
for (const tema of ["terang", "gelap"])
  test(
    "P5 · kesamaan komponen " + tema,
    async ({ page, context, browser, baseURL, viewport }, info) => {
      await contoh(page);
      await page.clock.setFixedTime(new Date("2026-11-27T05:00:00Z"));
      await context.addInitScript(
        (t) => localStorage.setItem("ssn-theme", t),
        tema === "gelap" ? "dark" : "light",
      );
      const ref = await browser.newPage({
          baseURL,
          viewport,
          isMobile: viewport?.width === 360,
          hasTouch: viewport?.width === 360,
          storageState: await context.storageState(),
          reducedMotion: "reduce",
        }),
        dir = "/central-kitchen/";
      await ref.addInitScript(
        (t) => localStorage.setItem("ssn-theme", t),
        tema === "gelap" ? "dark" : "light",
      );
      await ref.goto("/gaya/b/stok/");
      await page.goto(dir + "daftar-stok/");
      const gambar = (n: string) =>
        banding(ref, page, info.project.name + "-" + tema + "-" + n);
      const bentuk = [
        "height",
        "border-top-left-radius",
        "font-size",
        "padding-left",
        "border-top-width",
      ];
      const warna = ["color", "background-color"],
        font = ["font-size", "font-weight", "letter-spacing", "line-height"];
      const judul = () => sama(ref.locator("h1"), page.locator("h1"), font);
      async function cekPager() {
        if (viewport?.width !== 360) return;
        const pemilih = page.getByLabel("Baris per halaman");
        for (const select of await pemilih.all()) {
          const pager = select.locator("../..");
          const kontrol = [
            select,
            pager.getByText(/^[0-9]+ dari [0-9]+$/),
            pager.getByRole("button", { name: "Halaman sebelumnya" }),
            pager.getByRole("button", { name: "Halaman berikutnya" }),
          ];
          const tengah = await Promise.all(
            kontrol.map((el) =>
              el.evaluate((n) => {
                const r = n.getBoundingClientRect();
                return r.top + r.height / 2;
              }),
            ),
          );
          expect(Math.max(...tengah) - Math.min(...tengah)).toBeLessThanOrEqual(
            1,
          );
        }
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBe(360);
      }
      const tabel = async (stok = false) => {
        await cekPager();
        await cekJarakTabel(page.getByRole("table"));
        await judul();
        await sama(ref.getByRole("toolbar"), page.getByRole("toolbar"), [
          ...(viewport?.width === 360 ? [] : ["display"]),
          "gap",
          "align-items",
        ]);
        await sama(
          ref.getByRole("toolbar").locator("input"),
          page.getByRole("toolbar").locator("input"),
          bentuk,
        );
        await sama(
          ref.getByRole("columnheader"),
          page.getByRole("columnheader"),
          stok ? ["font-weight"] : ["height", "font-weight"],
        );
        await sama(ref.locator("tbody tr"), page.locator("tbody tr"), [
          "border-bottom-width",
        ]);
        if (viewport?.width === 1280) {
          const tinggi = (await page.locator("tbody tr").first().boundingBox())!.height;
          expect(tinggi).toBeGreaterThanOrEqual(38);
          expect(tinggi).toBeLessThanOrEqual(43);
        }
        await sama(
          ref.getByRole("button", { name: "Halaman berikutnya" }),
          page.getByRole("button", { name: "Halaman berikutnya" }),
          bentuk,
        );
      };
      await expect(
        page.getByText("Ayam Fillet", { exact: true }),
      ).toBeVisible();
      await page.getByRole("button", { name: /Filter Tanggal/ }).click();
      const kalender = page.getByRole("dialog", {
        name: "Pilih rentang tanggal",
      });
      await expect(kalender.getByText("Sen", { exact: true })).toHaveCount(
        viewport?.width === 360 ? 1 : 2,
      );
      await kalender
        .getByRole("button", { name: "5 November 2026", exact: true })
        .click();
      await kalender
        .getByRole("button", { name: "17 November 2026", exact: true })
        .click();
      await expect(
        kalender.getByText("05 November 2026 - 17 November 2026", { exact: true }),
      ).toBeVisible();
      await expect(kalender.getByRole("button", { name: "Hapus filter" })).toHaveCount(0);
      await buktiPutaranB(page, info, "daftar-stok-filter-" + tema);
      await kalender.getByRole("button", { name: "Batal" }).click();
      await expect(
        page.getByRole("button", { name: /Filter Tanggal/ }),
      ).toHaveText(viewport?.width === 360 ? "1–30 Nov 2026" : "1 Nov 2026 – 30 Nov 2026");
      const header = (name: string) => page.getByRole("columnheader", { name, exact: true });
      const [namaKolom, satuanKolom, minKolom] = await Promise.all(
        [header("Nama Barang"), header("Satuan"), header("Min")].map((el) => el.boundingBox()),
      );
      expect(namaKolom!.width).toBeGreaterThan(satuanKolom!.width);
      expect(satuanKolom!.width).toBeLessThan(minKolom!.width);
      expect(minKolom!.width).toBeCloseTo(96, 0);
      if (tema === "terang") await buktiJarakTabel(page.getByRole("table"), info, "daftar-stok");
      await buktiPutaranB(page, info, "revisi-daftar-stok-" + tema);
      if (viewport?.width === 360) {
        const cell = page.locator("tbody td").first(),
          wrap = page.locator('[data-slot="table-container"]').first();
        const x = (await cell.boundingBox())!.x;
        await wrap.evaluate((el) => {
          el.scrollLeft = 120;
        });
        await expect
          .poll(() =>
            cell.evaluate((el) => getComputedStyle(el, "::after").width),
          )
          .toBe("5px");
        expect(Math.abs((await cell.boundingBox())!.x - x)).toBeLessThanOrEqual(
          1,
        );
        await wrap.evaluate((el) => {
          el.scrollLeft = 0;
        });
      }
      await tabel(true);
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
      if (process.env.P3CI_SCREENSHOTS && tema === "terang" && info.project.name.startsWith("chromium")) {
        const tabelStok = page.getByRole("table", { name: "Daftar Stok" });
        await tabelStok.locator("..").screenshot({
          path: "docs/modul/produksi-ck/qa-screenshot/p3/" + info.project.name + "-integrasi-c-stok.png",
        });
      }
      await sama(
        ref.getByRole("button", { name: "Kolom" }),
        page.getByRole("button", { name: "Kolom" }),
        bentuk,
      );
      for (const [s, t] of [
        ["Normal", "Normal"],
        ["Di bawah minimum", "Menipis"],
      ])
        await sama(
          ref.getByText(s, { exact: true }),
          page.getByText(t, { exact: true }),
          warna,
        );
      const stok = page.getByRole("table", { name: "Daftar Stok" });
      const minus = stok.getByText("Minus", { exact: true });
      await expect(minus.first()).toHaveClass(/bg-destructive/);
      await expect(minus.first().locator("svg")).toHaveCount(1);
      const merah = await css(minus, warna);
      await page.getByRole("button", { name: "Filter Status" }).click();
      const opsi = page.getByRole("option", { name: "Minus", exact: true });
      expect(await css(opsi.getByText("Minus", { exact: true }), warna)).toEqual(merah);
      await opsi.click();
      await page.keyboard.press("Escape");
      expect(await css(page.getByRole("toolbar").getByText("Minus", { exact: true }), warna)).toEqual(merah);
      await page.getByRole("button", { name: "Lihat stok Kol Putih" }).click();
      await expect(page.getByRole("heading", { name: "Informasi stok" })).toBeVisible();
      expect(await css(page.getByText("Minus", { exact: true }), warna)).toEqual(merah);
      await page
        .getByRole("link", { name: "Kembali ke Daftar Stok", exact: true })
        .click();
      await page.getByRole("button", { name: "Reset", exact: true }).click();
      await expect(
        page
          .getByRole("row")
          .filter({ hasText: "Ayam Fillet" })
          .getByRole("cell")
          .nth(1),
      ).toHaveText("Bahan");
      await expect(
        page
          .getByRole("row")
          .filter({ hasText: "Produk Contoh" })
          .getByRole("cell")
          .nth(1),
      ).toHaveText("Produk");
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
      await gambar("menu-kolom-daftar-stok");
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
      await page.getByRole("button", { name: "Tampilkan semua", exact: true }).click();
      await expect(page.getByRole("button", { name: "Sembunyikan semua", exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Sembunyikan semua", exact: true }).click();
      await expect(kepala.nth(1).locator("th")).toHaveText(["Total", "Total", "Total"]);
      await page.getByRole("button", { name: "Tampilkan semua", exact: true }).click();
      await page.keyboard.press("Escape");
      await expect(kepala.first().locator('th[scope="colgroup"]')).toHaveText([
        "MASUK▾", "KELUAR▾", "SELISIH OPNAME▾",
      ]);
      const subkolom = kepala.nth(1).locator("th");
      await expect(subkolom).toHaveText([
        "Total", "Faktur", "Hasil Produksi",
        "Total", "Terjual", "Terbuang", "Pakai Produksi",
        "Total", "Selisih Hitung", "Telat Input",
      ]);
      const lebar = await subkolom.evaluateAll((sel) =>
        sel.map((th) => th.getBoundingClientRect().width),
      );
      expect(Math.max(...lebar) - Math.min(...lebar)).toBeLessThanOrEqual(1);
      for (const i of [8, 10, 12])
        await expect(
          stok.getByRole("row").filter({ hasText: "Ayam Fillet" }).getByRole("cell").nth(i),
        ).toHaveText("0");
      if (viewport?.width === 1280) {
        await stok.locator("tbody td").first().hover();
        expect(await css(stok.locator("tbody td"), ["background-color"])).toEqual(
          await css(stok.locator("tbody td").nth(1), ["background-color"]),
        );
      }
      if (process.env.P5_SCREENSHOTS && viewport?.width === 360) {
        for (const layar of [ref, page])
          await layar
            .locator('[data-slot="table-container"]')
            .first()
            .evaluate((el) => {
              el.scrollLeft = el.scrollWidth;
            });
      }
      await gambar("daftar-stok");
      await page
        .getByRole("button", { name: "Lihat stok Ayam Fillet" })
        .click();
      await ref.goto("/gaya/b/faktur/");
      const kartu = () =>
        sama(
          ref.locator('[data-slot="card"]'),
          page.locator('[data-slot="card"]'),
          ["border-radius", "padding", "gap", "background-color", "box-shadow"],
        );
      await expect(
        page.getByRole("heading", { name: "Pergerakan Stok" }),
      ).toBeVisible();
      await judul();
      await kartu();
      const cekKembali = async () => {
        const link = page.getByRole("link", { name: /Kembali ke / });
        await expect(link).toBeVisible();
        expect((await link.boundingBox())!.y).toBeLessThan(
          (await page.locator("h1").boundingBox())!.y,
        );
      };
      await cekKembali();
      await expect(page.getByText(/BHN-000 · Bahan/)).toBeVisible();
      const riwayatHarga = page.getByRole("table", { name: /Harga faktur/ });
      for (const nama of ["Harga faktur", "Modal sesudah"]) {
        const kepalaHarga = riwayatHarga.getByRole("columnheader", { name: nama, exact: true });
        await expect(kepalaHarga).toHaveCSS("text-align", "right");
        const indeks = await kepalaHarga.evaluate((el: HTMLTableCellElement) => el.cellIndex);
        await expect(riwayatHarga.locator("tbody td").nth(indeks)).toHaveCSS("text-align", "right");
      }
      await expect(
        page.getByRole("cell", { name: "27/11/2026" }).first(),
      ).toBeVisible();
      await expect(
        page.getByRole("cell", { name: "26/11/2026", exact: true }),
      ).toBeVisible();
      await cekPager();
      await gambar("detail-stok");
      for (const [slug, nomor] of [
        ["stok-opname", "SO-20261127-001"],
        ["stok-terbuang", "ST-20261127-001"],
      ]) {
        await ref.goto("/gaya/b/stok/");
        await page.goto(dir + slug + "/");
        await expect(page.getByText(nomor, { exact: true })).toBeVisible();
        await tabel();
        const buatDokumen = page.getByRole("button", { name: "Buat dokumen" });
        await sama(
          ref.getByRole("link", { name: "Buat faktur", exact: true }).last(),
          buatDokumen,
          viewport?.width === 360 ? bentuk.filter((p) => p !== "height") : bentuk,
        );
        if (viewport?.width === 360) expect((await buatDokumen.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        await expect(
          page.getByRole("cell", { name: "27/11/2026" }).first(),
        ).toBeVisible();
        if (tema === "terang") await buktiJarakTabel(page.getByRole("table"), info, slug + "-daftar");
        await gambar("daftar-" + slug);
        await buktiPutaranB(page, info, "revisi-" + slug + "-daftar-" + tema);
        await page.getByRole("button", { name: "Filter Tanggal", exact: true }).click();
        const kalenderDaftar = page.getByRole("dialog", { name: "Pilih rentang tanggal" });
        await expect(kalenderDaftar.getByRole("status")).toHaveText("Semua tanggal");
        await buktiPutaranB(page, info, slug + "-filter-" + tema);
        await kalenderDaftar.getByRole("button", { name: "Batal", exact: true }).click();
        await ref.goto("/gaya/b/faktur/");
        await page.getByRole("button", { name: "Buat dokumen" }).click();
        await page.getByLabel("Tanggal", { exact: true }).click();
        const kalenderForm = page.getByRole("dialog", { name: "Pilih tanggal", exact: true });
        await expect(kalenderForm.getByRole("button", { pressed: true })).toHaveCount(1);
        await buktiPutaranB(page, info, slug + "-form-" + tema);
        await page.keyboard.press("Escape");
        await page.getByRole("button", { name: "Atur Barang" }).click();
        const pemilih = page.getByRole("dialog", { name: "Atur Barang" });
        await expect(pemilih.getByRole("cell", { name: "BHN-000", exact: true })).toBeVisible();
        const kategori = pemilih.getByRole("button", {
          name: "Filter Kategori",
        });
        const daftar = pemilih.locator('[data-slot="table-container"]');
        const terapkan = pemilih.getByRole("button", { name: "Terapkan" });
        const batal = pemilih.getByRole("button", {
          name: "Batal",
          exact: true,
        });
        expect((await kategori.boundingBox())!.width).toBeLessThan(160);
        await expect(terapkan).toBeInViewport({ ratio: 1 });
        await expect(batal).toBeInViewport({ ratio: 1 });
        if (viewport?.width === 1280) {
          await expect
            .poll(() =>
              daftar.evaluate((el) => el.scrollWidth - el.clientWidth),
            )
            .toBe(0);
          const tinggiAwal = viewport.height;
          await page.setViewportSize({ width: 1280, height: 340 });
          await expect
            .poll(() =>
              daftar.evaluate((el) => el.scrollHeight - el.clientHeight),
            )
            .toBeGreaterThan(0);
          await daftar.evaluate((el) => {
            el.scrollTop = el.scrollHeight;
          });
          await expect
            .poll(() => daftar.evaluate((el) => el.scrollTop))
            .toBeGreaterThan(0);
          expect(await pemilih.evaluate((el) => el.scrollTop)).toBe(0);
          await expect
            .poll(() =>
              terapkan.evaluate(
                (el) =>
                  el.closest('[role="dialog"]')!.getBoundingClientRect()
                    .bottom - el.getBoundingClientRect().bottom,
              ),
            )
            .toBeGreaterThanOrEqual(15);
          await expect(terapkan).toBeInViewport({ ratio: 1 });
          await expect(batal).toBeInViewport({ ratio: 1 });
          await page.setViewportSize({ width: 1280, height: tinggiAwal });
        } else {
          const sel = daftar
            .locator("tbody tr")
            .first()
            .getByRole("cell")
            .nth(1);
          const posisi = await sel.evaluate(
            (el) =>
              el.getBoundingClientRect().left -
              el
                .closest('[data-slot="table-container"]')!
                .getBoundingClientRect().left,
          );
          await daftar.evaluate((el) => {
            el.scrollLeft = el.scrollWidth;
          });
          await expect
            .poll(() => daftar.evaluate((el) => el.scrollLeft))
            .toBeGreaterThan(0);
          expect(
            await sel.evaluate(
              (el) =>
                el.getBoundingClientRect().left -
                el
                  .closest('[data-slot="table-container"]')!
                  .getBoundingClientRect().left,
            ),
          ).toBeCloseTo(posisi, 0);
          await daftar.evaluate((el) => {
            el.scrollLeft = 0;
          });
        }
        await gambar("atur-barang-" + slug);
        await page.getByRole("checkbox", { name: /Ayam Fillet/ }).check();
        await batal.click();
        await page.getByRole("button", { name: "Atur Barang" }).click();
        await expect(
          page.getByRole("checkbox", { name: /Ayam Fillet/ }),
        ).not.toBeChecked();
        await page.getByRole("checkbox", { name: /Ayam Fillet/ }).check();
        await page.getByRole("button", { name: "Terapkan" }).click();
        const tabelIsian = page.getByRole("table", { name: "Rincian Barang" });
        await expect(tabelIsian.getByText("Ayam Fillet", { exact: true })).toBeVisible();
        await expect(tabelIsian.getByText("BHN-000", { exact: true })).toHaveCount(0);
        await expect(tabelIsian.getByText("Belum dihitung", { exact: true })).toHaveCount(0);
        await judul();
        await kartu();
        await sama(ref.locator("#date"), page.locator("#tanggal"), bentuk);
        const catatan = page.getByLabel("Catatan", { exact: true });
        expect(
          await css(catatan, ["background-color"]),
        ).toEqual(await css(page.locator("body"), ["background-color"]));
        expect(await css(catatan, ["background-color"])).not.toEqual(
          await css(catatan.locator('xpath=ancestor::*[@data-slot="card"]'), ["background-color"]),
        );
        await sama(
          ref.getByRole("region", { name: "Ringkasan" }),
          page.getByRole("region", { name: "Ringkasan" }),
          ["position", "padding", "background-color", "display", "gap"],
        );
        await cekKembali();
        if (slug === "stok-terbuang" && viewport?.width === 1280) {
          const sel = page.getByRole("table", { name: "Rincian Barang" });
          for (const label of ["Satuan", "Alasan"]) {
            await expect(sel.getByRole("columnheader", { name: label, exact: true })).toBeVisible();
            await expect(sel.getByRole("combobox", { name: label, exact: true })).toBeVisible();
            await expect(sel.locator("tbody").getByText(label, { exact: true })).toHaveCount(0);
          }
        }
        const rincianBarang = page.getByRole("table", { name: "Rincian Barang" });
        await cekJarakTabel(rincianBarang);
        if (tema === "terang") await buktiJarakTabel(rincianBarang, info, slug + "-form");
        await gambar("form-" + slug);
        const hapusBarang = page.getByRole("button", { name: "Hapus Ayam Fillet" });
        await expect(hapusBarang.locator("svg")).toHaveClass(/text-destructive/);
        await hapusBarang.scrollIntoViewIfNeeded();
        await buktiPutaranB(page, info, "revisi-" + slug + "-barang-" + tema);
        await hapusBarang.click();
        await expect(
          page.getByRole("table", { name: "Rincian Barang" }),
        ).toContainText("Data kosong.");

        const nomorDraf = nomor.replace(/001$/, "002");
        await page.goto(dir + slug + "/?id=" + nomorDraf + "&stok=barang-uji");
        await expect(
          page.getByRole("heading", { name: "Detail barang" }),
        ).toBeVisible();
        await expect(catatan).toBeDisabled();
        await expect(
          page.getByRole("region", { name: "Ringkasan" }).getByRole("button"),
        ).toHaveText(["Hapus", "Ubah", "Simpan Final"]);
        await expect(page.getByRole("button", { name: "Tutup", exact: true })).toHaveCount(0);
        await judul();
        await kartu();
        await cekPager();
        await cekKembali();
        await expect(
          page.getByRole("link", { name: "Kembali ke Detail Stok" }),
        ).toHaveAttribute(
          "href",
          "/central-kitchen/daftar-stok/?stok=barang-uji",
        );
        const tabelDetail = page.getByRole("table");
        await cekJarakTabel(tabelDetail);
        if (tema === "terang") await buktiJarakTabel(tabelDetail, info, slug + "-detail");
        await gambar("detail-" + slug);
      }
      await ref.close();
    },
  );

for (const tema of ["terang", "gelap"])
  test("P5 · label aksi daftar " + tema, async ({ page, context }, info) => {
    await contoh(page);
    await context.addInitScript(
      (t) => localStorage.setItem("ssn-theme", t),
      tema === "gelap" ? "dark" : "light",
    );
    for (const [slug, nomor] of [
      ["stok-opname", "SO-20261127-001"],
      ["stok-terbuang", "ST-20261127-001"],
    ]) {
      await page.goto("/central-kitchen/" + slug + "/");
      await page.getByRole("button", { name: "Aksi " + nomor }).click();
      const aksi = page.getByRole("menuitem", { name: "Lihat detail", exact: true });
      await expect(aksi).toHaveText("Lihat detail");
      await expect(aksi).toHaveAttribute("aria-label", "Lihat detail");
      if (process.env.P5_SCREENSHOTS) {
        const dir = "docs/modul/produksi-ck/qa-screenshot/p5";
        await mkdir(dir, { recursive: true });
        await page.screenshot({
          path: dir + "/" + info.project.name + "-" + tema + "-aksi-" + slug + ".png",
        });
      }
      await aksi.click();
      await expect(page).toHaveURL(new RegExp("\\?id=" + nomor + "$"));
      await expect(page.getByRole("heading", { name: slug === "stok-opname" ? "Stok Opname" : "Stok Terbuang", exact: true })).toBeVisible();
    }
  });
