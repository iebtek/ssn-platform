import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { terbuangDenganFoto, unggahFotoUji } from "./p5-foto-fixture.mjs";

const ck = "/central-kitchen/";
const stok = ck + "daftar-stok/";
const opname = ck + "stok-opname/";
const terbuang = ck + "stok-terbuang/";

async function siapkan() {
  const kode = randomUUID().slice(0, 8);
  const akun = await sesiUji("qa-alur-stok-" + kode, "inventory", true);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  async function request(path: string, body?: unknown) {
    const r = await fetch(url + "/rest/v1/" + path, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: "Bearer " + akun.access_token,
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.message, { cause: data });
    return data;
  }
  const call = Object.assign(request, { foto: (path: string) => unggahFotoUji(url, akun, path) });
  return { kode, akun, call, rpc: (nama: string, data: unknown) => call("rpc/ck_" + nama, { data }) };
}

test("Alur CK · Faktur, Opname dan Terbuang bertemu di Daftar Stok", async ({ browser, baseURL, viewport, isMobile, hasTouch }) => {
  const { kode, akun, call, rpc } = await siapkan();
  const nama = "[C#3] Tepung " + kode;
  const buatBahan = (nama: string, sku: string) => rpc("simpan_bahan", {
    nama, sku, monitor: true, min_stok: 28000,
    satuan: [
      { satuan: "g", konversi_ke_dasar: 1 },
      { satuan: "kg", konversi_ke_dasar: 1000 },
      { satuan: "sak", konversi_ke_dasar: 25000 },
    ],
  });
  const id = await buatBahan(nama, kode);
  const kosong = await buatBahan("[C#3] Kosong " + kode, kode + "-K");
  const supplier = await rpc("simpan_supplier", { nama: "[C#3] Pemasok " + kode, telepon: "uJi" });
  const hitung = (tanggal: string, g: number) => rpc("simpan_opname", {
    tanggal, baris: [{ item_id: id, rincian_satuan: { g } }],
  });
  const rekap = async (mulai: string, akhir: string) =>
    (await call("rpc/ck_rekap_stok?item_id=eq." + id, { mulai, akhir }))[0];
  const context = await browser.newContext({ baseURL, viewport, isMobile, hasTouch, storageState: storageUji(akun) });
  try {
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date("2026-11-27T05:00:00Z"));
    const tombol = (name: string) => page.getByRole("button", { name, exact: true });
    const row = () => page.getByRole("row").filter({ hasText: nama });

    const awal = await rpc("simpan_opname", {
      tanggal: "2026-10-31",
      baris: [
        { item_id: id, rincian_satuan: { sak: 1, kg: 2, g: 3 } },
        { item_id: kosong, rincian_satuan: { g: null } },
      ],
    });
    const barisAwal = await call("ck_stok_opname_baris?opname_id=eq." + awal.id);
    expect(barisAwal).toEqual(expect.arrayContaining([
      expect.objectContaining({ item_id: id, stok_fisik: 27003, rincian_satuan: { sak: 1, kg: 2, g: 3 } }),
      expect.objectContaining({ item_id: kosong, stok_fisik: null, rincian_satuan: { g: null } }),
    ]));
    const permintaanSatuan = page.waitForRequest((r) =>
      new URL(r.url()).pathname === "/rest/v1/ck_bahan_satuan");
    await page.goto(opname + "?id=" + awal.id);
    const kolomSatuan = new URL((await permintaanSatuan).url()).searchParams.get("select")?.split(",");
    expect(kolomSatuan).toContain("konversi_ke_dasar");
    expect(kolomSatuan).not.toContain("harga_beli");
    for (const [satuan, nilai] of Object.entries({ sak: "1", kg: "2", g: "3" }))
      await expect(page.getByLabel(satuan + " · " + nama, { exact: true })).toHaveValue(nilai);
    await expect(page.getByLabel("g · [C#3] Kosong " + kode, { exact: true })).toHaveValue("—");

    const fisik = await hitung("2026-11-10", 26993);
    const faktur = await rpc("simpan_faktur", {
      tanggal: "2026-11-09", supplier_id: supplier,
      baris: [{ bahan_id: id, satuan: "g", qty: 20, harga_satuan: 12 }],
    });
    expect(await rekap("2026-11-09", "2026-11-10")).toMatchObject({
      masuk: 20, selisih_hitung: -10, telat_input: -20, selisih_opname: -30, saldo_akhir: 26993,
    });
    await page.goto(opname + "?id=" + fisik.id);
    for (const angka of ["−10 g", "−20 g", "−30 g"])
      await expect(row().getByRole("cell", { name: angka, exact: true })).toBeVisible();
    await hitung("2026-11-11", 26998);
    await hitung("2026-11-12", 26995);
    expect(await rekap("2026-11-11", "2026-11-12")).toMatchObject({ selisih_hitung: 2 });

    const rincian = (qty: number) => [{ item_id: id, satuan: "g", qty, alasan: "Rusak" }];
    const data = { tanggal: "2026-11-14", baris: rincian(120) };
    const draf = await rpc("simpan_terbuang", { ...data, draf: true });
    expect(draf.status).toBe("Draf");
    await expect(rpc("simpan_terbuang", { ...data, id: draf.id })).rejects.toMatchObject({
      message: "FOTO_TERBUANG_WAJIB", cause: expect.objectContaining({ details: expect.stringContaining(nama) }),
    });
    await page.goto(terbuang + "?id=" + draf.id);
    await tombol("Simpan Final").click();
    await tombol("Ya, simpan").click();
    await expect(page.getByRole("alert").filter({ hasText: "Foto wajib" })).toContainText(nama);

    const buang = await terbuangDenganFoto(call, data);
    for (const percobaan of [
      { tanggal: "2026-11-14", baris: rincian(27000) },
      { tanggal: "2026-11-13", baris: rincian(26900) },
    ]) {
      await expect(terbuangDenganFoto(call, percobaan)).rejects.toMatchObject({
        message: "STOK_MINUS", cause: expect.objectContaining({ details: expect.stringContaining(id) }),
      });
    }

    async function bukaDaftar() {
      await page.goto(stok);
      await page.getByLabel("Cari barang").fill(nama);
      await tombol("Kolom").click();
      await tombol("Tampilkan semua").click();
      await page.keyboard.press("Escape");
    }
    const saldo = await rekap("2026-11-01", "2026-11-30");
    expect(saldo).toMatchObject({
      awal: 27003, masuk: 20, keluar: 120, selisih_hitung: -8,
      telat_input: -20, selisih_opname: -28, saldo_akhir: 26875,
    });
    expect(saldo.saldo_akhir).toBe(saldo.awal + saldo.masuk - saldo.keluar + saldo.selisih_opname);
    await bukaDaftar();
    await expect(row().getByRole("cell")).toHaveText([
      nama, "Bahan", "—", "g", "28.000", "27.003", "20", "20", "0",
      "120", "0", "120", "0", "−28", "−8", "−20", "26.875", "Menipis", "",
    ]);
    await tombol("Lihat stok " + nama).click();
    await expect(page.getByText("Stok Sekarang · 26.875 g", { exact: true })).toBeVisible();
    await expect(page.getByText("Harga Modal Rata-rata · Rp300.000/sak · Rp12.000/kg · Rp12/g", { exact: true })).toBeVisible();
    const pergerakan = page.getByRole("table", { name: /Stok Setelah/ });
    await expect(pergerakan.getByRole("row").filter({ hasText: buang.nomor })).toContainText("26.875");
    for (const [dok, tujuan] of [[faktur, ck + "faktur-pembelian/"], [fisik, opname], [buang, terbuang]]) {
      const link = pergerakan.getByRole("link", { name: "Buka " + dok.nomor }).first();
      await expect(link).toHaveAttribute("href", tujuan + "?id=" + dok.id + "&stok=" + id);
      await link.click();
      await expect(page.getByRole("link", { name: "Kembali ke Detail Stok" })).toBeVisible();
      // Detail Stok mengambil kartu barang lagi setelah kembali dari dokumen.
      const kembali = page.getByRole("link", { name: "Kembali ke Detail Stok" });
      await expect(kembali).toHaveAttribute("href", stok + "?stok=" + id);
      const [kartu] = await Promise.all([
        page.waitForResponse((respons) => {
          const url = new URL(respons.url());
          return url.pathname === "/rest/v1/ck_kartu_stok" && url.searchParams.get("item_id") === "eq." + id;
        }),
        kembali.click(),
      ]);
      expect(kartu.ok()).toBe(true);
      await expect(page).toHaveURL(stok + "?stok=" + id);
      await expect(page.getByRole("heading", { name: "Pergerakan Stok", exact: true })).toBeVisible();
    }
    await page.goto(terbuang + "?id=" + buang.id);
    await tombol("Void").click();
    await page.getByLabel("Alasan Void").fill("Koreksi uji");
    await tombol("Void dokumen").click();
    await expect(page.getByRole("status").filter({ hasText: "dibatalkan" })).toBeVisible();
    expect(await rekap("2026-11-01", "2026-11-30")).toMatchObject({ masuk: 20, keluar: 0, saldo_akhir: 26995 });
    await bukaDaftar();
    await expect(row().getByRole("cell").nth(11)).toHaveText("0");
    await expect(row().getByRole("cell").nth(7)).toHaveText("20");

    await page.route(/\/rest\/v1\/rpc\/ck_rekap_stok(?:\?|$)/, async (route) => {
      const response = await route.fetch();
      const rows = await response.json();
      await route.fulfill({
        response,
        json: rows.map((r: { item_id: string }) => r.item_id === id ? { ...r, saldo_akhir: -1 } : r),
      });
    });
    await page.reload();
    await page.getByLabel("Cari barang").fill(nama);
    await expect(row().getByRole("cell", { name: "Minus", exact: true })).toBeVisible();
    await expect(page.getByText(/\d+ stok minus/)).toBeVisible();
  } finally {
    await context.close();
  }
});
