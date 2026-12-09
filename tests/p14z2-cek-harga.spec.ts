import { tungguFormBahan } from "./siap-form-bahan";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import type { RincianCekNota } from "../apps/web/app/central-kitchen/faktur-pembelian/data-nota";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran } from "./local-auth.mjs";
import { portJalur } from "../scripts/lokal/port.mjs";

const faktur = "/central-kitchen/faktur-pembelian/";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const id = "00000000-0000-4000-8000-000000000142";
const foto = process.env.P14Z2_FOTO_UJI;
test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
test.beforeEach(async ({ page }) => page.addInitScript(() => localStorage.setItem("ssn-theme", "light")));

async function bukaDetailDariCekHarga(page: Page, fp: { id: string; nomor: string }) {
  // URL berubah sebelum permintaan baris selesai dan detail menampilkan identitas.
  const [baris] = await Promise.all([
    page.waitForResponse((r) => {
      const url = new URL(r.url());
      return url.pathname === "/rest/v1/ck_faktur_baris" && url.searchParams.get("faktur_id") === "eq." + fp.id;
    }),
    tombol(page, "Lihat Faktur").click(),
  ]);
  expect(baris.ok(), "Baca baris Faktur yang dipilih").toBe(true);
  await expect(page).toHaveURL(faktur + "?id=" + fp.id);
  await expect(page.getByText(fp.nomor, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByLabel("Nomor dokumen", { exact: true })).toHaveValue(fp.nomor);
}

async function banding(page: Page, info: TestInfo, nomor: string, indeks: number) {
  const url = process.env.P14Z2_MOCKUP;
  const lebar = page.viewportSize()!.width;
  if (!url || !info.project.name.startsWith("chromium") ||
    (lebar === 360 && !["1b", "1b-lama", "4", "6", "7"].includes(nomor))) return;
  const lokasi = "docs/modul/finance/qa-screenshot/p14z2";
  await mkdir(lokasi, { recursive: true });
  const viewport = page.viewportSize()!;
  await page.setViewportSize({ width: viewport.width, height: Math.max(viewport.height, lebar === 360 ? 920 : 980) });
  const aplikasi = await page.screenshot({ animations: "disabled", scale: "css" }).finally(() => page.setViewportSize(viewport));
  const pembanding = await page.context().newPage();
  try {
    await pembanding.setViewportSize({ width: 2000, height: 1300 });
    await pembanding.goto(url);
    const layar = pembanding.locator(".screen").nth(indeks);
    const kotak = layar.locator(".desk, .duo, .ds").first();
    const mockup = await kotak.screenshot();
    await pembanding.setContent(`<style>body{margin:0;font:16px system-ui}main{display:flex;align-items:start;gap:12px;width:max-content;background:#eee;padding:8px}img{display:block}h2{font-size:16px;margin:0 0 6px}</style><main>
      <section><h2>Mockup Owner</h2><img src="data:image/png;base64,${mockup.toString("base64")}"></section>
      <section><h2>Aplikasi ${lebar} px</h2><img src="data:image/png;base64,${aplikasi.toString("base64")}"></section></main>`);
    await pembanding.locator("main").screenshot({ path: `${lokasi}/banding-${nomor}-${lebar}.png` });
  } finally { await pembanding.close(); }
}

async function bandingSetelahSimpan(page: Page, info: TestInfo, tahap: "simpan" | "ubah") {
  if (!process.env.P14Z2_BANDING_SIMPAN || !info.project.name.startsWith("chromium")) return;
  const lokasi = "docs/modul/finance/qa-screenshot/p14z2";
  await mkdir(lokasi, { recursive: true });
  const viewport = page.viewportSize()!;
  const aplikasi = await page.screenshot({ animations: "disabled", scale: "css" });
  const pembanding = await page.context().newPage();
  try {
    await pembanding.setViewportSize(viewport);
    await pembanding.goto(pathToFileURL(resolve("docs/modul/finance/referensi-mockup/mockup-cek-harga-setelah-simpan.html")).href);
    await tombol(pembanding, "Pakai Penyesuaian Harga").click();
    if (tahap === "ubah") await pembanding.getByLabel("Penyesuaian Harga", { exact: true }).fill("25500");
    const mock = await pembanding.locator(".shell").screenshot({ scale: "css" });
    await pembanding.setContent(`<style>body{margin:0;font:16px system-ui}main{display:flex;gap:12px;width:max-content;background:#eee;padding:8px}img{display:block}h2{font-size:16px;margin:0 0 6px}</style><main>
      <section><h2>Mockup Owner</h2><img src="data:image/png;base64,${mock.toString("base64")}"></section>
      <section><h2>Aplikasi ${viewport.width} px</h2><img src="data:image/png;base64,${aplikasi.toString("base64")}"></section></main>`);
    await pembanding.locator("main").screenshot({ path: `${lokasi}/banding-setelah-${tahap}-${viewport.width}.png` });
  } finally { await pembanding.close(); }
}

async function fixture({ qty = 3, hargaPO = 8000, harga = 8500, isiAktual }:
  { qty?: number; hargaPO?: number; harga?: number; isiAktual?: number } = {}) {
  const kode = randomUUID().slice(0, 6);
  const { access_token: token } = await sesiUji("qa-p14z2-" + kode, "owner", true);
  const { rpc } = aksesProduksi(token);
  const nama = "Kol uji " + kode;
  const bedaSatuan = isiAktual !== undefined;
  const satuan = bedaSatuan
    ? [{ satuan: "butir", konversi_ke_dasar: 1 }, { satuan: "kg", konversi_ke_dasar: 10 }]
    : [{ satuan: "kg", konversi_ke_dasar: 1 }];
  const [pemasok, bahan] = await Promise.all([
    rpc<string>("ck_simpan_supplier", { nama: "Pemasok uji " + kode, telepon: "uji" }),
    rpc<string>("ck_simpan_bahan", { nama, sku: "Z2-" + kode, satuan }),
  ]);
  const po = await rpc<{ id: string; nomor: string }>("ck_simpan_po", { tanggal: hariProduksi, supplier_id: pemasok,
    baris: [{ bahan_id: bahan, satuan: bedaSatuan ? "butir" : "kg", qty: bedaSatuan ? 100 : 10, harga_satuan: hargaPO }] });
  const [barisPO] = await (await aksesProduksi(token).permintaan("ck_purchase_order_baris?po_id=eq." + po.id)).json() as { id: string }[];
  async function simpan() {
    return rpc<{ id: string; nomor: string }>("ck_simpan_faktur", { tanggal: hariProduksi, po_id: po.id,
      baris: [{ bahan_id: bahan, po_baris_id: barisPO.id, satuan: "kg", qty, harga_satuan: harga, isi_sebenarnya: isiAktual }] });
  }
  return { token, nama, po, simpan };
}

test("P14z2 · pembacaan berjalan lalu selesai dengan AI Contoh", async ({ page }, info) => {
  const uji = await fixture();
  const fp = await uji.simpan();
  if (process.env.P14Z2_MOCKUP) {
    await page.route("**/rpc/ck_progres_baca_nota", (route) => route.fulfill({
      json: { mulai: new Date(Date.now() - 11000).toISOString(), rataPerFoto: 10, jumlahFoto: 2, po: uji.po.nomor },
    }));
  }
  await page.goto(faktur + "?cek=" + fp.id);
  const progres = page.getByRole("region", { name: "Progres baca nota" });
  await expect(progres.getByText("AI sedang membaca nota")).toBeVisible();
  await expect(tombol(page, "Pakai Harga PO")).toBeDisabled();
  await expect(tombol(page, "Pakai Penyesuaian Harga")).toBeDisabled();
  await expect(progres.getByRole("progressbar")).toBeVisible();
  await banding(page, info, "1", 0);
  await page.goto(faktur + "?id=" + fp.id);
  await expect(progres.getByText("AI sedang membaca nota")).toBeVisible();
  await banding(page, info, "1b", 1);
  await page.goto(faktur);
  await page.getByLabel("Cari dokumen", { exact: true }).fill(fp.nomor);
  const row = page.getByRole("row").filter({ hasText: fp.nomor });
  await expect(row.getByText("Dibaca AI…", { exact: true })).toBeVisible();
  await banding(page, info, "8", 8);
  await page.goto(faktur + "?cek=" + fp.id);
  await expect(progres).toBeVisible();
  const baca = await page.request.post(process.env.NEXT_PUBLIC_SUPABASE_URL + "/functions/v1/nota-baca", {
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + uji.token },
    data: { id: fp.id },
  });
  expect(baca.ok()).toBe(true);
  await expect(progres).toHaveCount(0);
  await expect(page.getByLabel("Penyesuaian Harga Satuan " + uji.nama, { exact: true }).filter({ visible: true })).toBeEditable();
});

function notaDasar(): RincianCekNota {
  return { id, nomor: "FP-UJI-001", tanggal: hariProduksi, dibuat: new Date().toISOString(), supplier: "Pemasok Uji",
    po: "PO-UJI-001", peran: "inventory", selesai: null, status: "perlu_cek", alasan: null,
    foto: [], contoh: false, upaya: id, total: 410000, totalNota: 469000, baris: [] };
}

function hasilBacaFixture(fakturId: string, token: string, baris: { nama: string; jumlah: number; harga: number }[],
  kecocokan: ({ id: string } & NonNullable<RincianCekNota["baris"][number]["nota"]>)[] = []) {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api) {
    throw Error("Fixture baca nota memerlukan database lokal jalur tes.");
  }
  const { sub: pelaku } = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()) as { sub: string };
  const hasil = { baris: baris.map((b) => ({ ...b, satuan: "kg", subtotal: b.jumlah * b.harga })),
    total: baris.reduce((total, b) => total + b.jumlah * b.harga, 0), yakin: 1 };
  const payload = Buffer.from(JSON.stringify({ id: fakturId, pelaku, hasil, kecocokan })).toString("base64");
  execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-Xq", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: `do $fixture$
      declare data jsonb:=convert_from(decode('${payload}','base64'),'UTF8')::jsonb;
        upaya jsonb;
      begin
        upaya:=public.nota_mulai(data);
        if not public.nota_selesai(jsonb_build_object('upaya',upaya->>'upaya','hasil',data->'hasil',
          'penyebab','berhasil','alasan','Periksa hasil baca nota','kecocokan',data->'kecocokan')) then
          raise exception 'Hasil baca uji tidak tersimpan.';
        end if;
      end $fixture$;`,
    stdio: ["pipe", "pipe", "pipe"],
  });
}

test("P14z2 · baca ulang muncul setelah dua kali perkiraan", async ({ page }, info) => {
  const nota = { ...notaDasar(), status: "menunggu_baca" };
  await page.route("**/rpc/ck_rincian_cek_nota", (route) => route.fulfill({ json: nota }));
  await page.route("**/rpc/ck_progres_baca_nota", (route) => route.fulfill({
    json: { mulai: new Date(Date.now() - 45000).toISOString(), rataPerFoto: 10, jumlahFoto: 2, po: nota.po },
  }));
  await page.route("**/functions/v1/nota-baca", async (route) => {
    expect(route.request().postDataJSON()).toMatchObject({ id, ulang: true });
    nota.status = "perlu_cek";
    await route.fulfill({ json: {} });
  });
  await page.goto(faktur + "?cek=" + id);
  await expect(page.getByText(/Lebih lama dari biasanya/)).toBeVisible();
  await banding(page, info, "1b-lama", 1);
  await tombol(page, "Baca ulang").click();
  await expect(page.getByRole("region", { name: "Progres baca nota" })).toHaveCount(0);
});

test("P14z2 · tanda nota, barang luar PO, dan penyimpanan harga", async ({ page }, info) => {
  const nota = notaDasar();
  nota.penyebab = "berhasil";
  const { token } = await fixture();
  const { rpc } = aksesProduksi(token);
  const jahe = await rpc<string>("ck_simpan_bahan", { nama: "Jahe " + randomUUID().slice(0, 6), sku: "Z2-" + randomUUID().slice(0, 6),
    satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }] });
  const baris = (nama: string, jumlah: number, harga: number, info?: Partial<NonNullable<RincianCekNota["baris"][number]["nota"]>>) =>
    ({ id: randomUUID(), nama, jumlah, harga, hargaPO: harga, satuan: "kg", nota: { jumlahNota: jumlah, hargaNota: harga, ...info } });
  nota.baris = [
    baris("Kencur", 5, 40000, { hargaNota: 45000, hargaBeda: true }), baris("Lengkuas", 2.5, 18000, { jumlahNota: 3 }),
    baris("Daun Jeruk", 0.5, 60000, { jumlahNota: null, hargaNota: null, tidakAdaDiNota: true }),
    baris("Serai", 2, 15000, { jumlahNota: 4, hargaNota: 7000, satuanBeda: true, satuanNota: "ikat" }),
    baris("Bawang Merah", 3, 35000, { hargaNota: 36000, jumlahBarisNota: 2, hargaBeda: true }),
  ];
  nota.barangLuar = [
    { indeks: 5, nama: "Jahe", satuan: "kg", jumlah: 1, harga: 30000, subtotal: 30000, bahanId: jahe, poLain: null },
    { indeks: 6, nama: "Kunyit", satuan: "kg", jumlah: 2, harga: 24000, subtotal: 48000, bahanId: null, poLain: "PO-UJI-005" },
  ];
  if (foto) {
    nota.foto = ["foto-uji.png"];
    await page.route("**/storage/v1/object/sign/ck-nota", (route) => route.fulfill({
      json: [{ path: nota.foto[0], signedURL: "/p14z2-foto-uji.png", error: null }],
    }));
    await page.route("**/storage/v1/p14z2-foto-uji.png", (route) => route.fulfill({ path: foto }));
  }
  await page.route("**/rpc/ck_rincian_cek_nota", (route) => route.fulfill({ json: nota }));
  await page.route("**/rpc/ck_tambah_barang_luar_po", async (route) => {
    expect(route.request().postDataJSON().data).toMatchObject({ id, indeks: 5, bahan_id: jahe });
    nota.barangLuar = nota.barangLuar!.slice(1);
    nota.baris.push({ ...baris("Jahe", 0, 30000, { jumlahNota: 1 }), luarPO: "menunggu" });
    await route.fulfill({ json: id });
  });
  await page.goto(faktur + "?cek=" + id);
  for (const tanda of ["Nota 3 kg · diterima 2,5 kg", "Tidak ada di nota", "Satuan nota beda (ikat)", "2 baris di nota, digabung"]) {
    await expect(page.getByText(tanda, { exact: true }).filter({ visible: true })).toBeVisible();
  }
  await expect(page.getByText("1 barang Faktur tidak ada di nota · 2 barang di nota tidak ada di Faktur.", { exact: true })).toBeVisible();
  const total = page.getByText("Total nota", { exact: true }).locator("..").filter({ hasText: "Rp469.000" });
  await expect(total).toBeVisible();
  await expect(total.locator("strong")).toHaveCount(2);
  await expect(total.locator("strong").first()).toHaveText("Rp469.000");
  await expect(total.locator("strong").last()).toHaveText(/^Rp[\d.]+$/);
  await expect(total.getByText("Total nota", { exact: true })).toHaveCSS("font-weight", "400");
  await expect(total.getByText("Total bayar", { exact: true })).toHaveCSS("font-weight", "400");
  const kotakTotal = total.locator("..");
  const warnaWarning = await kotakTotal.evaluate((el) => {
    const contoh = document.createElement("span");
    contoh.style.backgroundColor = "var(--warning)";
    el.append(contoh);
    const warna = getComputedStyle(contoh).backgroundColor;
    contoh.remove();
    return warna;
  });
  await expect(kotakTotal).toHaveCSS("background-color", warnaWarning);
  await expect(kotakTotal.locator("svg.lucide-triangle-alert")).toHaveCount(1);
  if (process.env.P32_BUKTI && info.project.name.startsWith("chromium")) {
    await mkdir(process.env.P32_BUKTI, { recursive: true });
    await kotakTotal.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.screenshot({ path: `${process.env.P32_BUKTI}/cek-harga-${page.viewportSize()?.width}.png`, animations: "disabled" });
  }
  const alasan = page.getByLabel("Alasan", { exact: true });
  await expect(alasan).toHaveAttribute("rows", "3");
  await expect(alasan).toHaveAttribute("required", "");
  await expect(tombol(page, "Pakai Harga PO").locator("svg.lucide-file-text")).toHaveCount(1);
  await expect(tombol(page, "Pakai Penyesuaian Harga").locator("svg.lucide-circle-check")).toHaveCount(1);
  await expect(tombol(page, "Batal").locator("svg.lucide-x")).toHaveCount(1);
  await expect(page.getByText("Ada di PO-UJI-005", { exact: true }).filter({ visible: true })).toBeVisible();
  await page.getByLabel("Penyesuaian Harga Satuan Serai", { exact: true }).filter({ visible: true }).fill("14000");
  await alasan.fill("Jumlah Lengkuas dan satuan Serai terkonfirmasi dengan supplier.");
  await banding(page, info, "2", 2);
  await banding(page, info, "6", 6);
  await alasan.fill("Barang tambahan diterima, tunggu hitung Inventory");
  await tombol(page, "Tambahkan").click();
  await expect(page.getByText("Di luar PO · menunggu konfirmasi Inventory", { exact: true }).filter({ visible: true })).toBeVisible();
  const bilah = page.getByRole("region", { name: "Ringkasan", exact: true });
  await expect(bilah.locator("output")).toHaveText("Rp436.000");
  await expect(bilah.getByText("Jahe dihitung setelah dikonfirmasi Inventory", { exact: true })).toBeVisible();
  await banding(page, info, "3", 3);

  nota.status = "siap_bayar";
  nota.barangLuar = [];
  nota.baris = [baris("Gula Pasir", 10, 16000)];
  nota.totalNota = 160000;
  await page.reload();
  await expect(page.getByText("Siap dibayar", { exact: true })).toBeVisible();
  await page.getByLabel("Penyesuaian Harga Satuan Gula Pasir", { exact: true }).filter({ visible: true }).fill("15500");
  await expect(tombol(page, "Simpan perubahan")).toBeVisible();
  await banding(page, info, "5", 5);
});

test("P14z2 · panel Nota supplier serta konfirmasi Inventory", async ({ page, browser }, info) => {
  const uji = await fixture({ isiAktual: 24, hargaPO: 1000 });
  const fp = await uji.simpan();
  await page.goto(faktur + "?po=" + uji.po.id);
  const pilihan = page.getByRole("radiogroup", { name: "Nota supplier" });
  await expect(pilihan.getByRole("radio", { name: "Ada nota", exact: true })).toBeChecked();
  await pilihan.getByRole("radio", { name: "Tidak ada nota", exact: true }).check();
  await expect(page.getByLabel("Alasan tidak ada nota", { exact: true })).toHaveAttribute("rows", "3");
  await expect(page.getByLabel("Pilih foto barang", { exact: true })).toBeAttached();
  if (foto && page.viewportSize()!.width === 360) await pilihan.evaluate((el) => el.scrollIntoView({ block: "start" }));
  await banding(page, info, "7", 7);

  const kode = randomUUID().slice(0, 6);
  const namaJahe = "Jahe Uji " + kode;
  await aksesProduksi(uji.token).rpc("ck_simpan_bahan", { nama: namaJahe, sku: "Z2-J-" + kode,
    satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }] });
  hasilBacaFixture(fp.id, uji.token, [{ nama: uji.nama, jumlah: 3, harga: 8000 }, { nama: namaJahe, jumlah: 1, harga: 30000 }]);
  await page.goto(faktur + "?cek=" + fp.id);
  await expect(page.getByText("Satuan kg · isi sebenarnya 24 butir", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(page.getByLabel("Penyesuaian Harga Satuan " + uji.nama, { exact: true }).filter({ visible: true }))
    .toHaveValue("8.000");
  await page.getByLabel("Alasan", { exact: true }).fill("Barang tambahan dari supplier");
  await tombol(page, "Tambahkan").click();
  await expect(page.getByText("Di luar PO · menunggu konfirmasi Inventory", { exact: true }).filter({ visible: true })).toBeVisible();
  await tombol(page, "Pakai Penyesuaian Harga").click();
  await expect(page.getByRole("status").filter({ hasText: /Harga Faktur tersimpan|Barang ditambahkan dari nota/ }))
    .toHaveText(["Harga Faktur tersimpan. Menunggu konfirmasi Inventory."]);
  await expect(page.getByText("Perlu cek harga", { exact: true })).toBeVisible();
  await expect(tombol(page, "Lihat Faktur")).toHaveCount(0);
  await expect(tombol(page, "Pakai Penyesuaian Harga")).toBeEnabled();
  await expect(page.getByRole("region", { name: "Ringkasan", exact: true }).locator("output")).toHaveText("Rp24.000");

  if (process.env.P14Z3_INTEGRASI === "1" && info.project.name.startsWith("chromium")) {
    const folder = "docs/modul/finance/qa-screenshot/p14z3";
    await mkdir(folder, { recursive: true });
    await page.screenshot({ path: `${folder}/menunggu-inventory-${page.viewportSize()!.width}.png`, animations: "disabled" });
  }

  const inventory = await browser.newContext({ ...info.project.use, storageState: await storagePeran("inventory") });
  try {
    const rincian = await inventory.newPage();
    const alamat = new URL(faktur + "?id=" + fp.id, page.url()).href;
    const [akses, tambahan] = await Promise.all([
      rincian.waitForResponse("**/rest/v1/rpc/peran_saya"),
      rincian.waitForResponse((r) => new URL(r.url()).pathname === "/rest/v1/rpc/ck_barang_luar_po" &&
        r.request().postDataJSON()?.data?.id === fp.id),
      rincian.goto(alamat),
    ]);
    expect(akses.ok(), "Pemeriksaan akses sesi Inventory").toBe(true);
    expect(await akses.json()).toBe("inventory");
    expect(tambahan.ok(), "Baca barang tambahan Faktur yang dipilih").toBe(true);
    expect(await tambahan.json()).toEqual(expect.arrayContaining([expect.objectContaining({
      nama: namaJahe, status: "menunggu",
    })]));
    await expect(rincian).toHaveURL(alamat);
    await expect(rincian.getByLabel("Nomor dokumen", { exact: true })).toHaveValue(fp.nomor);
    const kartu = rincian.getByRole("region", { name: "Konfirmasi barang tambahan" });
    await expect(kartu).toBeVisible();
    await expect(kartu.getByRole("button", { name: "Konfirmasi", exact: true })).toBeDisabled();
    await kartu.getByLabel("Jumlah diterima · kg", { exact: true }).fill("2");
    await banding(rincian, info, "4", 4);
    await kartu.getByRole("button", { name: "Konfirmasi", exact: true }).click();
    await expect(kartu).toHaveCount(0);
    await expect(rincian.getByRole("region", { name: "Pembayaran faktur" }).getByText("Siap dibayar", { exact: true })).toBeVisible();
  } finally { await inventory.close(); }
  await page.reload();
  await expect(tombol(page, "Lihat Faktur")).toBeVisible();
  await expect(page.getByRole("region", { name: "Ringkasan", exact: true }).locator("output")).toHaveText("Rp84.000");
  await tombol(page, "Lihat Faktur").click();
  await expect(page).toHaveURL(faktur + "?id=" + fp.id);
});

test("P14z2 · setelah simpan dan simpan ulang, Lihat Faktur membuka dokumen yang sama", async ({ page }, info) => {
  const uji = await fixture({ qty: 9, hargaPO: 24000, harga: 24000 });
  const fp = await uji.simpan();
  const respons = await aksesProduksi(uji.token).permintaan("ck_faktur_baris?faktur_id=eq." + fp.id);
  expect(respons.ok).toBe(true);
  const [baris] = await respons.json() as { id: string }[];
  hasilBacaFixture(fp.id, uji.token, [{ nama: uji.nama, jumlah: 10, harga: 25200 }],
    [{ id: baris.id, jumlahNota: 10, hargaNota: 25200, jumlahBeda: true }]);
  await page.goto(faktur + "?cek=" + fp.id);
  const harga = page.getByLabel("Penyesuaian Harga Satuan " + uji.nama, { exact: true }).filter({ visible: true });
  const alasan = page.getByRole("textbox", { name: "Alasan", exact: true });
  const bilah = page.getByRole("region", { name: "Ringkasan", exact: true });
  const pesan = page.getByRole("status").filter({ hasText: /Harga Faktur tersimpan\.|Perubahan harga tersimpan\./ });
  const catatan = "Barang yang diterima 9 kg.";

  await expect(harga).toHaveValue("25.200");
  await alasan.fill(catatan);
  await tombol(page, "Pakai Penyesuaian Harga").click();
  await expect(pesan).toHaveText(["Harga Faktur tersimpan. Faktur siap dibayar."]);
  await expect(page.getByText("Siap dibayar", { exact: true })).toBeVisible();
  await expect(bilah.locator("output")).toHaveText("Rp226.800");
  await expect(bilah.getByRole("button")).toHaveText(["Lihat Faktur"]);
  await expect(harga).toHaveValue("25.200");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  await bandingSetelahSimpan(page, info, "simpan");

  await alasan.fill("Alasan diubah tanpa mengubah harga.");
  await expect(pesan).toHaveCount(0);
  await expect(bilah.getByRole("button")).toHaveText(["Batal", "Simpan perubahan"]);
  await tombol(page, "Batal").click();
  await expect(page.getByRole("alertdialog", { name: "Buang perubahan?" })).toBeVisible();
  await tombol(page, "Lanjut mengubah").click();
  await expect(alasan).toHaveValue("Alasan diubah tanpa mengubah harga.");
  await harga.fill("25500");
  await expect(bilah.locator("output")).toHaveText("Rp229.500");
  await bandingSetelahSimpan(page, info, "ubah");
  await tombol(page, "Batal").click();
  await tombol(page, "Buang").click();
  await expect(page).toHaveURL(faktur + "?cek=" + fp.id);
  await expect(harga).toHaveValue("25.200");
  await expect(alasan).toHaveValue(catatan);
  await expect(bilah.locator("output")).toHaveText("Rp226.800");
  await expect(pesan).toHaveCount(0);
  await expect(bilah.getByRole("button")).toHaveText(["Lihat Faktur"]);
  const bayar = page.getByRole("region", { name: "Pembayaran faktur" });
  await bukaDetailDariCekHarga(page, fp);
  await page.getByRole("button", { name: "Cek harga", exact: true }).click();

  await expect(harga).toHaveValue("25.200");
  await harga.fill("25500");
  await alasan.fill("Harga disepakati ulang.");
  await tombol(page, "Simpan perubahan").click();
  await expect(pesan).toHaveText(["Perubahan harga tersimpan."]);
  await expect(bilah.locator("output")).toHaveText("Rp229.500");
  await expect(bilah.getByRole("button")).toHaveText(["Lihat Faktur"]);
  await bukaDetailDariCekHarga(page, fp);
  await expect(bayar.getByText("Siap dibayar", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Cek harga", exact: true }).click();
  await expect(harga).toHaveValue("25.500");
  await expect(bilah.locator("output")).toHaveText("Rp229.500");
  await expect(pesan).toHaveCount(0);
});

test("P14z2 · peraga Batal menjelaskan kapan membuang perubahan", async ({ page }, info) => {
  await tungguFormBahan(page, "buat", () => page.goto("/central-kitchen/bahan-baku/?buat=1"));
  await expect(page.getByLabel("Nama bahan", { exact: true })).toBeEditable();
  await page.goto("/gaya/");
  const contoh = page.getByRole("region", { name: "Tombol bawah" });
  const bilah = contoh.locator("[data-bilah-aksi]");
  await expect(bilah.getByRole("button", { name: "Batal", exact: true }).locator("svg.lucide-x")).toHaveCount(1);
  await expect(bilah.getByRole("button")).toHaveText(["Batal", "Simpan Draf", "Simpan"]);
  await tombol(page, "Batal").click();
  const buang = page.getByRole("alertdialog", { name: "Buang perubahan?" });
  await expect(buang).toBeVisible();
  await banding(page, info, "9", 9);
  await tombol(page, "Lanjut mengubah").click();
  await expect(buang).toHaveCount(0);
});
