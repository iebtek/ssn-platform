import { buktiPopupCK } from "./p181-c-bukti";
import { expect, test } from "@playwright/test";
import { pilihTanggal } from "./pilih-tanggal";
import { cekJarakTabel } from "./cek-jarak-tabel";
import { cekTabelGeser } from "./cek-tabel-geser";

const states = ["Draf", "Menunggu", "Diproses", "Diterima", "Void"];
const nama = "[C#1] Bahan untuk uji teks panjang";
const satuan = "Dus (1.000pcs)";
const namaLama = "Tepung Terigu Contoh Kemasan Lama CK";
const idDok = (prefix: string, i: number) =>
  `00000000-0000-4000-8000-${prefix === "PO" ? "01" : "02"}${String(i).padStart(10, "0")}`;
function docs(prefix: string, statuses: string[]) {
  return statuses.map((status, i) => ({
    id: idDok(prefix, i),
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
test("P4 · filter tanggal, formulir, kolom dan izin harga Pembelian", async ({ page }) => {
  await page.route("**/rest/v1/ck_*", (r) => {
    const url = new URL(r.request().url());
    const view = url.pathname.split("/").pop()!;
    if (url.searchParams.get("po_id") === "eq." + idDok("PO", 2)) {
      if (view === "ck_purchase_order_baris")
        return r.fulfill({ json: [baris, { ...baris, id: "b2-bar", bahan_id: "b2", satuan: "g" }] });
      if (view === "ck_sisa_po") return r.fulfill({ json: [{ po_baris_id: "b1", sudah_diterima: 1 }] });
    }
    return r.fulfill({ json: data[view] ?? [] });
  });
  await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
  const hp = page.viewportSize()!.width === 360;
  for (const [jenis, slug, namaTabel] of [
    ["PO", "purchase-order", "Barang Dipesan"],
    ["FP", "faktur-pembelian", "Penerimaan Faktur"],
  ]) {
    const alamat = "/central-kitchen/" + slug + "/";
    await page.goto(alamat);
    const daftar = page.getByRole("table");
    const jumlah = jenis === "PO" ? 6 : 4;
    await expect(daftar.getByRole("row")).toHaveCount(jumlah);
    await expect(daftar.getByRole("columnheader", { name: "Total", exact: true })).toHaveCSS("text-align", "right");
    await expect(daftar.getByRole("cell", { name: "Rp61.000", exact: true }).first()).toHaveCSS("text-align", "right");
    await cekJarakTabel(daftar);

    await page.clock.setFixedTime(new Date("2026-11-26T18:00:00Z"));
    const filter = page.getByRole("button", { name: /^Filter Tanggal/ });
    const kalender = page.getByRole("dialog", { name: "Pilih rentang tanggal" });
    await filter.click();
    await kalender.getByRole("button", { name: "26 November 2026", exact: true }).click();
    await expect(kalender.getByRole("button", { name: "Terapkan" })).toBeDisabled();
    await kalender.getByRole("button", { name: "27 November 2026", exact: true }).click();
    await kalender.getByRole("button", { name: "Terapkan" }).click();
    await expect(daftar.getByRole("row")).toHaveCount(jumlah - 1);
    await filter.click();
    await kalender.getByRole("button", { name: "Hapus filter", exact: true }).click();
    await expect(daftar.getByRole("row")).toHaveCount(jumlah);

    await page.goto(alamat + "?id=" + idDok(jenis, 0));
    const barang = page.getByRole("table", { name: namaTabel, exact: true });
    const kolom = jenis === "PO"
      ? ["Bahan", "Jumlah", "Satuan", "Harga Satuan (Rp)", "Subtotal (Rp)"]
      : ["Bahan", "Diterima", "Satuan", "Harga Beli (Rp)", "Total (Rp)"];
    await expect(barang.getByRole("columnheader")).toHaveText(kolom);
    await expect(barang.getByRole("columnheader", { name: "SKU", exact: true })).toHaveCount(0);
    const ubah = page.getByRole("button", { name: "Ubah", exact: true });
    await expect(ubah).toBeEnabled();
    await expect(barang.getByTestId("baris-barang")).toHaveCount(1);
    await expect(barang.getByText(/^= /)).toHaveCount(0);
    await expect(page.getByLabel("Catatan")).toBeDisabled();
    await expect(page.getByRole("region", { name: "Ringkasan" }).locator("button[data-aksi]"))
      .toHaveText(["Hapus", "Ubah", "Simpan Final"]);
    if (!hp) await cekJarakTabel(barang);
    await ubah.click();
    await expect(barang.getByRole("columnheader")).toHaveText([...kolom, "Aksi"]);
    await expect(page.locator('input[type="date"]')).toHaveCount(0);
    await pilihTanggal(page, "2026-11-24");
    await expect(page.getByLabel("Tanggal", { exact: true })).toHaveText("24 Nov 2026");
    const kolomUang = barang.getByRole("columnheader", { name: /Harga|Subtotal|Total/ });
    await expect(kolomUang).toHaveCount(2);
    for (const kolom of await kolomUang.all()) await expect(kolom).toHaveCSS("text-align", "right");
    const harga = barang.locator('[id^="harga-"]').first();
    await expect(harga.locator("..")).toHaveCSS("text-align", "right");
    const satuanForm = barang.getByRole("combobox", { name: "Satuan", exact: true });
    await expect(barang.getByText("P4-UI", { exact: true })).toHaveCount(0);
    for (const kontrol of [harga, satuanForm, barang.locator('[id^="qty-"]').first()]) {
      await expect(kontrol).toHaveCSS("height", hp ? "44px" : "36px");
    }
    const sel = barang.getByTestId("baris-barang").first().getByRole("cell");
    if (hp) await expect(sel.first()).toHaveCSS("padding-left", "16px");
    const kotak = await Promise.all((await sel.all()).map((cell) => cell.boundingBox()));
    if (hp) await cekTabelGeser(barang);
    else {
      expect(kotak[0]!.width).toBeGreaterThan(Math.max(...kotak.slice(1).map((k) => k!.width)));
      expect(await barang.locator("..").evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(
        await barang.locator("..").evaluate((el) => el.clientWidth),
      );
    }
    for (let i = 1; i < kotak.length - (hp ? 1 : 0); i++) {
      const lalu = kotak[i - 1]!, ini = kotak[i]!;
      expect(ini.y > lalu.y || (ini.y === lalu.y && ini.x > lalu.x)).toBe(true);
    }
    await sel.first().getByRole("combobox").focus();
    for (const kontrol of [barang.locator('[id^="qty-"]').first(), satuanForm, harga]) {
      await page.keyboard.press("Tab");
      await expect(kontrol).toBeFocused();
    }
    if (process.env.P10D_GAMBAR) {
      await harga.blur();
      if (hp) await barang.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await page.screenshot({
        path: "docs/modul/produksi-ck/qa-screenshot/p10d/" + slug + "-" + page.viewportSize()!.width + ".png",
        animations: "disabled", scale: "css",
      });
    }
    if (jenis === "PO") {
      await satuanForm.press("Enter");
      await page.getByRole("option", { name: "sak", exact: true }).click();
      await expect(barang.getByText("= 25 kg", { exact: true })).toBeVisible();
    }

    await page.getByRole("button", { name: "Atur Barang" }).click();
    const pemilih = page.getByRole("table", { name: "Pilih barang" });
    await expect(pemilih.getByRole("cell", { name: new RegExp(namaLama) }).filter({ hasText: "P4-UI" })).toBeVisible();
    await expect(pemilih.getByRole("columnheader", { name: "SKU", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Filter Kategori" }).click();
    await page.getByRole("option", { name: "Rempah", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(pemilih.getByText(namaLama, { exact: true })).toHaveCount(0);
    if (jenis === "PO") {
      await expect(pemilih.getByRole("columnheader", { name: "Pilih" })).toBeVisible();
      await expect(pemilih.getByRole("checkbox", { name: "Pilih semua hasil" })).toHaveCount(0);
      await pemilih.getByRole("checkbox", { name: "Jahe P4-JAHE" }).check();
      await buktiPopupCK(page.getByRole("dialog", { name: "Atur Barang" }), "purchase-order");
    } else {
      await pemilih.getByRole("checkbox", { name: "Pilih semua hasil" }).check();
    }
    await expect(page.getByText("2 dipilih")).toBeVisible();
    await page.getByRole("button", { name: "Batal", exact: true }).click();
    await expect(barang.getByTestId("baris-barang")).toHaveCount(1);
  }
  await page.goto("/central-kitchen/purchase-order/");
  await page.getByRole("button", { name: "Aksi PO-20261127-003" }).click();
  await page.getByRole("menuitem", { name: "Buat Faktur Pembelian" }).click();
  const tabelPO = page.getByRole("table", { name: "Penerimaan Faktur" });
  await expect(tabelPO.getByRole("columnheader")).toHaveText([
    "Bahan", "Diterima", "Satuan", "Sisa", "Harga Beli (Rp)", "Total (Rp)",
  ]);
  const lengkap = tabelPO.getByRole("row").filter({ hasText: namaLama });
  await expect(lengkap.getByText("Lengkap", { exact: true })).toBeVisible();
  await expect(lengkap.getByLabel("Diterima", { exact: true })).toBeDisabled();
  await expect(lengkap.getByText("Dipesan 1 · Sudah diterima 1")).toBeVisible();
  await expect(tabelPO.getByRole("row").filter({ hasText: "Jahe" }).getByLabel("Diterima")).toBeEnabled();
  await expect(tabelPO.getByRole("button", { name: /^Hapus / })).toHaveCount(0);

  await page.route("**/rest/v1/ck_faktur_baris?*", (r) => r.fulfill({
    json: [{ ...baris, satuan: "Pack", konversi: 3, qty: 11, qty_diterima: 11 }],
  }));
  await page.route("**/rest/v1/ck_bahan_satuan?*", (r) => r.fulfill({
    json: [{ bahan_id: "b", satuan: "Pcs", urutan: 1, konversi_ke_dasar: 1, status: "aktif" }],
  }));
  await page.goto("/central-kitchen/faktur-pembelian/?id=" + idDok("FP", 0));
  const fakturPack = page.getByRole("table", { name: "Penerimaan Faktur" });
  const pack = fakturPack.getByText("Pack", { exact: true });
  await expect(pack).toBeVisible();
  expect(await pack.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(
    await pack.evaluate((el) => el.clientWidth),
  );
  await expect(fakturPack.getByText("= 33 Pcs", { exact: true })).toBeVisible();
  if (!hp) await cekJarakTabel(fakturPack);

  await page.route("**/rest/v1/ck_purchase_order?*", (r) => r.fulfill({ json: docs("PO", ["Draf"]) }));
  await page.goto("/central-kitchen/faktur-pembelian/?po=" + idDok("PO", 0));
  await expect(page.getByRole("alert").filter({ hasText: "PO ini tidak tersedia" })).toBeVisible();
  await page.getByRole("button", { name: "Simpan Draf" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Pilih PO final terlebih dahulu" })).toBeVisible();
  await page.route("**/rpc/boleh_lihat_harga", (r) => r.fulfill({ json: false }));
  await page.goto("/central-kitchen/purchase-order/?id=" + idDok("PO", 0));
  await expect(page.getByRole("table", { name: "Barang Dipesan" }).getByRole("columnheader"))
    .toHaveText(["Bahan", "Jumlah", "Satuan"]);
});

test("P4 · ukuran isian dan paging detail PO", async ({ page }) => {
  const tanggal = "2026-11-27";
  const tinggiIsian = page.viewportSize()!.width === 360 ? "44px" : "36px";
  const bahan = Array.from({ length: 11 }, (_, i) => ({
    id: "b" + i, nama: nama + " " + i, sku: "C1-" + i, status: "aktif",
  }));
  const data: Record<string, unknown> = {
    ck_purchase_order: [{ id: idDok("PO", 0), nomor: "PO-C1", status: "Draf", tanggal, dibuat_pada: tanggal, supplier_id: "s" }],
    ck_purchase_order_baris: bahan.map((b) => ({
      id: b.id, bahan_id: b.id, satuan, konversi: 1, qty: 1, harga_satuan: 100, subtotal: 100,
    })),
    ck_bahan: bahan,
    ck_bahan_satuan: bahan.map((b) => ({
      bahan_id: b.id, satuan, urutan: 1, konversi_ke_dasar: 1, status: "aktif",
    })),
    ck_supplier: [{ id: "s", nama: "[C#1] Supplier uji", status: "aktif" }],
  };
  await page.route("**/rest/v1/ck_*", (r) => {
    const view = new URL(r.request().url()).pathname.split("/").pop()!;
    return r.fulfill({ json: data[view] ?? [] });
  });
  await page.addInitScript(() => {
    Reflect.deleteProperty(AbortSignal, "any");
    Reflect.deleteProperty(AbortSignal, "timeout");
  });
  await page.goto("/central-kitchen/purchase-order/?id=" + idDok("PO", 0));
  const tabel = page.getByRole("table", { name: "Barang Dipesan" });
  const baris = tabel.locator("tbody tr");
  const status = page.getByText("Draf", { exact: true }).filter({ has: page.locator("svg") });
  await expect(status.last()).toBeVisible();
  await expect(baris).toHaveCount(10);
  await expect(baris.first().getByText(satuan, { exact: true })).toHaveCSS("height", "36px");
  await expect(baris.first().getByText(satuan, { exact: true })).toHaveCSS("white-space", "nowrap");
  await expect(baris.first().getByText(satuan, { exact: true })).toHaveAttribute("title", satuan);
  await expect(baris.first().getByText(nama + " 0")).toHaveAttribute("title", nama + " 0");
  const paging = page.getByRole("combobox", { name: "Baris per halaman" });
  await expect(paging.locator("[data-slot=select-value]")).toHaveText("10");
  await page.getByRole("button", { name: "Halaman berikutnya" }).click();
  await expect(baris).toHaveCount(1);
  await page.getByRole("button", { name: "Halaman pertama" }).click();
  await page.getByRole("button", { name: "Ubah", exact: true }).click();
  const namaForm = baris.first().getByRole("combobox", { name: "Bahan" }).locator("[data-slot=select-value]");
  await expect(namaForm).toHaveCSS("overflow-x", "hidden");
  await expect(namaForm).toHaveCSS("text-overflow", "ellipsis");
  const satuanForm = baris.first().getByRole("combobox", { name: "Satuan" });
  await expect(satuanForm).toHaveCSS("height", tinggiIsian);
  await expect(baris.first().getByLabel("Jumlah", { exact: true })).toHaveCSS("height", tinggiIsian);
  await baris.first().getByRole("button", { name: /^Hapus / }).press("Enter");
  await expect(paging).toHaveCount(0);
  await expect(baris).toHaveCount(10);
});
