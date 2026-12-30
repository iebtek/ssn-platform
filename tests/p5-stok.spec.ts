import { buktiPopupCK } from "./p181-c-bukti";
import { klikAksiBilah, periksaAksiBilah } from "./bilah-aksi";
import { dataFotoNotaUji } from "./p14b-nota-fixture";
import { bukaDetailStok, bukaDokumenStok, cariBarang, cariBarangStok, kembaliKeDetailStok } from "./inventori-stok-fixture";
import { pilihTanggal } from "./pilih-tanggal";
import { randomUUID } from "node:crypto";
import { fotoContoh, setujuiTerbuangUji, terbuangDenganFoto, unggahFotoUji } from "./p5-foto-fixture.mjs";
import AxeBuilder from "@axe-core/playwright";
import { tanpaPengecualianSnara } from "./audit-aksesibilitas";
import { expect, test } from "@playwright/test";
import { sesiUji } from "./local-auth.mjs";

async function api(peran: "inventory" | "hrd", kode: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:(54321|60101|60201|60301|60401|60501|60601|60701|60801)$/.test(url))
    throw Error("QA P5 memakai Supabase lokal.");
  const sesi = await sesiUji("qa-p5-" + kode, peran, true);
  async function baca(path: string, body?: unknown) {
    const r = await fetch(url + "/rest/v1/" + path, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: "Bearer " + sesi.access_token,
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!r.ok)
      throw Error(
        "Gagal " + path.split("?")[0] + " · " + (await r.json()).message,
      );
    return r.json();
  }
  return Object.assign(baca, { foto: (path: string) => unggahFotoUji(url, sesi, path), notaUji: () => dataFotoNotaUji(sesi.access_token) });
}
test("P5 · alur stok", async ({ page }) => {
  page.setDefaultTimeout(10000);
  const kode = randomUUID().slice(0, 8),
    nama = "[C#3] Tepung " + kode;
  const call = await api("inventory", kode),
    rpc = (nama: string, data: unknown) => call("rpc/ck_" + nama, { data });
  await rpc("simpan_bahan", {
    nama: "[C#3] Pembanding " + kode,
    sku: kode + "X",
    kategori_baru: "Pembanding " + kode,
    satuan: [{ satuan: "g", sku: kode + "XG", konversi_ke_dasar: 1 }],
  });
  const bahan = await rpc("simpan_bahan", {
    nama,
    sku: kode,
    kategori_baru: "Target " + kode,
    monitor: true,
    min_stok: 28000,
    satuan: [
      { satuan: "g", sku: kode + "G", konversi_ke_dasar: 1 },
      { satuan: "kg", sku: kode + "K", konversi_ke_dasar: 1000 },
      { satuan: "sak", sku: kode + "S", konversi_ke_dasar: 25000 },
    ],
  });
  const supplier = await rpc("simpan_supplier", {
    nama: "[C#3] Pemasok " + kode,
    telepon: "0".repeat(10),
  });
  const tombol = (name: string) =>
    page.getByRole("button", { name, exact: true });
  async function qa() {
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(page.viewportSize()!.width);
    await page.evaluate(async () => {
      await Promise.allSettled(
        document
          .getAnimations()
          .filter(
            (a) => a.effect?.getComputedTiming().iterations !== Infinity,
          )
          .map((a) => a.finished),
      );
    });
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(
      (await tanpaPengecualianSnara(page, violations)).map((v) => [
        v.id,
        v.nodes.map((node) => [node.target, node.html, node.failureSummary]),
      ]),
    ).toEqual([]);
  }
  async function buat(slug: string, tgl: string) {
    await page.goto("/central-kitchen/" + slug + "/");
    await expect(tombol("Buat dokumen")).toBeEnabled();
    await qa();
    await tombol("Buat dokumen").click();
    await pilihTanggal(page, tgl);
    await tombol("Atur Barang").click();
    const dialog = page.getByRole("dialog");
    await cariBarang(dialog.getByLabel("Cari nama atau SKU"), nama);
    if (slug === "stok-opname") {
      await expect(tombol("Pilih semua bahan")).toHaveCount(0);
      await expect(dialog.getByRole("checkbox", { name: "Pilih semua hasil" })).toHaveCount(0);
      await expect(dialog.getByRole("columnheader", { name: "Pilih" })).toBeVisible();
      const checkbox = dialog.getByRole("checkbox", { name: new RegExp(kode) });
      const kategoriBarang = await checkbox.locator("xpath=ancestor::tr").getByRole("cell").nth(2).innerText();
      const filterKategori = dialog.getByRole("button", { name: /^Filter Kategori/ });
      await filterKategori.click();
      const kategoriPilihan = (await page.getByRole("option").allTextContents())
        .map((nilai) => nilai.trim()).find((nilai) => nilai && nilai !== kategoriBarang);
      if (!kategoriPilihan) throw new Error("Fixture P5 membutuhkan sedikitnya dua kategori bahan.");
      await page.getByRole("option", { name: kategoriPilihan, exact: true }).click();
      await page.keyboard.press("Escape");
      await expect(checkbox).toHaveCount(0);
      await dialog.getByRole("button", { name: "Hapus pencarian dan filter", exact: true }).click();
      await expect(dialog.getByLabel("Cari nama atau SKU")).toHaveValue("");
      await dialog.getByLabel("Cari nama atau SKU").fill(nama);
      await expect(checkbox).toBeVisible();
      await dialog.getByRole("checkbox", { name: new RegExp(kode) }).check();
      await expect(
        dialog.getByRole("checkbox", { name: new RegExp(kode) }),
      ).toBeChecked();
      await buktiPopupCK(dialog, "stok-opname");
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await tombol("Atur Barang").click();
      await cariBarang(dialog.getByLabel("Cari nama atau SKU"), nama);
    }
    await dialog.getByRole("checkbox", { name: new RegExp(kode) }).check();
    await dialog.getByRole("button", { name: "Terapkan (1)", exact: true }).click();
  }
  async function muatDetailOpname(id: string, navigasi: () => Promise<unknown>) {
    const [baris] = await Promise.all([
      page.waitForResponse((respons) => {
        const url = new URL(respons.url());
        return url.pathname === "/rest/v1/ck_stok_opname_baris" && url.searchParams.get("opname_id") === "eq." + id;
      }, { timeout: 20_000 }),
      navigasi(),
    ]);
    expect(baris.ok()).toBe(true);
    const barangTampil = page.locator("[data-opname-barang]").filter({ hasText: nama, visible: true });
    await expect(barangTampil).toBeVisible({ timeout: 20_000 });
  }
  async function final(terbuang = false) {
    await tombol(terbuang ? "Ajukan" : "Simpan Final").click();
    const popup = page.getByRole("alertdialog");
    await popup.getByRole("button", { name: terbuang ? "Ajukan" : "Ya, simpan", exact: true }).click();
    await expect(popup).toBeHidden();
  }
  await buat("stok-opname", "2026-10-01");
  await tombol("Simpan Draf").click();
  await expect(
    page.getByRole("status").filter({ hasText: "tersimpan sebagai draf" }),
  ).toBeVisible();
  await expect(page.getByLabel("g · " + nama, { exact: true })).toHaveValue("—");
  const ringkasan = page.getByRole("region", { name: "Ringkasan" });
  await expect(ringkasan.locator("button[data-aksi]")).toHaveText([
    "Hapus", "Ubah", "Simpan Final",
  ]);
  const nomorDraf = await page.getByLabel("Nomor dokumen").inputValue();
  await page.getByRole("link", { name: "Kembali ke Stok Opname" }).click();
  await page.getByLabel("Cari nomor atau barang", { exact: true }).fill(nomorDraf);
  await tombol("Aksi " + nomorDraf).click();
  await page.getByRole("menuitem", { name: "Simpan Final" }).click();
  await tombol("Ya, simpan").click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Belum ada stok fisik" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/central-kitchen\/stok-opname\/$/);
  await tombol("Aksi " + nomorDraf).click();
  await page.getByRole("menuitem", { name: "Ubah", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Belum ada stok fisik" }),
  ).toHaveCount(0);
  await page.getByLabel("g", { exact: true }).fill("3");
  await expect(page.getByText("= 3 g", { exact: true })).toHaveCount(0);
  for (const [s, v] of [
    ["sak", "1"],
    ["kg", "2"],
    ["g", "3"],
  ])
    await page.getByLabel(s, { exact: true }).fill(v);
  const tabelOpname = page.getByRole("table", { name: "Rincian Barang", exact: true });
  const fisikOpname = tabelOpname.locator(".opname-fisik").filter({ visible: true });
  await expect(fisikOpname).toHaveText(/^(?:= )?27,003 kg$/);
  await page
    .getByLabel("Catatan", { exact: true })
    .fill("Hitung ulang rak uji");
  await qa();
  await tombol("Simpan Draf").click();
  await expect(tombol("Ubah")).toBeEnabled();
  await expect(
    page.getByLabel("Catatan", { exact: true }),
  ).toHaveValue("Hitung ulang rak uji");
  const idDraf = new URL(page.url()).searchParams.get("id");
  if (!idDraf) throw new Error("Draf Stok Opname tidak memiliki ID setelah disimpan.");
  await muatDetailOpname(idDraf, () => page.reload());
  await expect(page.getByLabel("Tanggal", { exact: true })).toBeDisabled();
  await expect(page.getByLabel("Nomor dokumen")).toBeDisabled();
  await expect(page.getByLabel("Catatan", { exact: true })).toBeDisabled();
  await expect(page.getByLabel("sak · " + nama, { exact: true })).toBeDisabled();
  await expect(page.getByLabel("sak · " + nama, { exact: true })).toHaveValue("1");
  await final();
  await periksaAksiBilah(page, "Void", (item) => expect(item).toBeVisible());
  await expect(
    page.getByText("Tersimpan", { exact: true }).first(),
  ).toBeVisible();
  const idAwal = new URL(page.url()).searchParams.get("id");
  expect(idAwal).toBeTruthy();
  await expect(page.getByRole("table")).toContainText("Awal · 27.003 g");
  const hitung = (tanggal: string, g: number) =>
    rpc("simpan_opname", {
      tanggal,
      baris: [{ item_id: bahan, rincian_satuan: { g } }],
    });
  const kedua = await hitung("2026-10-12", 26993);
  const faktur = await rpc("simpan_faktur", {
    ...await call.notaUji(),
    tanggal: "2026-10-11",
    supplier_id: supplier,
    baris: [{ bahan_id: bahan, satuan: "g", qty: 20, harga_satuan: 12 }],
  });
  await muatDetailOpname(kedua.id, () => page.goto("/central-kitchen/stok-opname/?id=" + kedua.id));
  const row = page.locator("[data-opname-barang]").filter({ hasText: nama });
  for (const v of ["−10 g", "−20 g", "−30 g"])
    await expect(
      row.getByText(v, { exact: true }).filter({ visible: true }),
    ).toBeVisible();
  await qa();
  await hitung("2026-11-01", 26998);
  await hitung("2026-11-02", 26995);
  const periode = async (mulai: string, akhir: string) =>
    (await call("rpc/ck_rekap_stok?item_id=eq." + bahan, { mulai, akhir }))[0];
  expect(await periode("2026-11-01", "2026-11-02")).toMatchObject({
    selisih_hitung: 2,
  });
  await buat("stok-terbuang", "2026-11-03");
  await page
    .getByLabel("Jumlah", { exact: true })
    .pressSequentially("111213,5");
  await expect(page.getByLabel("Jumlah", { exact: true })).toHaveValue(
    "111.213,5",
  );
  await page.getByLabel("Jumlah", { exact: true }).fill("30000");
  await expect(page.getByLabel("Jumlah", { exact: true })).toHaveValue(
    "30.000",
  );
  await page.getByRole("combobox", { name: "Alasan" }).click();
  await page.getByRole("option", { name: "Rusak" }).click();
  await expect(page.getByLabel("Jumlah dasar")).toHaveCount(0);
  await page.getByRole("combobox", { name: "Satuan" }).click();
  await page.getByRole("option", { name: "kg", exact: true }).click();
  await page.getByLabel("Jumlah", { exact: true }).fill("30");
  await expect(page.getByLabel("Jumlah dasar")).toHaveText("= 30.000 g");
  await final(true);
  await expect(page.getByRole("alert").filter({ hasText: "Foto wajib" })).toContainText(nama);
  await page.getByLabel("Ambil/Pilih foto " + nama).setInputFiles(fotoContoh);
  await expect(tombol("Perbesar foto " + nama)).toBeVisible();
  await qa();
  await final(true);
  await expect(
    page.getByRole("alert").filter({ hasText: "stok minus" }),
  ).toContainText(nama);
  await expect(
    page.getByRole("alert").filter({ hasText: "stok minus" }),
  ).toContainText("30.000");
  await page.getByRole("link", { name: "Kembali ke Detail Stok Terbuang" }).click();
  await expect(tombol("Perbesar foto " + nama)).toBeVisible();
  await tombol("Ubah").click();
  await page.getByLabel("Ganti foto " + nama).setInputFiles(fotoContoh);
  await tombol("Simpan Draf").click();
  await tombol("Ubah").click();
  await page.getByRole("combobox", { name: "Satuan" }).click();
  await page.getByRole("option", { name: "g", exact: true }).click();
  await page.getByLabel("Jumlah", { exact: true }).fill("120");
  const [terbuangMuat] = await Promise.all([
    page.waitForResponse((respons) =>
      respons.request().method() === "GET" &&
      new URL(respons.url()).pathname === "/rest/v1/ck_stok_terbuang",
    ),
    final(true),
  ]);
  expect(terbuangMuat.ok()).toBe(true);
  await expect(page.getByRole("status").filter({ hasText: "diajukan." })).toBeVisible();
  expect(await periode("2026-11-03", "2026-11-03")).toMatchObject({ keluar: 0, saldo_akhir: 26995 });
  await setujuiTerbuangUji(new URL(page.url()).searchParams.get("id")!);
  await page.reload();
  await periksaAksiBilah(page, "Void", (item) => expect(item).toBeEnabled());
  const waste = page.url();
  await page.goto(waste);
  await expect(page.getByLabel("Jumlah " + nama)).toHaveValue("120");
  const perbesar = tombol("Perbesar foto " + nama);
  await expect(perbesar).toBeEnabled();
  await perbesar.locator("img").evaluate((foto: HTMLImageElement) => foto.decode());
  await perbesar.scrollIntoViewIfNeeded();
  await perbesar.click();
  const fotoDialog = page.getByRole("dialog", { name: "Foto " + nama });
  const img = fotoDialog.getByRole("img", { name: "Foto " + nama });
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(1280);
  await page.keyboard.press("Escape");
  await expect(fotoDialog).toBeHidden();
  await expect(page.getByLabel("Alasan " + nama)).toBeDisabled();
  await expect(page.getByLabel("Alasan " + nama)).toHaveValue("Rusak");
  await qa();
  expect(await periode("2026-11-03", "2026-11-03")).toMatchObject({
    keluar: 120,
    saldo_akhir: 26875,
  });
  await klikAksiBilah(page, "Void");
  await expect(tombol("Void dokumen")).toBeDisabled();
  await page.getByLabel("Alasan Void").fill("Koreksi uji");
  await tombol("Void dokumen").click();
  await expect(page.getByText("Koreksi uji", { exact: false })).toBeVisible({
    timeout: 15000,
  });
  await expect(perbesar).toBeVisible();
  const nomorVoid = await page.getByLabel("Nomor dokumen").inputValue();
  await expect(ringkasan.getByRole("button")).toHaveCount(0);
  expect(await periode("2026-11-03", "2026-11-03")).toMatchObject({
    keluar: 0,
    masuk: 0,
    saldo_akhir: 26995,
  });
  // Batasi daftar uji ke dokumen ini agar draf pengujian lain tidak mengubah bentuk aksi.
  const daftarTerbuang = "**/rest/v1/ck_stok_terbuang?*";
  await page.route(daftarTerbuang, async (rute) => {
    const url = new URL(rute.request().url());
    url.searchParams.set("nomor", "eq." + nomorVoid);
    await rute.fulfill({ response: await rute.fetch({ url: url.toString() }) });
  });
  try {
    await page.getByRole("link", { name: "Kembali ke Stok Terbuang" }).click();
    await page.reload();
    await page.getByLabel("Cari nomor atau barang", { exact: true }).fill(nomorVoid);
    const barisVoid = page.getByRole("row").filter({ hasText: nomorVoid });
    await expect(tombol("Lihat detail " + nomorVoid)).toBeVisible();
    await expect(barisVoid.getByRole("button")).toHaveCount(1);
  } finally {
    await page.unrouteAll({ behavior: "wait" });
  }
  await page.clock.setFixedTime(new Date("2026-11-27T05:00:00Z"));
  await page.goto("/central-kitchen/inventori-stok/");
  await cariBarangStok(page, nama);
  await page.getByRole("button", { name: /Filter Tanggal/ }).click();
  await tombol("Bulan Lalu").click();
  const [rekapBulanLalu] = await Promise.all([
    page.waitForResponse((r) => {
      if (!new URL(r.url()).pathname.endsWith("/rpc/ck_rekap_stok")) return false;
      const { mulai, akhir } = r.request().postDataJSON();
      return mulai === "2026-10-01" && akhir === "2026-10-31";
    }),
    tombol("Terapkan").click(),
  ]);
  expect(rekapBulanLalu.ok(), "Rekap bulan yang dipilih berhasil dimuat").toBe(true);
  await expect(page.getByRole("dialog", { name: "Pilih rentang tanggal", includeHidden: true })).toHaveCount(0);
  const tabelInventori = page.getByRole("table", { name: "Inventori Stok", exact: true });
  const rowInventori = tabelInventori.getByRole("row").filter({ hasText: nama });
  await expect(rowInventori.getByRole("cell", { name: "27.003", exact: true })).toBeVisible();
  await expect(rowInventori.getByRole("cell", { name: "Menipis", exact: true })).toBeVisible();
  await tombol("Filter Status").click();
  const opsiMenipis = page.getByRole("option", { name: "Menipis", exact: true });
  await expect(opsiMenipis).toBeVisible();
  await opsiMenipis.click();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("columnheader", { name: "Telat Input" }),
  ).toHaveCount(0);
  await tombol("Kolom").click();
  await tombol("Tampilkan semua").click();
  await page.keyboard.press("Escape");
  await expect(rowInventori).toContainText("26.993");
  await expect(rowInventori).toContainText("27.003");
  await expect(rowInventori).toContainText("−30");
  await qa();
  await bukaDetailStok(page, tombol("Lihat stok " + nama), bahan);
  await expect(page.getByText("Harga modal rata-rata", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Buka " + faktur.nomor }).first(),
  ).toHaveAttribute(
    "href",
    "/central-kitchen/faktur-pembelian/?id=" + faktur.id + "&stok=" + bahan,
  );
  await expect(
    page.getByRole("link", { name: "Buka " + kedua.nomor }).first(),
  ).toHaveAttribute(
    "href",
    "/central-kitchen/stok-opname/?id=" + kedua.id + "&stok=" + bahan,
  );
  await qa();
  const tautanOpname = page.getByRole("link", { name: "Buka " + kedua.nomor }).first();
  await bukaDokumenStok(page, tautanOpname, "opname", kedua.id, kedua.nomor);
  await kembaliKeDetailStok(page, bahan);

  for (const jenis of ["opname", "terbuang"]) {
    const draft = await rpc("simpan_" + jenis, {
      tanggal: "2026-11-04",
      draf: true,
      baris: [{ item_id: bahan, rincian_satuan: { g: 0 }, satuan: "g", qty: 1, alasan: "Rusak" }],
    });
    let fotoPath: string | undefined;
    if (jenis === "terbuang") {
      const [baris] = await call("ck_stok_terbuang_baris?terbuang_id=eq." + draft.id);
      fotoPath = draft.id + "/" + baris.id + ".jpg";
      await call.foto(fotoPath);
    }
    await page.goto("/central-kitchen/stok-" + jenis + "/");
    await page.getByLabel("Cari nomor atau barang", { exact: true }).fill(draft.nomor);
    const aksi = tombol("Aksi " + draft.nomor);
    await aksi.click();
    await expect(page.getByRole("menuitem")).toHaveText(jenis === "opname"
      ? ["Lihat detail", "Hapus", "Ubah", "Simpan Final"]
      : ["Lihat detail", "Ubah", "Ajukan", "Hapus"]);
    await page.getByRole("menuitem", { name: "Ubah", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Stok " + (jenis === "opname" ? "Opname" : "Terbuang"), exact: true })).toBeVisible();
    const judul = jenis === "opname" ? "Stok Opname" : "Stok Terbuang";
    const detailDraf = "/central-kitchen/stok-" + jenis + "/?id=" + draft.id;
    const kembaliDetail = page.getByRole("link", { name: "Kembali ke Detail " + judul, exact: true });
    await expect(tombol("Simpan Draf")).toBeEnabled();
    await expect(kembaliDetail).toHaveAttribute("href", detailDraf);
    await kembaliDetail.click();
    await expect(page).toHaveURL(detailDraf);
    await expect(page.getByLabel("Nomor dokumen")).toHaveValue(draft.nomor);
    await periksaAksiBilah(page, "Hapus", (item) => expect(item).toBeEnabled());
    await klikAksiBilah(page, "Hapus");
    const dialogHapus = page.getByRole("alertdialog", { name: /^Hapus draf Stok / });
    await expect(dialogHapus.locator("dd")).toHaveText(draft.nomor);
    await dialogHapus.getByRole("button", { name: "Batal" }).click();
    await expect(dialogHapus).toBeHidden();
    await periksaAksiBilah(page, "Hapus", (item) => expect(item).toBeVisible());
    await page.getByRole("link", { name: "Kembali ke Stok " + (jenis === "opname" ? "Opname" : "Terbuang") }).click();
    await aksi.click();
    await page.getByRole("menuitem", { name: "Hapus" }).click();
    await expect(page.getByRole("alertdialog")).toContainText(draft.nomor);
    const hapusFoto = fotoPath && page.waitForResponse((r) =>
      r.request().method() === "DELETE" && r.url().endsWith("/object/ck-terbuang-foto"),
    );
    await tombol("Ya, hapus").click();
    if (hapusFoto) {
      const response = await hapusFoto;
      expect(response.ok()).toBe(true);
      expect(await response.json()).toEqual(expect.arrayContaining([expect.objectContaining({ name: fotoPath })]));
    }
    await expect(page.getByRole("status").filter({ hasText: draft.nomor + " dihapus." })).toBeVisible();
    await expect(aksi).toHaveCount(0);
    expect(await call("ck_stok_" + jenis + "?id=eq." + draft.id)).toEqual([]);
  }
});
test("P5 · saldo buku besar dan respons harga", async () => {
  const kode = randomUUID().slice(0, 8),
    call = await api("inventory", kode),
    read = await api("hrd", kode + "h");
  for (const view of [
    "ck_daftar_stok",
    "ck_riwayat_harga_bahan",
    "ck_faktur_baris",
  ])
    expect(await read(view + "?limit=1")).toEqual([]);
  const ids = [];
  for (let i = 0; i < 10; i++) {
    const sku = kode + "-" + i;
    ids.push(
      await call("rpc/ck_simpan_bahan", {
        data: {
          nama: "[C#3] Buku " + sku,
          sku,
          satuan: [{ satuan: "g", sku: sku + "G", konversi_ke_dasar: 1 }],
        },
      }),
    );
  }
  await call("rpc/ck_simpan_opname", {
    data: {
      tanggal: "2026-10-01",
      baris: ids.map((item_id, i) => ({
        item_id,
        rincian_satuan: { g: i === 9 ? null : i },
      })),
    },
  });
  const filter = "?item_id=in.(" + ids.join(",") + ")";
  const kartu = await call("ck_kartu_stok" + filter),
    saldo = await call("ck_stok_saldo" + filter);
  expect(saldo).toHaveLength(10);
  expect(kartu).toHaveLength(9);
  for (const s of saldo)
    expect(s.saldo).toBe(
      kartu
        .filter((k: { item_id: string }) => k.item_id === s.item_id)
        .reduce((n: number, k: { perubahan: number }) => n + k.perubahan, 0),
    );
});

test("P5 · minus pada tanggal berikut dan Void patokan ditolak", async () => {
  const kode = randomUUID().slice(0, 8),
    call = await api("inventory", kode);
  const rpc = (nama: string, data: unknown) => call("rpc/ck_" + nama, { data });
  const item_id = await rpc("simpan_bahan", {
    nama: "[C#3] Saldo " + kode,
    sku: kode,
    satuan: [{ satuan: "g", sku: kode + "G", konversi_ke_dasar: 1 }],
  });
  const awal = await rpc("simpan_opname", {
    tanggal: "2026-10-01",
    baris: [{ item_id, rincian_satuan: { g: 100 } }],
  });
  const buang = (tanggal: string, qty: number) =>
    terbuangDenganFoto(call, {
      tanggal,
      baris: [{ item_id, qty, satuan: "g", alasan: "Rusak" }],
    });
  await buang("2026-10-22", 80);
  await expect(buang("2026-10-19", 30)).rejects.toThrow("STOK_MINUS");
  await expect(
    rpc("void_opname", { id: awal.id, alasan_void: "Koreksi uji" }),
  ).rejects.toThrow("STOK_MINUS");
  const [s] = await call("ck_stok_saldo?item_id=eq." + item_id);
  expect(s.saldo).toBe(20);
  const [doc] = await call("ck_stok_opname?id=eq." + awal.id);
  expect(doc.status).toBe("Tersimpan");
});
