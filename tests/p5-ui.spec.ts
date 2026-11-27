import { mkdir, writeFile } from "node:fs/promises";
import { test, expect, type Page, type Locator } from "@playwright/test";

// Data tetap untuk mengisolasi ukuran, warna, dan susunan layar dari transaksi QA paralel.
async function contoh(page: Page) {
  const nama = ["Ayam Fillet", "Cabai Rawit Merah", "Kol Putih"];
  const saldo = [25, 3.5, -1];
  const dok = (nomor: string) => ({
    id: nomor,
    nomor,
    tanggal: "2026-11-27",
    status: "Tersimpan",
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
      const tabel = async () => {
        await judul();
        await sama(ref.getByRole("toolbar"), page.getByRole("toolbar"), [
          "display",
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
          ["height", "padding-left", "font-weight"],
        );
        await sama(ref.locator("tbody tr"), page.locator("tbody tr"), [
          "height",
          "border-bottom-width",
        ]);
        await sama(
          ref.getByRole("button", { name: "Halaman berikutnya" }),
          page.getByRole("button", { name: "Halaman berikutnya" }),
          bentuk,
        );
      };
      await expect(
        page.getByText("Ayam Fillet", { exact: true }),
      ).toBeVisible();
      await tabel();
      await sama(
        ref.getByRole("button", { name: "Kolom" }),
        page.getByRole("button", { name: "Kolom" }),
        bentuk,
      );
      for (const [s, t] of [
        ["Normal", "Normal"],
        ["Di bawah minimum", "Menipis"],
        ["Di bawah minimum", "Minus"],
      ])
        await sama(
          ref.getByText(s, { exact: true }),
          page.getByText(t, { exact: true }),
          warna,
        );
      await gambar("daftar-stok");
      await page.getByRole("button", { name: "Aksi Ayam Fillet" }).click();
      await page.getByRole("menuitem", { name: "Lihat stok" }).click();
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
      await gambar("detail-stok");
      for (const [slug, nomor] of [
        ["stok-opname", "SO-20261127-001"],
        ["stok-terbuang", "ST-20261127-001"],
      ]) {
        await ref.goto("/gaya/b/stok/");
        await page.goto(dir + slug + "/");
        await expect(page.getByText(nomor, { exact: true })).toBeVisible();
        await tabel();
        await sama(
          ref.getByRole("link", { name: "Buat faktur", exact: true }).last(),
          page.getByRole("button", { name: "Buat dokumen" }),
          bentuk,
        );
        await gambar("daftar-" + slug);
        await ref.goto("/gaya/b/faktur/");
        await page.getByRole("button", { name: "Buat dokumen" }).click();
        await page.getByRole("button", { name: "Atur Barang" }).click();
        await page.getByRole("checkbox", { name: /Ayam Fillet/ }).check();
        await page.getByRole("button", { name: "Terapkan" }).click();
        await judul();
        await kartu();
        await sama(ref.locator("#date"), page.locator("#tanggal"), bentuk);
        await sama(
          ref.getByRole("region", { name: "Ringkasan" }),
          page.getByRole("region", { name: "Ringkasan" }),
          ["position", "padding", "background-color", "display", "gap"],
        );
        await gambar("form-" + slug);
        await page.goto(dir + slug + "/?id=" + nomor);
        await expect(
          page.getByRole("heading", { name: "Detail barang" }),
        ).toBeVisible();
        await judul();
        await kartu();
        await gambar("detail-" + slug);
      }
      await ref.close();
    },
  );
