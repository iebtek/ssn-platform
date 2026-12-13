import { periksaTabelKartuHP } from "./p35-tabel-kartu";
import { buktiKartu, cekTabelKartu } from "./p22c-bukti";
import { expect, test, type Locator } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

test("Ringkasan Faktur memakai tabel, aksi dan catatan yang sama", async ({ page }, info) => {
  const saatIni = new Date();
  const tanggal = saatIni.toISOString().slice(0, 10);
  const nomor = "FP-CONTOH-001";
  const beda = "Harga bahan pada nota berbeda dan jumlah diterima perlu diperiksa kembali sebelum disetujui.";
  const lama = new Date(saatIni.getTime() - 4 * 86400000).toISOString();
  let faktur = [{
    id: "faktur-contoh", nomor, tanggal, dibuat_pada: saatIni.toISOString(), status: "Diterima",
    status_bayar: "perlu_cek", total: 12000, supplier_id: "supplier-contoh", ringkasan_cek: beda, selisih_cek: 5000,
  }, {
    id: "faktur-lama", nomor: "FP-CONTOH-002", tanggal, dibuat_pada: lama, status: "Diterima",
    status_bayar: "perlu_cek", total: 9000, supplier_id: "supplier-contoh", ringkasan_cek: "Harga bahan berbeda", selisih_cek: 1000,
  }];
  await page.route((url) => url.pathname.endsWith("/rest/v1/ck_faktur"), (route) => route.fulfill({ json: faktur }));
  await page.route("**/rest/v1/rpc/ck_po_belum_difaktur", (route) => route.fulfill({ json: { tanggal, lebih_lama: 2,
    baris: [{ id: "po-contoh", nomor: "PO-CONTOH-001", supplier: "Supplier Contoh", tanggal, umur: 8,
      barang_diterima: 0, barang_total: 2, status: "Menunggu", draf_faktur_id: null }],
  } }));
  await page.goto("/central-kitchen/faktur-pembelian/");
  const kartu = page.getByRole("region", { name: "Ringkasan Faktur", exact: true });
  const folder = process.env.P22B_BUKTI;
  async function bukti(nama: string, bagian: Locator = kartu) {
    if (!folder || !info.project.name.startsWith("chromium")) return;
    await mkdir(folder, { recursive: true });
    await bagian.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + ".png", animations: "disabled", style: "[data-sonner-toaster] { visibility: hidden }" });
  }
  const lipat = kartu.getByRole("button", { name: "Buka atau tutup PO belum difakturkan" });
  await expect(lipat).toHaveAttribute("aria-expanded", "false");
  await expect(kartu.getByText(/PO lebih dari 10 hari/)).toHaveCount(0);
  await expect.poll(() => kartu.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain("linear-gradient");
  await buktiKartu(page, kartu, "faktur-tutup");
  await bukti("faktur-tutup");
  await lipat.click();
  await expect(kartu.getByRole("link", { name: "Buat faktur" })).toHaveAttribute("href", /\?po=po-contoh$/);
  await expect(kartu.getByText(/PO lebih dari 10 hari/)).toBeVisible();
  const catatan = kartu.getByText(/PO lebih dari 10 hari/);
  const tautanCatatan = catatan.getByRole("link").locator("..");
  await expect(tautanCatatan).toContainText(/^· /);
  await expect(tautanCatatan).toHaveCSS("white-space", "nowrap");
  expect(await tautanCatatan.evaluate((el) => el.getBoundingClientRect().left -
    el.parentElement!.getBoundingClientRect().left)).toBeGreaterThan(1);
  if (page.viewportSize()!.width === 360) {
    await expect(kartu.getByRole("link", { name: "Buat faktur" })
      .locator(":scope > svg")).toHaveClass(/lucide-receipt/);
  }
  await periksaTabelKartuHP(page, kartu.getByRole("table", { name: "PO belum difakturkan" }), "faktur-po", true);
  await buktiKartu(page, kartu, "faktur-po");
  await bukti("faktur-buka");
  const posisiBilah = () => kartu.getByRole("tabpanel").getByRole("img").boundingBox();
  const posisiPO = await posisiBilah();
  const keteranganPO = kartu.getByText("10 hari terakhir", { exact: true });
  const fontPO = await keteranganPO.evaluate((el) => getComputedStyle(el).fontSize);
  const tinggiBaris = () => kartu.getByRole("tabpanel").getByRole("table").locator("tbody tr")
    .evaluateAll((rows) => rows.map((row) => row.getBoundingClientRect().height));
  const barisPO = page.viewportSize()!.width === 1280 ? await tinggiBaris() : [];
  if (page.viewportSize()!.width === 1280) {
    const judul = await kartu.getByRole("tabpanel").getByText("PO belum difakturkan", { exact: true }).boundingBox();
    const keterangan = await keteranganPO.boundingBox();
    expect(Math.abs(judul!.y - keterangan!.y)).toBeLessThan(4);
  }
  const tabCek = kartu.getByRole("tab", { name: /Cek harga/i });
  await tabCek.click();
  const lipatCek = kartu.getByRole("button", { name: "Buka atau tutup Perlu cek harga", exact: true });
  await expect(lipatCek).toHaveAttribute("aria-expanded", "false");
  await lipatCek.click();
  const aksi = kartu.getByRole("link", { name: "Cek harga " + nomor });
  await expect(aksi).toHaveAttribute("href", /\?cek=faktur-contoh$/);
  const posisiCek = await posisiBilah();
  await expect(kartu.getByText("harga atau jumlah nota beda", { exact: true })).toHaveCSS("font-size", fontPO);
  expect(Math.abs(posisiCek!.x - posisiPO!.x)).toBeLessThanOrEqual(1);
  const panel = kartu.getByRole("tabpanel");
  const rincian = panel.getByRole("table");
  await expect(rincian.getByText("4 hari", { exact: true }).locator("svg.lucide-triangle-alert")).toBeVisible();
  await expect(rincian.getByText("hari ini", { exact: true }).locator("svg.lucide-clock")).toBeVisible();
  if (page.viewportSize()!.width === 1280) {
    expect(barisPO).toEqual([40]);
    expect(await tinggiBaris()).toEqual([barisPO[0], barisPO[0]]);
    await cekTabelKartu(rincian);
    await expect(rincian.getByTitle(beda, { exact: true })).toHaveText(beda);
    expect(Math.abs(posisiCek!.y - posisiPO!.y)).toBeLessThanOrEqual(1);
    const subjudul = await kartu.getByText("harga atau jumlah nota beda", { exact: true }).boundingBox();
    expect(subjudul!.x + subjudul!.width).toBeLessThanOrEqual(posisiCek!.x);
  }
  if (page.viewportSize()!.width === 360) {
    expect((await aksi.boundingBox())!.height).toBeGreaterThanOrEqual(36);
    await expect(aksi.locator(":scope > svg")).toHaveClass(/lucide-eye/);
    const teks = rincian.getByRole("row").filter({ hasText: nomor }).getByTitle(beda, { exact: true });
    await expect(teks).toBeVisible();
    expect(await teks.evaluate((el) => {
      const gaya = getComputedStyle(el);
      return gaya.whiteSpace === "nowrap" && gaya.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth;
    })).toBe(true);
  }
  await periksaTabelKartuHP(page, rincian, "faktur-cek");
  await buktiKartu(page, kartu, "faktur-cek");
  await bukti("faktur-cek");
  if (page.viewportSize()!.width === 1280) {
    await page.evaluate(() => { document.documentElement.style.zoom = "1.25"; });
    const periksaKepala = async (judul: string, keterangan: string) => {
      const bilah = await posisiBilah();
      for (const teks of [judul, keterangan]) {
        const posisi = await panel.getByText(teks, { exact: true }).filter({ visible: true }).boundingBox();
        expect(posisi!.x + posisi!.width).toBeLessThanOrEqual(bilah!.x);
      }
      return bilah!;
    };
    const cek = await periksaKepala("Perlu cek harga", "harga atau jumlah nota beda");
    const tabPO = kartu.getByRole("tab", { name: /PO belum difakturkan/ });
    await tabPO.click();
    const po = await periksaKepala("PO belum difakturkan", "10 hari terakhir");
    expect(Math.abs(cek.x - po.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(cek.y - po.y)).toBeLessThanOrEqual(1);
    await tabCek.click();
    await page.evaluate(() => { document.documentElement.style.zoom = ""; });
  }
  faktur = [];
  const baca = page.waitForResponse((r) => r.url().includes("/rest/v1/ck_faktur?") && r.ok());
  await page.reload();
  await baca;
  await expect(tabCek).toHaveAttribute("aria-selected", "true");
  await expect(kartu.getByText("0 Faktur", { exact: true })).toBeVisible();
  await expect(kartu.getByRole("button", { name: "Buka atau tutup Perlu cek harga" })).toHaveCount(0);
});
