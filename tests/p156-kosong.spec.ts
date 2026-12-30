import { randomUUID } from "node:crypto";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji } from "./local-auth.mjs";

async function contoh() {
  const kode = randomUUID().slice(0, 8);
  const akun = await sesiUji("qa-p156-" + kode, "inventory", true);
  const api = aksesProduksi(akun.access_token);
  const nama = "[C#6] Bahan " + kode;
  const bahan = await api.rpc<string>("ck_simpan_bahan", {
    nama, sku: "P156-" + kode, satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
  });
  const opname = await api.rpc<{ id: string; nomor: string }>("ck_simpan_opname", {
    tanggal: hariProduksi, baris: [{ item_id: bahan, rincian_satuan: { g: 100 } }],
  });
  const terbuang = await api.rpc<{ id: string; nomor: string }>("ck_simpan_terbuang", {
    tanggal: hariProduksi, draf: true, baris: [{ item_id: bahan, satuan: "g", qty: 5, alasan: "Rusak" }],
  });
  return { nama, opname, terbuang };
}

// Cari kata tanpa hasil, lalu pulihkan lewat tombol di keadaan kosong.
async function cekTanpaHasil(nama: string, page: Page, wadah: Page | Locator, isian: Locator, hasil: Locator) {
  await expect(hasil).toBeVisible();
  await isian.fill("p156-tanpa-hasil");
  const pesan = wadah.getByText("Tidak ada hasil yang cocok", { exact: true });
  await expect(pesan).toBeVisible();
  // Ke tengah layar, supaya tidak tertutup bilah aksi bawah.
  await pesan.evaluate((elemen) => elemen.scrollIntoView({ block: "center" }));
  const kotak = (await pesan.boundingBox())!;
  expect(kotak.x).toBeGreaterThanOrEqual(0);
  expect(kotak.x + kotak.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(kotak.width).toBeGreaterThan(150);
  if (process.env.P156_BUKTI && test.info().project.name.startsWith("chromium")) {
    await page.screenshot({ path: `${process.env.P156_BUKTI}/${nama}-${page.viewportSize()!.width}.png`, animations: "disabled" });
  }
  const tombol = wadah.getByRole("button", { name: "Hapus pencarian dan filter", exact: true });
  const kotakTombol = (await tombol.boundingBox())!;
  expect(kotakTombol.height).toBeLessThanOrEqual(48);
  expect(kotakTombol.width).toBeGreaterThan(kotakTombol.height);
  const barisTeks = await tombol.evaluate((elemen) => {
    const range = document.createRange();
    const atas = new Set<number>();
    for (const node of elemen.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        if (rect.width > 0 && rect.height > 0) atas.add(Math.round(rect.top));
      }
    }
    return atas.size;
  });
  expect(barisTeks).toBe(1);
  await tombol.click();
  await expect(isian).toHaveValue("");
  await expect(pesan).toHaveCount(0);
  await expect(hasil).toBeVisible();
}

test("P156 · daftar dan Inventori Stok tanpa hasil bisa dipulihkan", async ({ page }) => {
  const uji = await contoh();
  for (const [jenis, dok] of [["opname", uji.opname], ["terbuang", uji.terbuang]] as const) {
    await page.goto("/central-kitchen/stok-" + jenis + "/");
    await cekTanpaHasil("daftar-" + jenis, page, page, page.getByRole("textbox", { name: "Cari nomor atau barang" }),
      page.getByRole("table", { name: /^Nomor/ }).getByText(dok.nomor, { exact: true }));
  }
  await page.goto("/central-kitchen/inventori-stok/");
  await cekTanpaHasil("inventori", page, page, page.getByRole("textbox", { name: "Cari barang", exact: true }),
    page.getByRole("table", { name: "Inventori Stok" }).locator("tbody tr").first());
});

test("P156 · rincian dan pemilih barang tanpa hasil bisa dipulihkan", async ({ page }) => {
  const uji = await contoh();
  const cari = page.getByRole("textbox", { name: "Cari barang", exact: true });
  await page.goto("/central-kitchen/stok-opname/?id=" + uji.opname.id);
  await cekTanpaHasil("rincian-opname", page, page, cari, page.locator("[data-opname-barang]").first());
  await page.goto("/central-kitchen/stok-terbuang/?id=" + uji.terbuang.id);
  await cekTanpaHasil("rincian-terbuang", page, page, cari, page.getByLabel("Jumlah " + uji.nama));
  await page.getByRole("button", { name: "Ubah", exact: true }).click();
  await page.getByRole("button", { name: "Atur Barang", exact: true }).click();
  const pemilih = page.getByRole("dialog", { name: "Atur Barang" });
  await cekTanpaHasil("pemilih", page, pemilih, pemilih.getByRole("searchbox", { name: "Cari nama atau SKU" }),
    pemilih.locator("tbody tr").first());
});
