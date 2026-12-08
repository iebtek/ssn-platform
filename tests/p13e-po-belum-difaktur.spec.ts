import { buktiKartu } from "./p22c-bukti";
import { tungguDokumenPembelian } from "./siap-dokumen-pembelian";
import { lampirkanNotaUji } from "./p14b-nota-fixture";
import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { setelah } from "../apps/web/app/central-kitchen/_bersama/tanggal-ck";
import type { DataPOBelumDifaktur } from "../apps/web/app/central-kitchen/purchase-order/data-po-belum-difaktur";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran } from "./local-auth.mjs";

const faktur = "/central-kitchen/faktur-pembelian/";
const purchaseOrder = "/central-kitchen/purchase-order/";
const judul = "PO belum difakturkan";
const rpcKartu = "**/rest/v1/rpc/ck_po_belum_difaktur";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const kartuPO = (page: Page) => page.getByRole("region", { name: judul, exact: true });
const bukaTutup = (kartu: Locator) => kartu.getByRole("button", { name: "Buka atau tutup " + judul });

async function fixture() {
  const kode = randomUUID().slice(0, 6);
  const { access_token } = await sesiUji("qa-p13e-" + kode, "manager", true);
  const { rpc, permintaan } = aksesProduksi(access_token);
  const nama = "Tepung PO " + kode;
  const [supplier, bahan] = await Promise.all([
    rpc<string>("ck_simpan_supplier", { nama: "Pemasok PO " + kode, telepon: "uji" }),
    rpc<string>("ck_simpan_bahan", {
      nama, sku: "P13E-" + kode, satuan: [{ satuan: "g", konversi_ke_dasar: 1, harga_beli: 5 }],
    }),
  ]);
  const buatPO = (mundur: number, draf = false) => rpc<{ id: string; nomor: string }>("ck_simpan_po", {
    tanggal: setelah(hariProduksi, -mundur), supplier_id: supplier, draf,
    baris: [{ bahan_id: bahan, qty: 10, satuan: "g", harga_satuan: 5 }],
  });
  const [baru, lanjut, lama, drafPO] = await Promise.all([buatPO(9), buatPO(3), buatPO(10), buatPO(0, true)]);
  const baris = await permintaan("ck_purchase_order_baris?select=id&po_id=eq." + lanjut.id);
  expect(baris.ok).toBe(true);
  const [{ id: idBaris }] = await baris.json() as { id: string }[];
  const drafFaktur = await rpc<{ id: string; nomor: string }>("ck_simpan_faktur", {
    po_id: lanjut.id, supplier_id: supplier, tanggal: hariProduksi, draf: true,
    baris: [{ bahan_id: bahan, po_baris_id: idBaris, satuan: "g", qty_diterima: 10, harga_satuan: 5 }],
  });
  return { nama, baru, lanjut, lama, drafPO, drafFaktur };
}

test("PO terbuka dari kartu, Draf dilanjutkan, hasil penerimaan menyegarkan kartu, dan Lihat menyaring PO", async ({ page }) => {
  const { nama, baru, lanjut, lama, drafPO, drafFaktur } = await fixture();
  await page.route(rpcKartu, async (route) => {
    const response = await route.fetch();
    expect(response.ok()).toBe(true);
    const data = await response.json() as DataPOBelumDifaktur;
    const baris = data.baris.filter(({ id }) => [baru.id, lanjut.id].includes(id));
    await route.fulfill({ response, json: { ...data, baris } });
  });
  await page.goto(faktur);
  const kartu = kartuPO(page);
  const pemicu = bukaTutup(kartu);
  await expect(pemicu).toHaveAttribute("aria-expanded", "false");
  const pilihBaris = (nomor: string) =>
    kartu.getByRole(page.viewportSize()!.width === 360 ? "listitem" : "row").filter({ hasText: nomor });
  await pemicu.click();
  await expect(pilihBaris(baru.nomor)).toContainText("9 hari");
  await expect(pilihBaris(baru.nomor)).toContainText("0 dari 1 diterima");
  const ikonBuat = pilihBaris(baru.nomor).getByRole("link", { name: "Buat faktur" });
  const [barisPO] = await Promise.all([
    page.waitForResponse((r) => {
      const url = new URL(r.url());
      return url.pathname.endsWith("/ck_purchase_order_baris") && url.searchParams.get("po_id") === "eq." + baru.id;
    }),
    ikonBuat.click(),
  ]);
  expect(barisPO.ok(), "Baris PO dari kartu berhasil dimuat").toBe(true);
  await tungguDokumenPembelian(page);
  await expect(page).toHaveURL((url) => url.pathname === faktur && url.searchParams.get("po") === baru.id);
  await expect(page.getByRole("combobox", { name: "Purchase Order" })).toContainText(baru.nomor);
  await expect(page.getByRole("table", { name: "Penerimaan Faktur", exact: true }).getByText(nama, { exact: true })).toBeVisible();

  await page.goto(faktur);
  await expect(pemicu).toHaveAttribute("aria-expanded", "true");
  const [barisDraf] = await Promise.all([
    page.waitForResponse((r) => {
      const url = new URL(r.url());
      return url.pathname.endsWith("/ck_faktur_baris") && url.searchParams.get("faktur_id") === "eq." + drafFaktur.id;
    }),
    pilihBaris(lanjut.nomor).getByRole("button", { name: "Lanjutkan", exact: true }).click(),
  ]);
  expect(barisDraf.ok(), "Baris draf terkait termuat setelah Lanjutkan").toBe(true);
  await tungguDokumenPembelian(page);
  await expect(page.getByLabel("Diterima", { exact: true })).toHaveValue("10");
  await expect(page.getByLabel("Diterima", { exact: true })).toBeEditable();
  await lampirkanNotaUji(page);
  const dibacaUlang = page.waitForResponse((r) => r.url().endsWith("/rpc/ck_po_belum_difaktur") && r.ok());
  await tombol(page, "Simpan Final").click();
  await tombol(page, "Ya, Simpan").click();
  await expect(page.getByText(drafFaktur.nomor + " tersimpan.", { exact: true })).toBeVisible();
  await dibacaUlang;
  await page.getByRole("link", { name: "Kembali ke Faktur Pembelian" }).click();
  await expect(pilihBaris(lanjut.nomor)).toHaveCount(0);
  await expect(pilihBaris(baru.nomor)).toBeVisible();

  await kartu.getByRole("link", { name: "Lihat", exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === purchaseOrder
    && url.searchParams.getAll("status").join(",") === "Menunggu,Diproses");
  await expect(kartu).toHaveCount(0);
  await expect(tombol(page, "Reset")).toBeVisible();
  const cari = page.getByRole("textbox", { name: "Cari dokumen" });
  await cari.pressSequentially(lama.nomor);
  const tabel = page.getByRole("table", { name: "Purchase Order" });
  await expect(tabel.getByRole("row").filter({ hasText: lama.nomor })).toContainText("Menunggu");
  await cari.fill("");
  await cari.pressSequentially(drafPO.nomor);
  await expect(tabel.getByText("Dokumen tidak ditemukan.")).toBeVisible();
  await tombol(page, "Reset").click();
  await cari.pressSequentially(drafPO.nomor);
  await expect(tabel.getByRole("row").filter({ hasText: drafPO.nomor })).toContainText("Draf");
});

const contoh: DataPOBelumDifaktur = {
  tanggal: "2026-12-03", lebih_lama: 2,
  baris: [
    ["PO-20261124-002", "CV Sumber Pangan", "2026-11-24", 9, 0, 4, "Menunggu", null],
    ["PO-20261125-001", "PT Mitra Dairy", "2026-11-25", 8, 2, 5, "Diproses", null],
    ["PO-20261128-001", "UD Plastik Jaya", "2026-11-28", 5, 0, 3, "Menunggu", "draf-uji"],
    ["PO-20261130-003", "Toko Bumbu Sentosa", "2026-11-30", 3, 1, 2, "Diproses", null],
    ["PO-20261202-001", "CV Sumber Pangan", "2026-12-02", 1, 0, 6, "Menunggu", null],
    ["PO-20261203-001", "PT Mitra Dairy", "2026-12-03", 0, 0, 2, "Menunggu", null],
  ].map(([nomor,supplier,tanggal,umur,barang_diterima,barang_total,status,draf_faktur_id]) => ({
    id: nomor, nomor, supplier, tanggal, umur, barang_diterima, barang_total, status, draf_faktur_id,
  })) as DataPOBelumDifaktur["baris"],
};

async function bebasKontras(page: Page) {
  const hasil = await new AxeBuilder({ page }).include("[aria-label='" + judul + "']").withRules(["color-contrast"]).analyze();
  expect(hasil.violations.map((v) => v.nodes.map((n) => [n.target, n.failureSummary]))).toEqual([]);
}

test("Tampilan kartu PO di tema terang/gelap, dengan gulir internal dan keadaan kosong", async ({ page }, info) => {
  const dir = process.env.P13E_BUKTI;
  const lebar = page.viewportSize()!.width;
  const tangkap = async (keadaan: string, tema: string) => {
    if (!dir || !info.project.name.startsWith("chromium")) return;
    await kartuPO(page).screenshot({ path: dir + "/app-" + keadaan + "-" + lebar + "-" + tema + ".png", animations: "disabled" });
  };
  const { drafFaktur } = await fixture();
  const contohAktif = { ...contoh, baris: contoh.baris.map((baris) => ({
    ...baris, draf_faktur_id: baris.draf_faktur_id ? drafFaktur.id : null,
  })) };
  let isi = contohAktif;
  await page.route(rpcKartu, (route) => route.fulfill({ json: isi }));
  await page.addInitScript(() => localStorage.setItem("ssn-sidebar-aplikasi", "terbuka"));
  for (const [tema, mode] of [["terang","light"],["gelap","dark"]] as const) {
    isi = contohAktif;
    await page.goto(faktur);
    await page.evaluate((mode) => {
      localStorage.setItem("ssn-theme", mode);
      localStorage.removeItem("ssn:kartu-ringkas:po-belum-difakturkan");
    }, mode);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(mode === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b)/);
    const kartu = kartuPO(page);
    const pemicu = bukaTutup(kartu);
    await expect(pemicu).toHaveAttribute("aria-expanded", "false");
    const segmen = kartu.getByRole("img", { name: "2 lama, 1 ada draf faktur, 1 diterima sebagian, 2 menunggu" });
    await expect(segmen).toBeVisible();
    await expect(kartu.getByText("6 PO", { exact: true })).toBeVisible();
    if (lebar === 1280) {
      const [angka, bar, toggle] = await Promise.all([kartu.getByText("6 PO", { exact: true }).boundingBox(), segmen.boundingBox(), pemicu.boundingBox()]);
      expect(angka!.x).toBeLessThan(bar!.x);
      expect(bar!.x).toBeLessThan(toggle!.x);
      expect(Math.abs(angka!.y - bar!.y)).toBeLessThan(40);
    }
    await bebasKontras(page);
    await tangkap("tutup", tema);
    await pemicu.click();
    const area = lebar === 360 ? kartu.getByRole("list", { name: /Rincian PO/ }) : kartu.getByRole("region", { name: /Rincian PO/ });
    await expect(area).toBeVisible();
    expect(await area.evaluate((el, hp) => {
      const batas = el.getBoundingClientRect();
      const baris = [...el.querySelectorAll(hp ? "li" : "tbody tr")];
      return { gulir: el.scrollHeight > el.clientHeight, terlihat: baris.filter((r) => r.getBoundingClientRect().bottom <= batas.bottom + 1).length };
    }, lebar === 360)).toEqual({ gulir: true, terlihat: lebar === 360 ? 4 : 5 });
    if (lebar === 1280) {
      const tabel = area.getByRole("table");
      await expect(tabel.getByRole("columnheader", { name: "Umur" })).toBeVisible();
      const latar = await tabel.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(await tabel.locator("tbody tr").evaluateAll((rs) => rs.map((r) => getComputedStyle(r).backgroundColor)))
        .toEqual(Array(6).fill(latar));
    }
    await bebasKontras(page);
    await tangkap("buka", tema);
    isi = { ...contoh, baris: [], lebih_lama: 0 };
    await page.reload();
    const kosong = kartu.getByText("Semua PO sudah difakturkan", { exact: true });
    await expect(kosong).toHaveCount(0);
    await expect(kartu.getByText("0 PO", { exact: true })).toBeVisible();
    await expect(kartu.getByRole("img").locator(":scope > span")).toHaveCount(1);
    await expect(pemicu).toHaveCount(0);
    await expect(kartu.getByRole("link", { name: "Lihat" })).toHaveCount(0);
    if (lebar === 360) await tangkap("kosong", tema);
    isi = { ...isi, lebih_lama: 1 };
    await page.reload();
    await expect(kartu.getByText("+1 PO lebih dari 10 hari belum difakturkan")).toBeVisible();
    await expect(kartu.getByRole("link", { name: "Lihat", exact: true })).toBeVisible();
    await expect(pemicu).toHaveCount(0);
    if (lebar === 1280) {
      const kepalaDanCatatan = kartu.locator(":scope > div").first();
      await expect(kepalaDanCatatan).not.toHaveCSS("grid-template-rows", /\b0px\b/);
      const jarak = await kepalaDanCatatan.evaluate((grid) => {
        const kepala = grid.firstElementChild!.getBoundingClientRect();
        const catatan = grid.lastElementChild!.getBoundingClientRect();
        return { celah: catatan.top - kepala.bottom, standar: Number.parseFloat(getComputedStyle(grid).rowGap) };
      });
      expect(jarak.celah).toBeCloseTo(jarak.standar, 0);
    }
    if (tema === "terang") {
      await buktiKartu(page, page.getByRole("region", { name: "Ringkasan Faktur", exact: true }), "po-lama-kosong");
    }
  }
});

test("Galat koneksi daftar dan kartu menghasilkan satu alert dengan satu pemulihan", async ({ page }) => {
  let putus = true;
  let kartuGagal = 0;
  let daftarGagal = 0;
  const daftarFaktur = (url: URL) => url.pathname === "/rest/v1/ck_faktur";
  await page.route(rpcKartu, (route) => {
    if (!putus) return route.fulfill({ json: { ...contoh, baris: [], lebih_lama: 0 } });
    kartuGagal++;
    return route.abort("internetdisconnected");
  });
  await page.route(daftarFaktur, (route) => {
    if (!putus) return route.continue();
    daftarGagal++;
    return route.abort("internetdisconnected");
  });
  await page.goto(faktur);
  await expect.poll(() => daftarGagal > 0 && kartuGagal > 0).toBe(true);
  await expect(page.getByRole("table", { name: "Faktur Pembelian" })).not.toHaveAttribute("aria-busy", "true");
  const alert = page.getByRole("alert").and(page.locator(":not(#__next-route-announcer__)"));
  await expect(alert).toHaveCount(1);
  await expect(alert).toContainText("Koneksi");
  putus = false;
  const daftarPulih = page.waitForResponse((r) => daftarFaktur(new URL(r.url())) && r.ok());
  const kartuPulih = page.waitForResponse((r) => r.url().endsWith("/rpc/ck_po_belum_difaktur") && r.ok());
  await alert.getByRole("button", { name: "Coba lagi" }).click();
  await Promise.all([daftarPulih, kartuPulih]);
  await expect(kartuPO(page).getByText("0 PO", { exact: true })).toBeVisible();
  await expect(tombol(page, "Buat dokumen")).toBeEnabled();
  await expect(alert).toHaveCount(0);
});
