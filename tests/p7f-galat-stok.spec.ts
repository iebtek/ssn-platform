import { klikAksiBilah } from "./bilah-aksi";
import { dataFotoNotaUji } from "./p14b-nota-fixture";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { sesiUji } from "./local-auth.mjs";
import { fotoContoh, terbuangDenganFoto, unggahFotoUji } from "./p5-foto-fixture.mjs";

test.beforeEach(({ page }) => page.setDefaultTimeout(10_000));

async function contoh() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:(54321|60101|60201|60301|60401|60501|60601|60701|60801)$/.test(url))
    throw Error("Gunakan Supabase lokal.");
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p7f-" + kode, "inventory", true);
  async function call(path: string, data?: unknown) {
    const respons = await fetch(url + "/rest/v1/" + path, {
      method: data === undefined ? "GET" : "POST",
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: "Bearer " + sesi.access_token,
        "Content-Type": "application/json",
      },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    if (!respons.ok) throw Error(path + " gagal: " + (await respons.json()).message);
    return respons.json();
  }
  const rpc = (nama: string, data: unknown) => call("rpc/ck_" + nama, { data });
  async function bahan(nama: string, akhiran: string) {
    const sku = kode + akhiran;
    const id = await rpc("simpan_bahan", {
      nama, sku, satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
    });
    return { id, nama, sku };
  }
  return {
    rpc,
    bahan,
    notaUji: () => dataFotoNotaUji(sesi.access_token),
    terbuang: (data: Parameters<typeof terbuangDenganFoto>[1]) =>
      terbuangDenganFoto(Object.assign(call, { foto: (path: string) => unggahFotoUji(url, sesi, path) }), data),
  };
}

function tombol(page: Page, name: string | RegExp) {
  return page.getByRole("button", { name, exact: true });
}

async function lebarLayar(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
}

test("P7f · foto wajib hilang per barang dan rincian stok minus tetap terbaca", async ({ page }, info) => {
  const { bahan, rpc } = await contoh();
  const tepung = await bahan("[Contoh] Tepung", "T");
  const gula = await bahan("[Contoh] Gula", "G");
  // Tanggal awal yang lama membuat stok awal tersedia juga di tanggal default dokumen baru.
  await rpc("simpan_opname", {
    tanggal: "2026-01-10",
    baris: [tepung, gula].map(({ id }) => ({ item_id: id, rincian_satuan: { g: 25000 } })),
  });
  const draf = await rpc("simpan_terbuang", {
    tanggal: new Date().toISOString().slice(0, 10),
    draf: true,
    baris: [
      { item_id: tepung.id, qty: 999999, satuan: "g", alasan: "Rusak" },
      { item_id: gula.id, qty: 10, satuan: "g", alasan: "Rusak" },
    ],
  });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/central-kitchen/stok-terbuang/?id=" + draf.id);
  await tombol(page, "Ubah").click();
  const baris = (nama: string) => page.getByRole("row").filter({ hasText: nama });
  async function final() {
    await tombol(page, "Ajukan").click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Ajukan", exact: true }).click();
  }

  await final();
  const galatFoto = page.getByRole("alert").filter({ hasText: "Foto wajib" });
  await expect(galatFoto).toContainText(tepung.nama);
  await expect(galatFoto).toContainText(gula.nama);
  await baris(tepung.nama).getByLabel("Ambil/Pilih foto " + tepung.nama).setInputFiles(fotoContoh);
  await expect(galatFoto).not.toContainText(tepung.nama);
  await expect(galatFoto).toContainText(gula.nama);
  await expect(tombol(page, "Perbesar foto " + tepung.nama)).toBeVisible();
  await baris(gula.nama).getByLabel("Ambil/Pilih foto " + gula.nama).setInputFiles(fotoContoh);
  await expect(galatFoto).toHaveCount(0);
  await expect(tombol(page, "Perbesar foto " + gula.nama)).toBeVisible();
  const tinggiTepung = (await baris(tepung.nama).boundingBox())!.height;
  const tinggiGula = (await baris(gula.nama).boundingBox())!.height;

  await final();
  const ringkasan = page.getByRole("alert").filter({ hasText: "stok minus" });
  await expect(ringkasan).toContainText(tepung.nama);
  const sel = baris(tepung.nama).getByRole("cell").first();
  const rincian = sel.getByText(/^Stok /);
  await expect(rincian).toContainText("999.999");
  await lebarLayar(page);
  expect((await baris(tepung.nama).boundingBox())!.height).toBeGreaterThan(tinggiTepung);
  expect((await baris(gula.nama).boundingBox())!.height).toBe(tinggiGula);
  const posisi = await rincian.evaluate((el) => {
    const cell = el.closest("td")!;
    const nama = el.previousElementSibling!.getBoundingClientRect();
    const batas = cell.getBoundingClientRect();
    const rentang = document.createRange();
    rentang.selectNodeContents(el);
    const potongan = [...rentang.getClientRects()];
    return {
      baris: potongan.length,
      diBawahNama: potongan.every((r) => r.top >= nama.bottom - 1),
      diDalamSel: potongan.every((r) => r.left >= batas.left - 1 && r.right <= batas.right + 1 && r.bottom <= batas.bottom + 1),
    };
  });
  expect(posisi.baris).toBeGreaterThan(1);
  expect(posisi).toMatchObject({ diBawahNama: true, diDalamSel: true });

  if (process.env.P7F_GAMBAR === "1" && info.project.name === "chromium-360") {
    await sel.evaluate((el) => { el.closest<HTMLElement>('[data-slot="table-container"]')!.scrollLeft = 0; });
    await rincian.scrollIntoViewIfNeeded();
    await rincian.evaluate((el) => el.closest(".overflow-y-auto")?.scrollBy(0, 72));
    await page.screenshot({
      path: "docs/modul/produksi-ck/panduan/11-pesan-galat.jpg",
      type: "jpeg", quality: 88, scale: "css", animations: "disabled",
    });
  }
});

test("P7f · pesan stok minus saat Void Faktur dan Opname muat di layar", async ({ page }) => {
  const { bahan, rpc, terbuang, notaUji } = await contoh();
  const tepung = await bahan("[Contoh] Tepung Void", "F");
  const gula = await bahan("[Contoh] Gula Void", "O");
  const pemasok = await rpc("simpan_supplier", { nama: "[Contoh] Pemasok " + tepung.sku, telepon: "0".repeat(10) });
  const faktur = await rpc("simpan_faktur", {
    ...await notaUji(),
    tanggal: "2026-01-10", supplier_id: pemasok,
    baris: [{ bahan_id: tepung.id, satuan: "g", qty: 100, harga_satuan: 10 }],
  });
  const opname = await rpc("simpan_opname", {
    tanggal: "2026-01-10", baris: [{ item_id: gula.id, rincian_satuan: { g: 100 } }],
  });
  await terbuang({
    tanggal: "2026-01-11",
    baris: [tepung, gula].map(({ id }) => ({ item_id: id, qty: 80, satuan: "g", alasan: "Rusak" })),
  });
  await page.route((url) => url.pathname.endsWith("/ck_faktur") && !url.searchParams.has("id"),
    (route) => route.fulfill({ status: 503 }));
  for (const [menu, id, nama] of [
    ["faktur-pembelian", faktur.id, tepung.nama],
    ["stok-opname", opname.id, gula.nama],
  ]) {
    await page.goto("/central-kitchen/" + menu + "/?id=" + id);
    await klikAksiBilah(page, "Void");
    await page.getByLabel("Alasan Void").fill("[Contoh] Koreksi.");
    await tombol(page, /^Void dokumen$/i).click();
    const galat = page.getByRole("alert").filter({ hasText: "stok minus" });
    await expect(galat).toContainText(nama);
    await lebarLayar(page);
    const diLayar = await galat.evaluate((el) => {
      const kotak = el.getBoundingClientRect();
      return kotak.left >= 0 && kotak.right <= innerWidth && el.scrollWidth <= el.clientWidth;
    });
    expect(diLayar).toBe(true);
  }
});
