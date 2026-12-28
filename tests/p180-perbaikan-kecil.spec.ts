import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { klikAksiBilah } from "./bilah-aksi";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storageUji } from "./local-auth.mjs";

const folder = "docs/modul/outlet/qa-screenshot/p180";
const satuanUji = ["liter", "ml", "kg", "gram"] as const;

async function foto(page: Page, nama: string) {
  if (!test.info().project.name.startsWith("chromium")) return;
  await mkdir(folder, { recursive: true });
  await page.screenshot({
    path: folder + "/" + nama + "-" + page.viewportSize()!.width + ".png",
    animations: "disabled",
    scale: "css",
    mask: [page.getByRole("button", { name: /Menu akun/ })],
    maskColor: "#888888",
  });
}

async function cekTinggiPengambilan(page: Page, layar: string) {
  await klikAksiBilah(page, "Ubah");
  const panel = page.getByRole("region", { name: "Pengambilan barang", exact: true });
  await panel.scrollIntoViewIfNeeded();
  const sakelar = panel.getByRole("switch", { name: "Diambil tim Logistik" });
  if (!(await sakelar.isChecked())) await sakelar.click();

  await panel.getByRole("radio", { name: "Otomatis", exact: true }).click();
  const diantar = panel.getByRole("combobox", { name: "Diantar ke", exact: true });
  const kotakOtomatis = panel.locator("div.rupa-isian").first();
  await expect(kotakOtomatis).toBeVisible();
  await expect(diantar).toBeVisible();
  const [bOtomatis, bDiantarOtomatis] = await Promise.all([kotakOtomatis.boundingBox(), diantar.boundingBox()]);
  expect(bOtomatis!.height, layar + " otomatis Ambil kapan height").toBeCloseTo(36, 0);
  expect(bDiantarOtomatis!.height, layar + " otomatis Diantar ke height").toBeCloseTo(36, 0);
  expect(Math.abs(bOtomatis!.height - bDiantarOtomatis!.height), layar + " otomatis height diff").toBeLessThanOrEqual(1);
  if (page.viewportSize()!.width === 1280) {
    expect(Math.abs(bOtomatis!.y - bDiantarOtomatis!.y), layar + " otomatis top diff").toBeLessThanOrEqual(1);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  await foto(page, "pengambilan-otomatis-" + layar);

  await panel.getByRole("radio", { name: "Manual", exact: true }).click();
  const btnManual = panel.getByRole("button", { name: "Ambil kapan", exact: true });
  await expect(btnManual).toBeVisible();
  const [bManual, bDiantarManual] = await Promise.all([btnManual.boundingBox(), diantar.boundingBox()]);
  expect(Math.abs(bManual!.height - bDiantarManual!.height), layar + " manual height diff").toBeLessThanOrEqual(1);
  if (page.viewportSize()!.width === 1280) {
    expect(Math.abs(bManual!.y - bDiantarManual!.y), layar + " manual top diff").toBeLessThanOrEqual(1);
  }
  if (layar === "po-outlet") await foto(page, "pengambilan-manual-" + layar);
}

test("P180 · tinggi kotak Ambil kapan dan Diantar ke sama di PO CK, Faktur CK, dan PO Outlet", async ({ browser }, info) => {
  test.setTimeout(90_000);
  const kode = randomUUID().slice(0, 8);
  const [owner, purchasing] = await Promise.all([
    sesiUji("qa-p180-owner-" + kode, "owner", true),
    sesiUji("qa-p180-purchasing-" + kode, "purchasing", true),
  ]);
  const pengelola = aksesProduksi(owner.access_token);
  const pembuat = aksesProduksi(purchasing.access_token);
  const [bahan, supplier] = await Promise.all([
    pengelola.rpc<string>("ck_simpan_bahan", {
      nama: "Bahan P180 " + kode, sku: "P180-" + kode,
      satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }],
    }),
    pengelola.rpc<string>("ck_simpan_supplier", { nama: "Supplier P180 " + kode, telepon: "uji" }),
  ]);
  const poCK = await pembuat.rpc<{ id: string }>("ck_simpan_po", {
    draf: true, tanggal: hariProduksi, supplier_id: supplier,
    baris: [{ bahan_id: bahan, satuan: "kg", qty: 2, harga_satuan: 1000 }],
  });
  const fakturCK = await pembuat.rpc<{ id: string }>("ck_simpan_faktur", {
    draf: true, tanggal: hariProduksi, supplier_id: supplier,
    baris: [{ bahan_id: bahan, satuan: "kg", qty: 2, harga_satuan: 1000 }],
  });

  const page = await browser.newPage({ ...info.project.use, storageState: storageUji(purchasing) });
  const lebar = page.viewportSize()!.width;
  await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
  try {
    await page.addInitScript(() => {
      localStorage.setItem("ssn-theme", "light");
      localStorage.setItem("ssn-outlet-aktif", "01");
    });

    await page.goto("/central-kitchen/purchase-order/?id=" + poCK.id);
    await cekTinggiPengambilan(page, "po-ck");

    // Faktur CK menampilkan PanelPengambilan dalam mode baca saja (pembelian.tsx);
    // IsianJadwalAmbil dipakai ulang di JadwalkanUlang tanpa kolom Diantar ke di sebelahnya.
    await page.route("**/rest/v1/rpc/hrd_pengambilan_faktur", (r) => r.fulfill({ json: {
      boleh_atur: true, boleh_putus: true, tanggal_otomatis: hariProduksi, hari_ini: hariProduksi,
      hari: [1, 2, 3, 4, 5, 6, 7], tujuan: [{ id: "00", nama: "Central Kitchen" }], pengecualian: {},
      pengambilan: {
        id: "18000000-0000-4000-8000-000000000020", po_id: poCK.id, mode: "otomatis",
        tanggal: hariProduksi, tujuan: "00", alamat: null, catatan: "", status: "Perlu atur ulang",
        boleh_jadwal_ulang: true,
      },
    } }));
    await page.goto("/central-kitchen/faktur-pembelian/?id=" + fakturCK.id);
    const panelFaktur = page.getByRole("region", { name: "Pengambilan barang", exact: true });
    await panelFaktur.scrollIntoViewIfNeeded();
    await panelFaktur.getByRole("radio", { name: "Otomatis", exact: true }).click();
    const kotakFaktur = panelFaktur.locator("div.rupa-isian").first();
    await expect(kotakFaktur).toBeVisible();
    expect((await kotakFaktur.boundingBox())!.height, "faktur-ck otomatis height").toBeCloseTo(36, 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(lebar);
    await foto(page, "pengambilan-otomatis-faktur-ck");
    await panelFaktur.getByRole("radio", { name: "Manual", exact: true }).click();
    const btnFaktur = panelFaktur.getByRole("button", { name: "Tanggal ambil baru", exact: true });
    await expect(btnFaktur).toBeVisible();
    expect((await btnFaktur.boundingBox())!.height, "faktur-ck manual height").toBeCloseTo(36, 0);
    await page.unroute("**/rest/v1/rpc/hrd_pengambilan_faktur");

    const poId = "18000000-0000-4000-8000-000000000001";
    const supId = "18000000-0000-4000-8000-000000000002";
    const bhnId = "18000000-0000-4000-8000-000000000003";
    const satId = "18000000-0000-4000-8000-000000000004";
    const pilihan = [{ id: "01", nama: "Outlet Uji Satu", aktif: true, status: "Buka" }];
    await page.route("**/rest/v1/rpc/outlet_pilihan", (r) => r.fulfill({ json: { mode: "semua", outlet_id: null, pilihan } }));
    await page.route("**/rest/v1/rpc/outlet_opsi_po", (r) => r.fulfill({ json: {
      supplier: [{ id: "CK", nama: "Central Kitchen", status: "aktif" }, { id: supId, nama: "Supplier Sintetis", status: "aktif" }],
      bahan: [{ id: bhnId, nama: "Tepung Sintetis", sku: "TEP-180",
        satuan: [{ id: satId, nama: "kg", sku: "TEP-180-KG", faktor: 1, harga_luar: 1000, harga_ck: 1500, alasan_harga: null }] }],
    } }));
    await page.route("**/rest/v1/rpc/outlet_detail_po", (r) => r.fulfill({ json: {
      id: poId, nomor: "PO-01-2612-180", tanggal: hariProduksi, outlet_id: "01", outlet_nama: "Outlet Uji Satu",
      sumber: "supplier_luar", supplier_id: supId, supplier_nama: "Supplier Sintetis", total: 2000, status: "Draf",
      revisi: 1, catatan: "", pencatat: "Purchasing Uji", alasan_void: null, riwayat: [],
      baris: [{ id: "b-180", bahan_id: bhnId, nama: "Tepung Sintetis", satuan: "kg", konversi: 1, qty: 2,
        harga_satuan: 1000, subtotal: 2000, alasan_harga: null }],
    } }));
    await page.route("**/rest/v1/rpc/outlet_pengambilan_po", (r) => r.fulfill({ json: {
      boleh_atur: true, boleh_putus: true, tanggal_otomatis: hariProduksi, hari_ini: hariProduksi,
      hari: [1, 2, 3, 4, 5, 6, 7], tujuan: pilihan, pengecualian: {}, pengambilan: null,
    } }));

    await page.goto("/outlet/purchase-order/?id=" + poId);
    await cekTinggiPengambilan(page, "po-outlet");
  } finally {
    await page.close();
  }
});

test("P180 · lebar kotak satuan liter, ml, kg, dan gram seragam di semua konteks RincianOpname", async ({ browser }, info) => {
  test.setTimeout(90_000);
  const kode = randomUUID().slice(0, 8);
  const owner = await sesiUji("qa-p180-opname-" + kode, "owner", true);
  const api = aksesProduksi(owner.access_token);
  const cairan = await api.rpc<string>("ck_simpan_bahan", {
    nama: "Minyak P180 " + kode, sku: "P180M-" + kode,
    satuan: [
      { satuan: "ml", konversi_ke_dasar: 1 },
      { satuan: "liter", konversi_ke_dasar: 1000 },
    ],
  });
  const kering = await api.rpc<string>("ck_simpan_bahan", {
    nama: "Tepung P180 " + kode, sku: "P180T-" + kode,
    satuan: [
      { satuan: "gram", konversi_ke_dasar: 1 },
      { satuan: "kg", konversi_ke_dasar: 1000 },
    ],
  });
  const dokCK = await api.rpc<{ id: string }>("ck_simpan_opname", {
    tanggal: hariProduksi,
    baris: [
      { item_id: cairan, rincian_satuan: { ml: 500, liter: 2 } },
      { item_id: kering, rincian_satuan: { gram: 250, kg: 1 } },
    ],
  });

  const page = await browser.newPage({ ...info.project.use, storageState: storageUji(owner) });
  const lebar = page.viewportSize()!.width;
  await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
  async function cekLebar(konteks: string, labelMap: (u: string) => string) {
    const tabel = page.locator(".opname-tabel").first();
    await expect(tabel).toBeVisible();
    const boxes = await Promise.all(satuanUji.map(async (u) => {
      const input = tabel.getByRole("textbox", { name: labelMap(u), exact: true });
      await expect(input).toBeVisible();
      return input.boundingBox();
    }));
    const widths = boxes.map((b) => b!.width);
    const heights = boxes.map((b) => b!.height);
    const expectedHeight = lebar < 640 ? 44 : 36;
    for (let i = 0; i < satuanUji.length; i++) {
      expect(heights[i], konteks + " height " + satuanUji[i]).toBeCloseTo(expectedHeight, 0);
      expect(Math.abs(widths[i] - widths[0]), konteks + " width diff " + satuanUji[i]).toBeLessThanOrEqual(0.5);
      if (lebar === 1280) expect(widths[i], konteks + " laptop width " + satuanUji[i]).toBeCloseTo(128, 0);
    }
    const catatan = page.locator("textarea").first();
    await expect(catatan).toBeVisible();
    expect((await catatan.boundingBox())!.height, konteks + " catatan besar").toBeGreaterThanOrEqual(92);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(lebar);
    await foto(page, "opname-" + konteks);
  }

  try {
    await page.addInitScript(() => {
      localStorage.setItem("ssn-theme", "light");
      localStorage.setItem("ssn-outlet-aktif", "02");
    });

    // 1. CK detail
    await page.goto("/central-kitchen/stok-opname/?id=" + dokCK.id);
    await cekLebar("ck-detail", (u) => u + " · " + (u === "ml" || u === "liter" ? "Minyak P180 " : "Tepung P180 ") + kode);

    // 2. CK cetak
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".opname-cetak .opname-tabel")).toBeVisible();
    await foto(page, "opname-ck-cetak");
    await page.emulateMedia({ media: "screen" });

    // 3. CK edit (draf baru)
    const drafCK = await api.rpc<{ id: string }>("ck_simpan_opname", {
      tanggal: hariProduksi, draf: true,
      baris: [
        { item_id: cairan, rincian_satuan: { ml: 500, liter: 2 } },
        { item_id: kering, rincian_satuan: { gram: 250, kg: 1 } },
      ],
    });
    await page.goto("/central-kitchen/stok-opname/?id=" + drafCK.id);
    await page.getByRole("button", { name: "Ubah", exact: true }).click();
    await cekLebar("ck-edit", (u) => u);

    // 4. Outlet detail (360 & 1280) + Outlet edit (1280 only; HP memakai KartuBarangHP)
    const opId = "18000000-0000-4000-8000-000000000010";
    const b1 = "18000000-0000-4000-8000-000000000011";
    const b2 = "18000000-0000-4000-8000-000000000012";
    const pilihan = [{ id: "02", nama: "Outlet Uji", aktif: true, status: "Buka" }];
    const detailOutlet = (status: string) => ({
      id: opId, nomor: "SO-02-2612-0180", tanggal: hariProduksi, status, revisi: 1,
      outlet_id: "02", outlet_nama: "Outlet Uji", catatan: "", riwayat: [],
      baris: [
        { id: "br-1", bahan_id: b1, nama: "Minyak Sintetis", satuan_dasar: "ml", fisik: 2500,
          stok_sistem: 2000, selisih_hitung: 500, telat: 0, jumlah_telat: 0, catatan: "",
          satuan: [{ id: "ml", nama: "ml", faktor: 1, jumlah: 500 }, { id: "liter", nama: "liter", faktor: 1000, jumlah: 2 }] },
        { id: "br-2", bahan_id: b2, nama: "Tepung Sintetis", satuan_dasar: "gram", fisik: 1250,
          stok_sistem: 1000, selisih_hitung: 250, telat: 0, jumlah_telat: 0, catatan: "",
          satuan: [{ id: "gram", nama: "gram", faktor: 1, jumlah: 250 }, { id: "kg", nama: "kg", faktor: 1000, jumlah: 1 }] },
      ],
    });
    await page.route("**/rest/v1/rpc/outlet_pilihan", (r) => r.fulfill({ json: { mode: "semua", outlet_id: null, pilihan } }));
    await page.route("**/rest/v1/rpc/outlet_opsi_opname", (r) => r.fulfill({ json: [
      { id: b1, nama: "Minyak Sintetis", sku: "MIN-180", satuan_dasar: "ml", awal: false, stok_sistem: 2000,
        satuan: [{ id: "ml", nama: "ml", faktor: 1 }, { id: "liter", nama: "liter", faktor: 1000 }] },
      { id: b2, nama: "Tepung Sintetis", sku: "TEP-180", satuan_dasar: "gram", awal: false, stok_sistem: 1000,
        satuan: [{ id: "gram", nama: "gram", faktor: 1 }, { id: "kg", nama: "kg", faktor: 1000 }] },
    ] }));
    await page.route("**/rest/v1/rpc/outlet_detail_opname", (r) => r.fulfill({ json: detailOutlet("Tersimpan") }));
    await page.goto("/outlet/stok-opname/?id=" + opId);
    await cekLebar("outlet-detail", (u) => u + " · " + (u === "ml" || u === "liter" ? "Minyak Sintetis" : "Tepung Sintetis"));

    if (lebar >= 640) {
      await page.unroute("**/rest/v1/rpc/outlet_detail_opname");
      await page.route("**/rest/v1/rpc/outlet_detail_opname", (r) => r.fulfill({ json: detailOutlet("Draf") }));
      await page.goto("/outlet/stok-opname/?id=" + opId);
      await page.getByRole("button", { name: "Ubah", exact: true }).click();
      await cekLebar("outlet-edit", (u) => u);
    }
  } finally {
    await page.close();
  }
});
