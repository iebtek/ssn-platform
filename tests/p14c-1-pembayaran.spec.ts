import { tungguDokumenPembelian } from "./siap-dokumen-pembelian";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storageUji } from "./local-auth.mjs";

const daftar = "/head-office/pembayaran-supplier/";
const faktur = "/central-kitchen/faktur-pembelian/";
const foto = "tests/fixtures/p14z-foto-barang.jpg";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

function sql<T>(query: string): T {
  const { id, api } = portJalur();
  if (!/^ssn-ck-jalur-(1|2|3|ci2?)$/.test(id ?? "") || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + api) {
    throw new Error("Fixture pembayaran memerlukan Supabase lokal.");
  }
  const hasil = execFileSync("docker", ["exec", "-i", "supabase_db_" + id, "psql", "-XqAt", "-v", "ON_ERROR_STOP=1",
    "-U", "postgres"], { input: query, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });
  return JSON.parse(hasil);
}

async function fixture(role: "owner" | "manager" | "purchasing" | "finance" | "inventory") {
  const kode = randomUUID().slice(0, 8);
  if (role === "finance") await sesiUji("qa-p14c1-owner", "owner", true);
  const sesi = await sesiUji("qa-p14c1-" + kode, role === "finance" ? "owner" : role, true);
  const { sub } = JSON.parse(Buffer.from(sesi.access_token.split(".")[1], "base64url").toString()) as { sub: string };
  const id = () => randomUUID();
  const a = id(), b = id(), bahan = id();
  const nomor = sql<string[]>("select to_jsonb(array(select ck.nomor('FP',current_date) from generate_series(1,4)));");
  const dok = nomor.map((nomor, i) => ({
    id: id(), nomor, supplier: i === 2 ? b : a, total: 1000 * (i + 1),
  }));
  const nama = "Supplier Bayar " + kode;
  sql<null>(`
    begin;
    ${role === "finance" ? `update public.undangan u set peran='finance'
      from public.profil p where p.id='${sub}' and u.id=p.undangan_id;` : ""}
    insert into ck.supplier(id,nama,telepon) values ('${a}','${nama}','uji'),('${b}','Pemasok Lain ${kode}','uji');
    insert into ck.faktur(id,nomor,tanggal,status,sumber,supplier_id,total,status_bayar,dibuat_oleh,peran_pembuat)
    values ${dok.map((f, i) => `('${f.id}','${f.nomor}',current_date,'Diterima','Tanpa PO','${f.supplier}',${f.total},
      '${i === 3 ? "perlu_cek" : "siap_bayar"}','${sub}','owner')`).join(",")};
    insert into ck.bahan(id,kode,sku,nama) values ('${bahan}','UJI-${kode}','UJI-${kode}','Gula Uji ${kode}');
    insert into ck.bahan_satuan(bahan_id,urutan,satuan,konversi_ke_dasar)
      values ('${bahan}',1,'kg',1);
    insert into ck.faktur_baris(faktur_id,urutan,bahan_id,satuan,konversi,qty_diterima,qty_dasar,harga_satuan,harga_per_dasar,subtotal)
      values ${dok.map((f) => `('${f.id}',1,'${bahan}','kg',1,1,1,${f.total},${f.total},${f.total})`).join(",")};
    commit;
    select 'null';
  `);
  return { storage: storageUji(sesi), nama, dok, kode };
}

async function gambar(page: Page, info: TestInfo, layar: number, tema = "terang") {
  if (!process.env.P14C1_GAMBAR || !info.project.name.startsWith("chromium")) return;
  const lokasi = "/tmp/p14c1/aplikasi";
  await mkdir(lokasi, { recursive: true });
  await page.screenshot({ path: `${lokasi}/${layar}-${page.viewportSize()!.width}-${tema}.png`, animations: "disabled", scale: "css" });
}

async function bayar(page: Page, info: TestInfo, layar: number) {
  const dialog = page.getByRole("dialog", { name: /^Bayar / });
  await expect(dialog.getByRole("button", { name: "Tunai", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.getByRole("button", { name: "Simpan", exact: true })).toBeDisabled();
  expect(await dialog.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  await dialog.locator('input[type=file][accept*="application/pdf"]').setInputFiles(foto);
  await expect(dialog.getByText(/Gula Uji .*1kg @/)).toBeVisible();
  await dialog.getByLabel("Biaya admin", { exact: true }).fill("2.500");
  if (layar === 8 && process.env.P44_GAMBAR && info.project.name.startsWith("chromium")) {
    await dialog.getByLabel("Biaya admin", { exact: true }).scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${process.env.P44_GAMBAR}/bayar-${page.viewportSize()?.width}.png`, animations: "disabled" });
  }
  await gambar(page, info, layar);
  if (layar === 8 && process.env.P14C1_GAMBAR) {
    await page.evaluate(() => document.documentElement.classList.add("dark"));
    await gambar(page, info, layar, "gelap");
    await page.evaluate(() => document.documentElement.classList.remove("dark"));
  }
  const hasil = page.waitForResponse((r) => r.url().endsWith("/rpc/fin_bayar_faktur") && r.ok());
  await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
  expect((await hasil).request().postDataJSON().data.biaya_admin).toBe(2500);
}

test("Finance memilih satu supplier, kembali dari detail dan membayar gabungan", async ({ browser }, info) => {
  const uji = await fixture("finance");
  const konteks = await browser.newContext({ storageState: uji.storage, viewport: info.project.use.viewport });
  const page = await konteks.newPage();
  try {
    await page.goto(daftar);
    await page.getByRole("textbox", { name: "Cari supplier atau nomor" }).fill(uji.kode);
    const [a, b, lain, perlu] = uji.dok;
    await page.getByRole("checkbox", { name: "Pilih semua Faktur " + uji.nama, exact: true }).check();
    for (const d of [a, b]) await expect(page.getByRole("checkbox", { name: "Pilih " + d.nomor, exact: true })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Pilih " + lain.nomor, exact: true })).toBeDisabled();
    await expect(page.getByRole("link", { name: perlu.nomor, exact: true })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Ringkasan", exact: true }).locator("output")).toHaveText("Rp3.000");
    await gambar(page, info, 1);
    await gambar(page, info, 2);
    await page.getByRole("link", { name: "Lihat " + a.nomor, exact: true }).click();
    await expect(tombol(page, "Bayar")).toBeVisible();
    await expect(tombol(page, "Void")).toHaveCount(0);
    await expect(tombol(page, "Cek harga")).toHaveCount(0);
    await page.getByRole("link", { name: "Kembali ke Pembayaran Supplier" }).click();
    await page.getByRole("textbox", { name: "Cari supplier atau nomor" }).fill(uji.kode);
    await expect(page.getByRole("checkbox", { name: "Pilih " + b.nomor, exact: true })).toBeChecked();
    await tombol(page, "Bayar").click();
    const ringkasan = page.getByRole("dialog").locator("dl").filter({ hasText: "Akan dicatat" });
    const catatan = ringkasan.locator("dd").last();
    await expect(catatan).toContainText(" · " + uji.nama + " · BYR-…");
    await expect(catatan).not.toContainText(a.nomor);
    await expect(catatan).not.toContainText(b.nomor);
    await expect(catatan).not.toContainText(/https?:\/\//);
    if (process.env.BUG8_GAMBAR) {
      const folder = "docs/modul/finance/qa-screenshot/bug-8";
      await mkdir(folder, { recursive: true });
      await ringkasan.screenshot({ path: `${folder}/catatan-${page.viewportSize()!.width}.png`, animations: "disabled", scale: "css" });
    }
    let muatGagal = true;
    const { promise: tundaMuat, resolve: teruskanMuat } = Promise.withResolvers<void>();
    await page.route("**/rest/v1/ck_faktur?*", async (route) => {
      if (muatGagal) {
        muatGagal = false;
        await route.fulfill({ status: 503, json: { message: "Data uji belum tersedia" } });
        return;
      }
      await tundaMuat;
      await route.fallback();
    });
    await bayar(page, info, 9);
    await expect(page.getByRole("status").filter({ hasText: "2 Faktur Lunas" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Lihat " + a.nomor, exact: true })).toHaveCount(0);
    const centangLain = page.getByRole("checkbox", { name: "Pilih " + lain.nomor, exact: true });
    await expect(centangLain).toBeVisible();
    const galatMuat = page.getByRole("main").getByRole("alert").filter({ hasText: "Coba lagi" });
    await expect(galatMuat).toBeVisible();
    await expect(centangLain).toBeDisabled();
    await expect(page.getByRole("checkbox", { name: "Pilih semua Faktur Pemasok Lain " + uji.kode })).toBeDisabled();
    await expect(tombol(page, "Bayar")).toHaveCount(0);
    try {
      await galatMuat.getByRole("button", { name: "Coba lagi", exact: true }).click();
      await expect(galatMuat).toHaveCount(0);
      await expect(centangLain).toBeDisabled();
    } finally { teruskanMuat(); }
    await expect(centangLain).toBeEnabled();
    await centangLain.check();
    await expect(page.getByRole("region", { name: "Ringkasan", exact: true }).locator("output")).toHaveText("Rp3.000");
  } finally { await konteks.close(); }
});

test("Owner membayar satu Faktur dari detail dan melihat bukti Lunas", async ({ browser }, info) => {
  const uji = await fixture("owner");
  const konteks = await browser.newContext({ storageState: uji.storage, viewport: info.project.use.viewport });
  const page = await konteks.newPage();
  try {
    const [d,,, perlu] = uji.dok;
    await page.goto(faktur + "?id=" + perlu.id);
    await expect(tombol(page, "Cek harga")).toHaveAttribute("data-utama", "true");
    await expect(tombol(page, "Bayar")).toHaveCount(0);
    await gambar(page, info, 5);
    await page.goto(faktur + "?asal=bayar&id=" + d.id);
    await expect(tombol(page, "Bayar")).toHaveAttribute("data-utama", "true");
    await expect(tombol(page, "Cek harga")).toBeVisible();
    await gambar(page, info, 3);
    await gambar(page, info, 4);
    await tombol(page, "Bayar").click();
    await bayar(page, info, 8);
    await expect(page.getByRole("region", { name: "Pembayaran faktur" })).toHaveText("Lunas");
    const alamatFaktur = page.url();
    await tombol(page, "Lihat bukti").click();
    const bukti = page.getByRole("dialog", { name: "Bukti pembayaran" });
    await expect(bukti.getByText(new RegExp("BYR-.*" + uji.nama))).toBeVisible();
    await expect(bukti.getByRole("img", { name: "Foto bukti pembayaran" })).not.toHaveJSProperty("naturalWidth", 0);
    await bukti.getByRole("button", { name: "Tutup bukti", exact: true }).click();
    await expect(page).toHaveURL(alamatFaktur);
    await expect(page.getByText("Menunggu Wallet", { exact: true })).toBeVisible();
    await expect(tombol(page, "Cetak")).toBeVisible();
    await expect(tombol(page, "Kirim ke WA")).toBeVisible();
    for (const aksi of ["Void", "Ubah", "Cek harga", "Bayar"]) await expect(tombol(page, aksi)).toHaveCount(0);
    await gambar(page, info, 6);
    await page.goto(faktur);
    await page.getByLabel("Cari dokumen").fill(d.nomor);
    const baris = page.getByRole("row").filter({ hasText: d.nomor });
    await expect(baris.getByText("Lunas", { exact: true })).toBeVisible();
    await expect(baris.getByRole("button", { name: /Bayar/ })).toHaveCount(0);
    await baris.getByRole("button", { name: "Aksi " + d.nomor, exact: true }).click();
    await expect(page.getByRole("menuitem")).toHaveText(["Lihat detail", "Cetak", "Kirim ke WA"]);
    await page.keyboard.press("Escape");
    await gambar(page, info, 10);
  } finally { await konteks.close(); }
});

test("Finance membaca menu CK dan Inventory tidak mendapat Bayar", async ({ browser }, info) => {
  for (const peran of ["finance", "inventory"] as const) {
    const uji = await fixture(peran);
    const konteks = await browser.newContext({ storageState: uji.storage, viewport: info.project.use.viewport });
    const page = await konteks.newPage();
    try {
      await page.goto(faktur + "?id=" + uji.dok[0].id);
      await expect(page.getByRole("region", { name: "Pembayaran faktur" })).toHaveText("Siap dibayar");
      if (peran === "inventory") await expect(tombol(page, "Bayar")).toHaveCount(0);
      else {
        await expect(tombol(page, "Bayar")).toBeVisible();
        for (const [slug, judul, aksi] of [
          ["bahan-baku", "Bahan Baku", /Buat bahan|Import/], ["supplier", "Supplier", /Buat supplier|Ubah/],
          ["purchase-order", "Purchase Order", /Buat dokumen/], ["stok-opname", "Stok Opname", /Buat dokumen|Opname sekarang|Lanjutkan SO/],
          ["rencana-produksi", "Rencana Produksi", /Buat Rencana/], ["log-produksi", "Log Produksi", /Di luar rencana|Catat hasil masak|Tambah packing/],
          ["penjualan-ke-outlet", "Penjualan", /Buat dokumen/],
        ] as const) {
          await page.goto("/central-kitchen/" + slug + "/");
          await expect(page.getByRole("heading", { name: judul, exact: true })).toBeVisible();
          await expect(page.getByRole("button", { name: aksi })).toHaveCount(0);
        }
      }
    } finally { await konteks.close(); }
  }
});

test("Tujuan supplier memakai QRIS awal, rekening terbaru dan metode aktual", async ({ browser }, info) => {
  test.skip(!sql<boolean>("select to_jsonb(to_regclass('ck.supplier_metode_bayar') is not null);"), "Memerlukan migrasi metode supplier P14c-2 di jalur lokal.");
  const uji = await fixture("owner");
  const [a, b] = uji.dok;
  const sesi = await sesiUji("qa-p14c1-qr", "owner", true);
  const { sub } = JSON.parse(Buffer.from(sesi.access_token.split(".")[1], "base64url").toString()) as { sub: string };
  const jalur = sub + "/" + randomUUID() + ".png";
  const url = "http://127.0.0.1:" + portJalur().api;
  const png = process.env.P14C1_QR ? await readFile(process.env.P14C1_QR) : Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jr1cAAAAASUVORK5CYII=", "base64");
  const unggah = await fetch(url + "/storage/v1/object/ck-supplier-qris/" + jalur, {
    method: "POST", body: new Uint8Array(png),
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + sesi.access_token, "content-type": "image/png" },
  });
  expect(unggah.ok, "Unggah fixture QRIS lokal").toBe(true);
  sql<null>(`
    insert into ck.supplier_metode_bayar(supplier,jenis,foto_qris,nama_merchant,diubah_oleh)
      values ('${a.supplier}','qris','${jalur}','Toko Uji','${sub}');
    insert into ck.supplier_metode_bayar(supplier,jenis,penyedia,nomor,atas_nama,diubah_oleh)
      values ('${a.supplier}','transfer','Bank Uji','0000 0000 00','Pemasok Uji','${sub}');
    select 'null';
  `);
  const konteks = await browser.newContext({ storageState: uji.storage, viewport: info.project.use.viewport });
  const page = await konteks.newPage();
  try {
    await page.goto(faktur + "?asal=bayar&id=" + a.id);
    await tombol(page, "Bayar").click();
    await expect(tombol(page, "QRIS")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("img", { name: "QRIS supplier" })).toBeVisible();
    await tombol(page, "Perbesar gambar").click();
    await expect(tombol(page, "Perkecil gambar")).toBeVisible();
    await tombol(page, "Perkecil gambar").click();
    await gambar(page, info, 8);
    await tombol(page, "Batal").click();
    await page.goto(daftar);
    await page.getByRole("textbox", { name: "Cari supplier atau nomor" }).fill(uji.kode);
    await page.getByRole("checkbox", { name: "Pilih semua Faktur " + uji.nama }).check();
    await tombol(page, "Bayar").click();
    const dialog = page.getByRole("dialog", { name: /^Bayar / });
    await expect(dialog.getByText(b.nomor, { exact: true })).toBeVisible();
    await tombol(page, "Transfer").click();
    await expect(dialog.getByText("0000 0000 00", { exact: true })).toBeVisible();
    await expect(dialog.getByText(/Rekening berubah dalam 7 hari/)).toBeVisible();
    await expect(tombol(page, "Salin")).toBeEnabled();
    await gambar(page, info, 9);
    await dialog.locator('input[type=file][accept*="application/pdf"]').setInputFiles(foto);
    await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "2 Faktur Lunas" })).toBeVisible();
    expect(sql<string>(`select to_jsonb(p.metode) from fin.pembayaran p join fin.pembayaran_faktur f
      on f.pembayaran_id=p.id where f.faktur_id='${a.id}'`)).toBe("transfer");
  } finally { await konteks.close(); }
});

for (const peran of ["owner", "manager", "purchasing", "inventory", "finance"] as const) {
  test(`Susunan aksi Faktur mengikuti peran dan status pembayaran · ${peran}`, async ({ browser }, info) => {
    const uji = await fixture(peran);
    const konteks = await browser.newContext({ storageState: uji.storage, viewport: info.project.use.viewport });
    const page = await konteks.newPage();
    await page.route((url) => url.pathname.endsWith("/ck_faktur") && !url.searchParams.has("id"),
      (route) => route.fulfill({ status: 503 }));
    const kelola = ["owner", "manager", "purchasing"].includes(peran);
    const bolehBayar = ["owner", "manager", "finance"].includes(peran);
    const [siap, lunas,, perlu] = uji.dok;
    sql<null>(`update ck.faktur set status_bayar='lunas' where id='${lunas.id}'; select 'null';`);
    try {
      for (const [status, d, aksi] of [
        ["perlu", perlu, kelola ? ["void", "cetak", "setujui"] : ["cetak"]],
        ["siap", siap, [...(kelola ? ["void", "setujui"] : []), "cetak", ...(bolehBayar ? ["bayar"] : [])]],
        ["lunas", lunas, ["cetak", "wa"]],
      ] as const) {
        const [rincian] = await Promise.all([
          page.waitForResponse((r) => {
            const url = new URL(r.url());
            return url.pathname.endsWith("/ck_faktur_baris") && url.searchParams.get("faktur_id") === "eq." + d.id;
          }),
          page.goto(faktur + "?id=" + d.id),
        ]);
        expect(rincian.ok(), `Baris Faktur ${status} termuat untuk ${peran}`).toBe(true);
        await tungguDokumenPembelian(page);
        const bilah = page.locator("[data-tombol-bilah]").filter({ visible: true });
        const aksiBilah = bilah.locator("[data-aksi]");
        await expect(aksiBilah, `Aksi Faktur ${status} untuk ${peran}`).toHaveCount(aksi.length);
        expect(await aksiBilah.evaluateAll((els) => els.map((el) => el.getAttribute("data-aksi")))).toEqual(aksi);
        if (!process.env.P14C1_GAMBAR || !info.project.name.startsWith("chromium")) continue;
        const folder = "/tmp/p14c1/aplikasi";
        await mkdir(folder, { recursive: true });
        await bilah.screenshot({ path: `${folder}/7-${peran}-${status}-${page.viewportSize()!.width}.png`, animations: "disabled", scale: "css" });
      }
    } finally { await konteks.close(); }
  });
}
