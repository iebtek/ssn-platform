import { expect, test, type Locator, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, lanjut) => lanjut(await storagePeran("owner")) });
async function sama(acuan: Locator, nyata: Locator, properti: string[]) {
  const css = (node: Locator) =>
    node
      .first()
      .evaluate((el, props) => props.map((p) => getComputedStyle(el).getPropertyValue(p)), properti);
  await expect(nyata.first()).toBeVisible();
  expect(await css(nyata), properti.join(", ")).toEqual(await css(acuan));
}
async function banding(kiri: Page, kanan: Page, nama: string) {
  if (!process.env.P3_SCREENSHOTS || !test.info().project.name.startsWith("chromium")) return;
  const gambar = await Promise.all([kiri, kanan].map((p) => p.screenshot({ animations: "disabled" })));
  const lebar = kiri.viewportSize()!.width,
    tinggi = kiri.viewportSize()!.height;
  const gabung = await kiri.context().newPage();
  try {
    await gabung.setViewportSize({ width: lebar * 2, height: tinggi });
    await gabung.setContent(
      '<meta name="viewport" content="width=device-width, initial-scale=1"><style>*{margin:0}body{display:flex}img{display:block}</style>' +
        gambar
          .map(
            (b) =>
              '<img width="' +
              lebar +
              '" height="' +
              tinggi +
              '" src="data:image/png;base64,' +
              b.toString("base64") +
              '">',
          )
          .join(""),
    );
    await gabung
      .locator("img")
      .evaluateAll(async (imgs) => Promise.all(imgs.map((i) => (i as HTMLImageElement).decode())));
    const dir = "docs/modul/produksi-ck/qa-screenshot/p3";
    await mkdir(dir, { recursive: true });
    await gabung.screenshot({ path: dir + "/banding-" + lebar + "-" + nama + ".png" });
  } finally {
    await gabung.close();
  }
}
const ukuran = ["height", "border-radius", "font-size", "padding-left", "padding-right"];
const warna = ["color", "background-color", "border-radius", "font-weight"];
const judul = ["font-size", "font-weight", "letter-spacing", "line-height"];
for (const mode of ["terang", "gelap"])
  test("P3 · CSS prototipe dan layar CK · " + mode, async ({ context }) => {
    const ref = await context.newPage();
    const data = ["aktif", "nonaktif"].map((status, i) => ({
      id: String(i + 1),
      nama: i ? "Bahan cadangan" : "Bahan contoh",
      sku: "CK-" + i,
      status,
      monitor: false,
      min_stok: 0,
    }));
    await context.route("**/rest/v1/ck_*", (route) => {
      const view = new URL(route.request().url()).pathname.split("/").pop();
      const rows =
        view === "ck_bahan"
          ? data
          : view === "ck_supplier"
            ? data.map((d, i) => ({
                ...d,
                nama: i ? "Supplier cadangan" : "Supplier contoh",
                telepon: "Uji",
              }))
            : view === "ck_bahan_satuan"
              ? data.map((d) => ({
                  bahan_id: d.id,
                  satuan: "gram",
                  sku: d.sku + "-G",
                  konversi_ke_dasar: 1,
                  status: "aktif",
                  urutan: 1,
                }))
              : [];
      return route.fulfill({ json: rows });
    });
    await ref.goto("/gaya/b/stok/");
    if (mode === "gelap") await ref.getByRole("button", { name: /Ganti tema/ }).click();
    const hanyaDaftar = process.env.P3_SCREENSHOTS === "daftar";
    const faktur = hanyaDaftar ? ref : await context.newPage();
    if (!hanyaDaftar) await faktur.goto("/gaya/b/faktur/");
    for (const layar of ["supplier", "bahan-baku"]) {
      const page = await context.newPage();
      await page.goto("/central-kitchen/" + layar + "/");
      for (const p of [ref, page])
        await expect(p.locator("html")).toHaveClass(mode === "gelap" ? /dark/ : /^(?!.*dark)/);
      await expect(page.getByRole("cell", {
        name: layar === "supplier" ? "Supplier contoh" : "Bahan contoh", exact: true,
      })).toBeVisible();
      const tombol = page.getByRole("button", { name: /^Buat / });
      await sama(ref.locator("h1"), page.locator("h1"), judul);
      await sama(ref.getByRole("toolbar"), page.getByRole("toolbar"), [
        "gap",
        "align-items",
        "justify-content",
      ]);
      await sama(ref.getByRole("textbox", { name: "Cari barang" }), page.getByRole("searchbox"), ukuran);
      const ukuranTombol = page.viewportSize()!.width === 360 ? ukuran.filter((p) => p !== "height") : ukuran;
      await sama(ref.getByRole("link", { name: "Buat faktur" }), tombol, ukuranTombol);
      await sama(
        ref.getByRole("button", { name: "Filter Status" }),
        page.getByRole("button", { name: "Filter Status" }),
        ukuran,
      );
      await sama(ref.locator("thead"), page.locator("thead"), ["background-color", "position"]);
      await sama(ref.locator("th"), page.locator("th"), ukuran.filter((p) => !p.startsWith("padding-")));
      await sama(ref.locator("tbody tr"), page.locator("tbody tr"), ["height", "border-bottom-width"]);
      await sama(ref.getByText("Normal", { exact: true }), page.getByText("Aktif", { exact: true }), warna);
      const nonaktif = page.getByText("Nonaktif", { exact: true }).first();
      await expect(nonaktif).toHaveClass(/bg-muted/);
      await expect(nonaktif.locator("svg")).toHaveCount(1);
      await expect(page.locator("select")).toHaveCount(0);
      const pager = page.getByRole("combobox", { name: "Baris per halaman" });
      const nilaiPager = pager.locator("[data-slot=select-value]");
      await expect(nilaiPager).toHaveText("25");
      await expect(page.getByText("Baris per halaman", { exact: true })).toHaveCSS("white-space", "nowrap");
      await pager.press("Enter");
      await expect(page.getByRole("option")).toHaveText(["25", "50", "75", "100"]);
      await page.keyboard.press("5");
      const opsi50 = page.getByRole("option", { name: "50", exact: true });
      await expect(opsi50).toHaveAttribute("data-highlighted", "");
      await expect(opsi50).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(nilaiPager).toHaveText("50");
      await pager.press("Enter");
      await page.getByRole("option", { name: "25", exact: true }).click();
      await expect(nilaiPager).toHaveText("25");
      const ubah = page.getByRole("button", { name: /^Ubah / }).first();
      await ubah.focus();
      await expect(page.getByRole("tooltip")).toHaveText("Ubah");
      await page.keyboard.press("Escape");
      const pertama = page.locator("tbody tr").first().locator("td").first();
      await expect(pertama).toHaveCSS("position", "sticky");
      const wadah = page.locator('[data-slot="table-container"]');
      if (await wadah.evaluate((el) => el.scrollWidth > el.clientWidth)) {
        const posisi = await pertama.boundingBox();
        const bayangan = () => pertama.evaluate((el) => getComputedStyle(el, "::after").backgroundImage);
        expect(await bayangan()).toBe("none");
        await wadah.evaluate((el) => {
          el.scrollLeft = el.scrollWidth;
        });
        await expect.poll(bayangan).not.toBe("none");
        expect((await pertama.boundingBox())!.x).toBeCloseTo(posisi!.x, 0);
        await wadah.evaluate((el) => {
          el.scrollLeft = 0;
        });
        await expect.poll(bayangan).toBe("none");
      }
      await banding(ref, page, mode + "-" + layar + "-daftar");
      if (hanyaDaftar) {
        await page.close();
        continue;
      }
      if (layar === "bahan-baku") {
        await page.getByRole("button", { name: "Impor data awal" }).click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await ref
          .getByRole("button", { name: /^Aksi / })
          .first()
          .click();
        await ref.getByRole("menuitem", { name: "Lihat stok" }).click();
        await page.keyboard.press("Escape");
      }
      await tombol.click();
      await sama(faktur.locator("h1"), page.locator("h1"), judul);
      await sama(faktur.locator("#invoice-number"), page.locator("input[name=nama]"), ukuran);
      const toggle = page.getByRole("switch", { name: "Status", exact: true });
      await expect(toggle).toBeChecked();
      const labelAktif = toggle.locator("..").getByText("Aktif", { exact: true });
      const [posisiToggle, posisiLabel] = await Promise.all([toggle.boundingBox(), labelAktif.boundingBox()]);
      expect(posisiLabel!.x).toBeGreaterThan(posisiToggle!.x + posisiToggle!.width - 1);
      expect(Math.abs(posisiLabel!.y + posisiLabel!.height / 2 - posisiToggle!.y - posisiToggle!.height / 2)).toBeLessThan(1);
      await expect(page.getByRole("link", { name: /^Kembali ke / })).toBeVisible();
      await sama(faktur.locator("[data-slot=card]"), page.locator("[data-slot=card]"), [
        "gap",
        "padding",
        "border-radius",
        "background-color",
        "box-shadow",
      ]);
      await sama(
        faktur.getByRole("region", { name: "Ringkasan" }),
        page.getByRole("region", { name: "Ringkasan" }),
        ["position", "bottom", "background-color", "padding", "border-top-width"],
      );
      const isianNama = page.locator("input[name=nama]");
      const latar = await isianNama.evaluate((el) => ({
        isian: getComputedStyle(el).backgroundColor,
        kartu: getComputedStyle(el.closest("[data-slot=card]")!).backgroundColor,
      }));
      expect(latar.isian).not.toBe(latar.kartu);
      if (layar === "supplier") {
        const keterangan = page.getByLabel("Keterangan *");
        await expect(keterangan).toHaveAttribute("rows", "4");
        const kartu = keterangan.locator("xpath=ancestor::*[@data-slot='card']");
        await expect(kartu.locator("input,textarea")).toHaveCount(1);
        await expect(keterangan).toHaveCSS("background-color", latar.isian);
        if (process.env.P3_SCREENSHOTS && test.info().project.name.startsWith("chromium")) {
          await kartu.screenshot({
            path: "docs/modul/produksi-ck/qa-screenshot/p3/" + test.info().project.name +
              "-" + mode + "-supplier-keterangan.png",
          });
          await page.locator("h1").scrollIntoViewIfNeeded();
        }
      }
      if (layar === "bahan-baku") {
        const satuan = page.getByRole("table", { name: "Satuan bahan" });
        const dasar = satuan.getByRole("row", { name: "Satuan dasar", exact: true });
        await expect(dasar.getByText("· satuan dasar")).toBeVisible();
        await expect(dasar.getByRole("img", { name: "Satuan dasar tidak bisa dihapus" })).toBeVisible();
        await expect(dasar.getByLabel("Nama satuan")).toHaveCSS("height", "36px");
        await page.getByRole("button", { name: "Tambah satuan" }).click();
        const kedua = satuan.getByRole("row", { name: "Satuan 2" });
        const harga = dasar.getByLabel("Harga beli");
        const konversi = kedua.getByLabel(/^Konversi ke/);
        await harga.fill("111213");
        await konversi.fill("10000");
        await expect(harga).toHaveValue("Rp111.213");
        await expect(konversi).toHaveValue("10.000");
        await kedua.getByRole("button", { name: "Hapus satuan 2" }).press("Enter");
        await expect(kedua).toHaveCount(0);
        await page.locator("h1").scrollIntoViewIfNeeded();
        await faktur.locator("h1").scrollIntoViewIfNeeded();
      }
      await banding(faktur, page, mode + "-" + layar + "-form");
      await page.getByRole("button", { name: "Batal", exact: true }).click();
      await page.getByRole("button", { name: /^Ubah / }).first().click();
      await expect(page.locator("input[name=nama]")).not.toHaveValue("");
      await banding(faktur, page, mode + "-" + layar + "-ubah");
      if (layar === "bahan-baku") {
        await page.getByRole("button", { name: "Atur frekuensi" }).click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await banding(faktur, page, mode + "-frekuensi");
      }
      await page.close();
    }
    if (hanyaDaftar) {
      await ref.close();
      return;
    }
    await ref.keyboard.press("Escape");
    const dokumen = await context.newPage();
    await dokumen.goto("/central-kitchen/contoh-komponen/");
    await sama(ref.locator("th"), dokumen.locator("th"), ukuran.filter((p) => !p.startsWith("padding-")));
    await expect(dokumen.getByRole("cell", { name: "27/11/2026", exact: true })).toBeVisible();
    await banding(ref, dokumen, mode + "-dokumen-daftar");
    await dokumen.getByRole("button", { name: "Buat dokumen" }).click();
    await sama(faktur.locator("[data-slot=card]"), dokumen.locator("[data-slot=card]"), [
      "padding",
      "border-radius",
      "background-color",
    ]);
    await banding(faktur, dokumen, mode + "-dokumen-form");
    await dokumen.close();
    await faktur.close();
    await ref.close();
  });

test("P3 · Ubah bahan menampilkan uang maksimal dua desimal", async ({ page }, info) => {
  const bahan = { id: "bahan-uji", nama: "Bahan contoh", sku: "CK-UJI", status: "aktif", min_stok: 0 };
  await page.route("**/rest/v1/ck_*", (route) => {
    const view = new URL(route.request().url()).pathname.split("/").pop();
    const rows = {
      ck_bahan: [bahan],
      ck_bahan_satuan: [
        {
          bahan_id: bahan.id,
          satuan: "gram",
          konversi_ke_dasar: 1,
          urutan: 1,
          harga_beli: 111213,
          status: "aktif",
        },
      ],
      ck_stok_saldo: [{ item_id: bahan.id, harga_modal: 263.158 }],
    };
    return route.fulfill({ json: rows[view as keyof typeof rows] ?? [] });
  });
  await page.goto("/central-kitchen/bahan-baku/");
  await page.getByRole("button", { name: "Ubah Bahan contoh" }).click();
  const satuan = page.getByRole("table", { name: "Satuan bahan" });
  await expect(satuan.getByRole("columnheader", { name: "Harga Modal (Rp)" })).toHaveCSS("text-align", "right");
  const dasar = satuan.getByRole("row", { name: "Satuan dasar" });
  await expect(dasar.getByRole("cell", { name: "Rp263,16" })).toHaveCSS("text-align", "right");
  await expect(dasar.getByLabel("Harga beli")).toHaveValue("Rp111.213");

  if (process.env.P3CI_SCREENSHOTS && info.project.name.startsWith("chromium")) {
    const dir = "docs/modul/produksi-ck/qa-screenshot/p3";
    await satuan.locator("..").screenshot({
      path: dir + "/" + info.project.name + "-integrasi-c-satuan.png",
    });
  }
});

test("P3 · breadcrumb dan menu samping bertahan sesuai layar", async ({ page }) => {
  await page.goto("/central-kitchen/supplier/");
  const bread = page.getByRole("navigation", { name: "Jejak halaman" });
  await expect(bread.getByRole("link", { name: "Central Kitchen" })).toHaveAttribute("href", "/central-kitchen/");
  await expect(bread.getByRole("link", { name: "Supplier" })).toHaveCount(0);
  await bread.getByRole("button", { name: "Data Utama" }).click();
  const grup = page.getByRole("menu");
  await expect(grup.getByRole("menuitem", { name: "Supplier" })).toHaveAttribute("aria-current", "page");
  await grup.getByRole("menuitem", { name: "Bahan Baku" }).click();
  await expect(page).toHaveURL(/\/bahan-baku\/$/);
  const tombol = () => page.getByRole("button", { name: "Buka atau tutup menu", exact: true });
  await expect(tombol()).toHaveAttribute("aria-expanded", "false");
  await tombol().click();

  if (page.viewportSize()!.width === 360) {
    const laci = page.getByRole("dialog");
    await expect(laci).toBeVisible();
    await laci.getByRole("link", { name: "Bahan Baku", exact: true }).click();
    await expect(page).toHaveURL(/\/bahan-baku\/$/);
    await expect(laci).toHaveCount(0);
    await expect(tombol()).toHaveAttribute("aria-expanded", "false");
    return;
  }

  await expect(tombol()).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Control+b");
  await expect(tombol()).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("link", { name: "Bahan Baku", exact: true }).click();
  await page.getByRole("button", { name: "Buat bahan baku", exact: true }).click();
  await expect(tombol()).toHaveAttribute("aria-expanded", "true");
  await page.reload();
  await expect(tombol()).toHaveAttribute("aria-expanded", "true");
  await bread.getByRole("link", { name: "Central Kitchen" }).click();
  await expect(page).toHaveURL(/\/central-kitchen\/$/);
  await expect(tombol()).toHaveAttribute("aria-expanded", "true");
  await tombol().click();
  await page.reload();
  await expect(tombol()).toHaveAttribute("aria-expanded", "false");
});
