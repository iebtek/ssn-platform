import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { cocokkanNota, type BarisFakturNota, type HasilNota } from "../packages/domain/src/nota";
import { portJalur } from "../scripts/lokal/port.mjs";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran } from "./local-auth.mjs";
import { lampirkanNotaUji } from "./p14b-nota-fixture";

const faktur = "/central-kitchen/faktur-pembelian/";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const terlihat = (locator: Locator) => locator.filter({ visible: true });

function SQL<T>(query: string, payload: object): T {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api) {
    throw Error("Fixture P14z3 memerlukan database lokal jalur tes.");
  }
  const input = Buffer.from(JSON.stringify(payload)).toString("base64");
  const hasil = execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id,
    "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: "with uji as (select convert_from(decode('" + input + "','base64'),'UTF8')::jsonb as d) " + query,
    encoding: "utf8", stdio: ["pipe", "pipe", "pipe"],
  });
  return JSON.parse(hasil);
}

async function gambar(page: Page, info: TestInfo, layar: "A" | "B" | "C" | "D" | "E", layarApp?: Locator) {
  const url = process.env.P14Z3_MOCKUP;
  const width = page.viewportSize()!.width;
  if (!url || !info.project.name.startsWith("chromium") ||
    (width === 360 && !["C", "E"].includes(layar))) return;
  const folder = "docs/modul/finance/qa-screenshot/p14z3";
  await mkdir(folder, { recursive: true });
  const viewport = page.viewportSize()!;
  if (layar !== "A") {
    await page.setViewportSize({ width, height: width === 360 ? 920 : 980 });
    await layarApp?.evaluate((el) => el.scrollIntoView({ block: "center" }));
  }
  const aplikasi = await (layar === "A" && layarApp ? layarApp : page)
    .screenshot({ animations: "disabled", scale: "css" })
    .finally(() => page.setViewportSize(viewport));
  const mock = await page.context().newPage();
  try {
    await mock.setViewportSize({ width: 1440, height: 1000 });
    await mock.goto(url);
    const section = mock.locator(".screen").nth("ABCDE".indexOf(layar));
    const contoh = await section.locator(".satlist, .desk, .hp").first().screenshot();
    await mock.setContent(`<style>body{margin:0;font:16px system-ui}main{display:flex;align-items:start;gap:12px;width:max-content;background:#eee;padding:8px}img{display:block}h2{font-size:16px;margin:0 0 6px}</style><main>
      <section><h2>Mockup ${layar}</h2><img src="data:image/png;base64,${contoh.toString("base64")}"></section>
      <section><h2>Aplikasi ${width} px</h2><img src="data:image/png;base64,${aplikasi.toString("base64")}"></section></main>`);
    await mock.locator("main").screenshot({ path: `${folder}/banding-${layar}-${width}.png` });
  } finally { await mock.close(); }
}

async function buktiIntegrasi(page: Page, info: TestInfo, tahap: string) {
  if (process.env.P14Z3_INTEGRASI !== "1" || !info.project.name.startsWith("chromium")) return;
  const folder = "docs/modul/finance/qa-screenshot/p14z3";
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: `${folder}/${tahap}-${page.viewportSize()!.width}.png`, animations: "disabled" });
}

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });
test.beforeEach(async ({ page }) => page.addInitScript(() => localStorage.setItem("ssn-theme", "light")));

test("P14z3 · Faktur beda satuan, isi aktual, dan cek harga per satuan", async ({ page, browser }, info) => {
  const manual = process.env.P14Z3_UJI_OWNER === "1";
  if (manual) test.setTimeout(0);
  const desktop = page.viewportSize()!.width >= 640;
  const kode = randomUUID().slice(0, 5);
  const owner = await sesiUji("qa-p14z3-" + kode, "owner", true);
  const { rpc, permintaan, saldo } = aksesProduksi(owner.access_token);
  const telur = "Telur Uji " + kode;
  const serai = "Serai Uji " + kode;
  const satuan = (nama: string, faktor: number) => ({ satuan: nama, konversi_ke_dasar: faktor });
  const [pemasok, telurId, seraiId] = await Promise.all([
    rpc<string>("ck_simpan_supplier", { nama: "Pemasok Uji " + kode, telepon: "uji" }),
    rpc<string>("ck_simpan_bahan", { nama: telur, sku: "Z3-T-" + kode,
      satuan: [satuan("butir", 1), satuan("kg", 16), satuan("peti", 240)] }),
    rpc<string>("ck_simpan_bahan", { nama: serai, sku: "Z3-S-" + kode, satuan: [satuan("kg", 1)] }),
  ]);
  const po = await rpc<{ id: string }>("ck_simpan_po", { tanggal: hariProduksi, supplier_id: pemasok, baris: [
    { bahan_id: telurId, satuan: "butir", qty: 160, harga_satuan: 1000 },
    { bahan_id: seraiId, satuan: "kg", qty: 2, harga_satuan: 15000 },
  ] });
  const konteks = await browser.newContext({ ...info.project.use, storageState: await storagePeran("owner") });
  try {
    const cek = await konteks.newPage();
    await cek.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    if (process.env.P14Z3_MOCKUP && desktop) {
      await cek.goto("/central-kitchen/bahan-baku/");
      await cek.getByLabel("Cari", { exact: true }).fill(telur);
      await tombol(cek, "Ubah " + telur).click();
      await gambar(cek, info, "A", cek.getByRole("table", { name: "Satuan bahan" }));
    }

    // Supaya pembacaan terkontrol, request Edge diganti hasil baca lokal di bawah.
    await page.route("**/functions/v1/nota-baca", (r) => r.fulfill({ json: {} }));
    await page.goto(faktur + "?po=" + po.id);
    const tabel = page.getByRole("table", { name: "Penerimaan Faktur" });
    const barisTelur = tabel.getByTestId("baris-barang").filter({ hasText: telur });
    const barisSerai = tabel.getByTestId("baris-barang").filter({ hasText: serai });
    await expect(terlihat(page.getByRole("textbox", { name: "Isi sebenarnya", exact: true }))).toHaveCount(0);
    await barisTelur.getByRole("combobox", { name: "Satuan", exact: true }).click();
    await page.getByRole("option", { name: "kg", exact: true }).click();
    await barisTelur.getByLabel("Diterima", { exact: true }).fill("10");
    const isi = terlihat(page.getByRole("textbox", { name: "Isi sebenarnya", exact: true }));
    await expect(isi).toHaveValue("");
    await expect(barisTelur.locator("input[aria-label=\"Harga Beli\"]")).toHaveValue("Rp16.000");
    await expect(terlihat(page.getByText(/perkiraan 160/))).toBeVisible();
    await isi.fill("158");
    await barisSerai.getByLabel("Diterima", { exact: true }).fill("2");
    await expect(barisTelur.locator("input[aria-label=Sisa]")).toHaveValue("2");
    await expect(barisTelur.locator("input[aria-label=\"Harga Beli\"]")).toHaveValue("Rp15.800");
    await expect(barisTelur.locator("input[aria-label=\"Total (Rp)\"]")).toHaveValue("Rp158.000");
    if (!desktop) await expect(barisTelur.getByText("Harga beli Rp15.800/kg · Total Rp158.000", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Ringkasan").locator("output")).toHaveText("Rp188.000");
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
    await lampirkanNotaUji(page);
    const kartu = desktop ? tabel : barisTelur;
    await gambar(page, info, desktop ? "B" : "C", kartu);
    if (desktop) await gambar(page, info, "C", tabel);
    const simpan = page.waitForResponse((r) => r.url().endsWith("/rpc/ck_simpan_faktur") && r.ok());
    await tombol(page, "Simpan Final").click();
    await tombol(page, "Ya, Simpan").click();
    const { id } = await (await simpan).json();
    expect(await saldo(telurId)).toBe(158);

    const { sub: pelaku } = JSON.parse(Buffer.from(owner.access_token.split(".")[1], "base64url").toString()) as { sub: string };
    const upaya = SQL<{ upaya: string; baris: BarisFakturNota[] }>("select public.nota_mulai(d) from uji;", { id, pelaku });
    const hasil: HasilNota = {
      total: 280000, yakin: 1,
      baris: [
        { nama: telur, satuan: "kg", jumlah: 10, harga: 25200, subtotal: 252000 },
        { nama: serai, satuan: "ikat", jumlah: 4, harga: 7000, subtotal: 28000 },
      ],
    };
    const cocok = cocokkanNota(upaya.baris, hasil);
    expect(SQL<boolean>("select to_jsonb(public.nota_selesai(d)) from uji;", {
      upaya: upaya.upaya, penyebab: "berhasil", hasil, alasan: cocok.alasan, kecocokan: cocok.baris,
    })).toBe(true);

    await cek.goto(faktur + "?cek=" + id);
    const harga = (nama: string) => terlihat(cek.getByLabel("Penyesuaian Harga Satuan " + nama, { exact: true }));
    await expect(harga(telur)).toHaveValue("25.200");
    await expect(terlihat(cek.getByText("Satuan kg · isi sebenarnya 158 butir", { exact: true }))).toBeVisible();
    await expect(terlihat(cek.getByText(/Rp1\.000\/butir × 15,8/))).toBeVisible();
    const perbandingan = desktop ? cek.getByRole("table", { name: "Perbandingan harga nota" })
      : cek.getByRole("list", { name: "Perbandingan harga nota" });
    const hargaTelur = perbandingan.getByRole(desktop ? "row" : "listitem").filter({ hasText: telur });
    await expect(hargaTelur.getByText("+Rp94.000", { exact: true })).toBeVisible();
    await expect(terlihat(cek.getByText("= Rp252.000", { exact: true }))).toBeVisible();
    await expect(terlihat(cek.getByText("Satuan nota beda (ikat)", { exact: true }))).toBeVisible();
    await expect(tombol(cek, "Tambah satuan ikat").filter({ visible: true })).toBeDisabled();
    if (manual) {
      await cek.bringToFront();
      await cek.pause();
      return;
    }
    await terlihat(cek.getByLabel("Konversi satuan nota " + serai, { exact: true })).fill("0,5");
    if (desktop && process.env.P14Z3_MOCKUP) {
      await harga(serai).fill("14000");
      await cek.getByLabel("Alasan", { exact: true }).fill("Harga telur naik. Dua ikat serai setara satu kg.");
      await gambar(cek, info, "D", perbandingan);
      await harga(serai).fill("15000");
    }
    await terlihat(tombol(cek, "Tambah satuan ikat")).click();
    await expect(harga(serai)).toHaveValue("14.000");
    await expect(cek.getByText("Satuan nota beda (ikat)", { exact: true })).toHaveCount(0);
    await expect(terlihat(cek.getByText("= Rp28.000", { exact: true }))).toBeVisible();
    await expect(cek.getByLabel("Ringkasan").locator("output")).toHaveText("Rp280.000");
    await expect.poll(() => cek.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
    await expect.poll(() => harga(telur).evaluate((el) => {
      const pembungkus = el.parentElement!;
      return (pembungkus.textContent ?? "").includes("/kg") && pembungkus.scrollWidth === pembungkus.clientWidth;
    })).toBe(true);
    if (desktop) {
      await expect(perbandingan.getByRole("columnheader", { name: "Penyesuaian Harga Satuan", exact: true })).toBeVisible();
      await expect(perbandingan.getByText("total PO", { exact: true })).toBeVisible();
      await expect(perbandingan.getByText("total bayar", { exact: true })).toBeVisible();
    } else {
      await expect(cek.getByText("Penyesuaian Harga Satuan · per kg", { exact: false }).filter({ visible: true })).toHaveCount(2);
    }
    await gambar(cek, info, "E", perbandingan);

    await harga(telur).fill("26000");
    await expect(terlihat(cek.getByText("= Rp260.000", { exact: true }))).toBeVisible();
    await expect(cek.getByLabel("Ringkasan").locator("output")).toHaveText("Rp288.000");
    await harga(telur).fill("25200");
    const bilah = cek.getByRole("region", { name: "Ringkasan", exact: true });
    const total = bilah.locator("output");
    const alasan = cek.getByRole("textbox", { name: "Alasan", exact: true });
    const pesan = cek.getByRole("status").filter({ hasText: /Harga Faktur tersimpan|Perubahan harga tersimpan|Satuan nota ditambahkan/ });
    const lihat = tombol(cek, "Lihat Faktur");
    await alasan.fill("Isi dan harga sesuai nota uji.");
    await tombol(cek, "Pakai Penyesuaian Harga").click();
    await expect(pesan).toHaveText(["Harga Faktur tersimpan. Faktur siap dibayar."]);
    await expect(total).toHaveText("Rp280.000");
    await expect(bilah.getByRole("button")).toHaveText(["Lihat Faktur"]);
    await buktiIntegrasi(cek, info, "sesudah-simpan");

    await harga(telur).fill("26000");
    await alasan.fill("Harga sedang dikoreksi.");
    await expect(pesan).toHaveCount(0);
    await expect(total).toHaveText("Rp288.000");
    await expect(bilah.getByRole("button")).toHaveText(["Batal", "Simpan perubahan"]);
    await tombol(cek, "Batal").click();
    await tombol(cek, "Lanjut mengubah").click();
    await expect(harga(telur)).toHaveValue("26.000");
    await tombol(cek, "Batal").click();
    await tombol(cek, "Buang").click();
    await expect(total).toHaveText("Rp280.000");
    await expect(harga(telur)).toHaveValue("25.200");
    await expect(alasan).toHaveValue("Isi dan harga sesuai nota uji.");
    await expect(lihat).toBeVisible();

    await harga(telur).fill("26000");
    await alasan.fill("Harga akhir disepakati Rp26.000/kg.");
    await tombol(cek, "Simpan perubahan").click();
    await expect(pesan).toHaveText(["Perubahan harga tersimpan."]);
    await expect(total).toHaveText("Rp288.000");
    await expect(bilah.getByRole("button")).toHaveText(["Lihat Faktur"]);
    await buktiIntegrasi(cek, info, "sesudah-simpan-ulang");
    await lihat.click();
    await expect(cek).toHaveURL(faktur + "?id=" + id);
    const bayar = cek.getByRole("region", { name: "Pembayaran faktur" });
    await expect(bayar.getByText("Siap dibayar", { exact: true })).toBeVisible();
    await expect(cek.getByRole("region", { name: "Ringkasan", exact: true }).locator("output")).toHaveText("Rp288.000");
    await bayar.getByRole("link", { name: "Cek harga", exact: true }).click();
    await expect(cek).toHaveURL(faktur + "?cek=" + id);
    await expect(harga(telur)).toHaveValue("26.000");
    await expect(total).toHaveText("Rp288.000");
    await expect(pesan).toHaveCount(0);
    const unit = await (await permintaan("ck_bahan_satuan?bahan_id=eq." + seraiId + "&satuan=eq.ikat")).json();
    expect(unit[0].konversi_ke_dasar).toBe(0.5);
    expect(await saldo(telurId)).toBe(158);
  } finally { await konteks.close(); }
});

test("P14z3 · harga dari foto tanpa PO mengikuti satuan dan isi aktual, lalu bisa diisi manual", async ({ page }) => {
  const kode = randomUUID().slice(0, 5);
  const { access_token: token } = await sesiUji("qa-p14z3-nota-" + kode, "owner", true);
  const { rpc } = aksesProduksi(token);
  const nama = "Telur Nota " + kode;
  const supplier = "Pemasok Nota " + kode;
  await Promise.all([
    rpc<string>("ck_simpan_supplier", { nama: supplier, telepon: "uji" }),
    rpc<string>("ck_simpan_bahan", { nama, sku: "Z3-N-" + kode,
      satuan: [{ satuan: "butir", konversi_ke_dasar: 1 }, { satuan: "kg", konversi_ke_dasar: 16 }] }),
  ]);
  await page.route("**/functions/v1/nota-baca", (r) => r.fulfill({ json: {
    hasil: { total: 160000, yakin: 1, baris: [{ nama, satuan: "butir", jumlah: 160, harga: 1000, subtotal: 160000 }] },
  } }));
  await page.goto(faktur);
  await tombol(page, "Buat dokumen").click();
  await page.getByRole("combobox", { name: "Supplier", exact: true }).click();
  await page.getByRole("option", { name: supplier, exact: true }).click();
  await tombol(page, "Atur Barang").click();
  const pemilih = page.getByRole("dialog", { name: "Atur Barang" });
  await pemilih.getByLabel("Cari barang").fill(nama);
  await pemilih.getByRole("checkbox", { name: nama, exact: false }).check();
  await tombol(page, "Terapkan").click();
  await page.getByRole("combobox", { name: "Satuan", exact: true }).click();
  await page.getByRole("option", { name: "kg", exact: true }).click();
  await page.getByLabel("Diterima", { exact: true }).fill("10");
  await lampirkanNotaUji(page);
  const harga = page.getByLabel("Harga Beli", { exact: true });
  await expect(harga).toHaveValue("Rp16.000");
  const isi = terlihat(page.getByRole("textbox", { name: "Isi sebenarnya", exact: true }));
  await isi.fill("158");
  await expect(harga).toHaveValue("Rp15.800");
  await harga.fill("17000");
  await isi.fill("150");
  await expect(harga).toHaveValue("Rp17.000");
});
