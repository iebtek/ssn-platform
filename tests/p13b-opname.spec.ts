import { periksaTabelKartuHP } from "./p35-tabel-kartu";
import { buktiKartu, cekTabelKartu } from "./p22c-bukti";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { aksesProduksi, fixtureProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });

test.afterEach(async ({ page }) => {
  // Biarkan pembacaan ulang jadwal selesai sebelum Playwright menutup halaman.
  await page.unrouteAll({ behavior: "wait" });
});

const opname = "/central-kitchen/stok-opname/";
const rpcJadwal = "**/rest/v1/rpc/ck_opname_hari_ini";
const kartu = (page: Page) => page.getByRole("region", { name: "Opname hari ini", exact: true });
const lipat = (page: Page) => kartu(page).getByRole("button", { name: "Buka atau tutup Opname hari ini" });
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const kunci = "ssn:kartu-ringkas:opname-hari-ini";
const jadwal = (mulai: string, hari: string[] = []) => ({
  setiap: 1, periode: hari.length ? "minggu" : "hari", hari, urutan: "pertama", tanggal: 1, bulanan: "tanggal", mulai,
});

function contoh(lengkap = false) {
  const tanggal = "2026-12-03", lama = "2026-11-30";
  const nama = lengkap
    ? ["Keju Mozzarella", "Saus Sambal", "Botol 150 ml", "Daging Ayam Giling", "Dimsum Ayam", "Plastik Vakum 20×30", "Udang Kupas", "Kulit Pangsit", "Minyak Goreng", "Tepung Terigu"]
    : ["Keju Mozzarella", "Saus Sambal", "Botol 150 ml", "Daging Ayam Giling", "Dimsum Ayam", "Kulit Pangsit", "Tepung Terigu"];
  const baris = nama.map((nama, i) => ({
    jenis_item: i === 1 || (lengkap && i === 4) ? "produk" : "bahan",
    item_id: "uji-" + i,
    nama,
    kategori: (lengkap ? ["Dairy", "Saus", "Packing", "Protein", "Dimsum", "Packing", "Protein"] : ["Dairy", "Saus", "Packing", "Protein", "Dimsum"])[i] ?? "Bahan Kering",
    jadwal: i < 2 ? jadwal(lama, [i ? "Selasa" : "Senin"]) : jadwal(tanggal, nama === "Tepung Terigu" ? [] : [3, 4, 5].includes(i) ? ["Senin", "Kamis"] : ["Kamis"]),
    terakhir: i >= (lengkap ? 7 : 5) ? tanggal : null,
    draf_nomor: null,
    sudah_nomor: i >= (lengkap ? 7 : 5) ? "SO-20261203-001" : null,
  }));
  return { tanggal, baris, draf: null as null | { id: string; nomor: string } };
}

test("P13b · komponen lipat, proporsi, dan keadaan setelah muat ulang", async ({ page }) => {
  await page.route(rpcJadwal, (route) => route.fulfill({ json: contoh() }));
  await page.goto(opname);
  await expect(lipat(page)).toHaveAttribute("aria-expanded", "false");
  await buktiKartu(page, kartu(page), "opname-tutup");
  const segmen = kartu(page).getByRole("img");
  const lebar = await segmen.locator(":scope > span").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
  expect(lebar).toHaveLength(3);
  expect(lebar[0]).toBeCloseTo(lebar[2], 0);
  expect(lebar[1] / lebar[0]).toBeCloseTo(1.5, 1);
  if (page.viewportSize()!.width === 1280) {
    const ukuran = await kartu(page).evaluate((el) => ({ tinggi: el.getBoundingClientRect().height, bayang: getComputedStyle(el).boxShadow }));
    expect(ukuran.tinggi).toBeLessThanOrEqual(84);
    expect(ukuran.bayang).not.toBe("none");
    expect(ukuran.bayang).not.toMatch(/rgb\(255, 0, 0\)|rgb\(230, 0, 0\)/);
  }
  await kartu(page).getByRole("button", { name: "Opname hari ini", exact: true }).click();
  await expect(lipat(page)).toHaveAttribute("aria-expanded", "true");
  await expect(kartu(page).getByText("Keju Mozzarella", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(kartu(page).getByText(/^Terlewat(?:\s*·|$)/).filter({ visible: true }).first()).toBeVisible();
  await expect(kartu(page).getByText("Stok Sistem", { exact: true })).toHaveCount(0);
  if (page.viewportSize()!.width === 1280) {
    const tabel = kartu(page).getByRole("table");
    await expect(tabel.getByRole("columnheader", { name: "Aksi" })).toHaveCount(0);
    await cekTabelKartu(tabel);
  }
  await buktiKartu(page, kartu(page), "opname-buka");
  await page.reload();
  await expect(lipat(page)).toHaveAttribute("aria-expanded", "false");
  await expect(kartu(page).getByRole("table")).toHaveCount(0);
  await lipat(page).click();
  await expect(lipat(page)).toHaveAttribute("aria-expanded", "true");
});

for (const tema of ["light", "dark"] as const) {
  test("P13b · isi kartu berlatar netral · " + tema, async ({ page }) => {
    await page.addInitScript((nilai) => localStorage.setItem("ssn-theme", nilai), tema);
    await page.route(rpcJadwal, (route) => route.fulfill({ json: contoh() }));
    await page.goto(opname);
    await expect(page.locator("html")).toHaveClass(tema === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b)/);
    await lipat(page).click();
    const baris = kartu(page).getByRole("table", { name: "Opname hari ini" }).locator("tbody tr");
    await expect(baris).toHaveCount(7);
    if (tema === "light") await periksaTabelKartuHP(page, kartu(page).getByRole("table", { name: "Opname hari ini" }), "opname", true);
    await expect(baris.first()).toBeVisible();
    await expect.poll(() => baris.evaluateAll((elemen) => {
      const contoh = document.createElement("div");
      contoh.style.backgroundColor = "var(--card)";
      document.body.append(contoh);
      const netral = getComputedStyle(contoh).backgroundColor;
      contoh.remove();
      return netral !== "rgba(0, 0, 0, 0)" &&
        elemen.every((el) => getComputedStyle(el).backgroundColor === netral);
    })).toBe(true);
  });
}

test("P13b · kartu tetap bisa dilipat tanpa penyimpanan dan hilang di Stok Terbuang", async ({ page }) => {
  await page.addInitScript((key) => {
    for (const metode of ["getItem", "setItem"] as const) {
      const asli = Storage.prototype[metode];
      Object.defineProperty(Storage.prototype, metode, { value(this: Storage, k: string, nilai?: string) {
        if (k === key) throw Error("Penyimpanan diblokir");
        return Reflect.apply(asli, this, [k, nilai]);
      } });
    }
  }, kunci);
  let isi = true;
  await page.route(rpcJadwal, (route) => route.fulfill({ json: isi ? contoh() : { ...contoh(), baris: [] } }));
  await page.goto(opname);
  await lipat(page).click();
  await expect(lipat(page)).toHaveAttribute("aria-expanded", "true");
  isi = false;
  await page.reload();
  await expect(kartu(page).getByText("Tidak ada jadwal opname hari ini")).toHaveCount(0);
  await expect(lipat(page)).toHaveCount(0);
  await expect(kartu(page).getByRole("paragraph").filter({ hasText: /^0 sudah$/ })).toBeVisible();
  await page.goto("/central-kitchen/stok-terbuang/");
  await expect(page.getByRole("heading", { name: "Stok Terbuang" })).toBeVisible();
  await expect(kartu(page)).toHaveCount(0);
});

test("P13b · satu kotak galat dan Coba lagi memulihkan daftar serta jadwal", async ({ page }) => {
  let daftarPulih = false;
  let jadwalPulih = false;
  let bacaDaftar = 0;
  await page.route("**/rest/v1/ck_stok_opname?*", (route) => {
    bacaDaftar++;
    return daftarPulih ? route.fulfill({ json: [{
      id: "e40ac521-9a93-4833-adcc-8821053502bc", nomor: "SO-UJI-P13B", tanggal: "2026-12-03",
      dibuat_pada: "2026-12-03T00:00:00Z", status: "Draf",
    }] }) : route.abort("internetdisconnected");
  });
  await page.route(rpcJadwal, (route) =>
    jadwalPulih ? route.fulfill({ json: contoh() }) : route.abort("internetdisconnected"));
  const cobaLagi = page.getByRole("button", { name: "Coba lagi", exact: true });
  const galat = page.getByRole("alert").filter({ has: cobaLagi });
  const coba = () => galat.getByRole("button", { name: "Coba lagi", exact: true }).click();
  const nomor = page.getByRole("cell", { name: "SO-UJI-P13B", exact: true });

  await page.goto(opname);
  await expect(galat).toHaveCount(1);
  await expect(galat).toContainText("Data belum berhasil dimuat");
  await expect(kartu(page)).toHaveCount(0);

  daftarPulih = true;
  await coba();
  await expect(nomor).toBeVisible();
  await expect(galat).toHaveCount(1);
  await expect(kartu(page)).toHaveCount(0);
  const sebelum = bacaDaftar;

  jadwalPulih = true;
  await coba();
  await expect(nomor).toBeVisible();
  await expect(kartu(page)).toBeVisible();
  await expect(galat).toHaveCount(0);
  expect(bacaDaftar).toBeGreaterThan(sebelum);
});

async function api() {
  const kode = randomUUID().slice(0, 7);
  const sesi = await sesiUji("qa-p13b-" + kode, "owner", true);
  return { ...aksesProduksi(sesi.access_token), kode, token: sesi.access_token };
}

type SumberUji = ReturnType<typeof contoh>;
async function batasiJadwal(page: Page, ids: string[], draf: SumberUji["draf"] = null) {
  await page.route(rpcJadwal, async (route) => {
    const response = await route.fetch();
    if (!response.ok()) return route.fulfill({ response });
    const json = await response.json() as SumberUji;
    json.baris = json.baris.filter((b) => ids.includes(b.item_id));
    json.draf = draf;
    await route.fulfill({ response, json });
  });
}

test("P13b · jadwal mengisi bahan dan produk, lalu final menghitung Sudah", async ({ page }) => {
  const f = await fixtureProduksi();
  const uji = await api();
  const nama = "Keju Uji " + uji.kode;
  const hariLalu = new Date(hariProduksi + "T00:00:00Z");
  hariLalu.setUTCDate(hariLalu.getUTCDate() - 1);
  const kemarin = hariLalu.toISOString().slice(0, 10);
  const hari = new Intl.DateTimeFormat("id", { weekday: "long", timeZone: "UTC" }).format(hariLalu);
  const bahan = await uji.rpc<string>("ck_simpan_bahan", {
    nama, sku: "P13B-" + uji.kode, monitor: true, frekuensi_opname: jadwal(kemarin, [hari]), satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
  });
  const balasan = await page.request.post(process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/rpc/ck_ubah_jadwal_opname_produk", {
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + uji.token },
    data: { p_produk_id: f.produkId, p_jadwal: jadwal(hariProduksi) },
  });
  expect(balasan.ok(), await balasan.text()).toBe(true);
  await batasiJadwal(page, [bahan, f.produkId]);
  await page.goto(opname);
  await tombol(page, "Opname sekarang · 2 barang").click();
  await expect(page.getByRole("status").filter({ hasText: "2 barang dari jadwal hari ini ditambahkan." })).toBeVisible();
  await expect(page.getByText("2 dari jadwal hari ini", { exact: true })).toBeVisible();
  const blok = (n: string) => page.locator("[data-opname-barang]").filter({ has: page.getByText(n, { exact: true }) }).filter({ visible: true });
  await expect(blok(nama).getByText("Terlewat", { exact: true })).toBeVisible();
  await expect(blok(f.nama).getByText("Jadwal hari ini", { exact: true })).toBeVisible();
  await blok(nama).getByRole("textbox", { name: "g", exact: true }).fill("10");
  await blok(f.nama).getByRole("textbox", { name: "Stok fisik Belum dikemas · " + f.nama }).fill("20");
  const varian = blok(f.nama).getByRole("textbox", { name: /^Stok fisik/ }).nth(1);
  await expect(varian).toHaveValue("");
  await tombol(page, "Simpan Final").click();
  await tombol(page, "Ya, simpan").click();
  await expect(page.getByRole("status").filter({ hasText: "tersimpan." })).toBeVisible();
  await expect(page.getByText("2 dari jadwal hari ini", { exact: true })).toHaveCount(0);
  const nomor = await page.getByLabel("Nomor dokumen", { exact: true }).inputValue();
  const linkKembali = () => page.getByRole("link", { name: "Kembali ke Stok Opname" }).click();
  await linkKembali();
  await expect(kartu(page).getByRole("img")).toHaveAccessibleName(/1 sudah, 0 draf, 0 belum, 0 terlewat/);
  if (page.viewportSize()!.width === 1280) {
    await lipat(page).click();
    await expect(kartu(page).getByRole("table").getByRole("row").filter({ hasText: f.nama })).toContainText(nomor);
  }
  const tombolAksi = page.getByRole("button", { name: new RegExp("^(Void|Aksi) " + nomor + "$") });
  await expect(tombolAksi).toBeVisible();
  const labelAksi = await tombolAksi.getAttribute("aria-label");
  await tombolAksi.click();
  if (labelAksi === "Aksi " + nomor) {
    await page.getByRole("menuitem", { name: "Void", exact: true }).click();
  }
  await page.getByLabel("Alasan Void").fill("Uji pembaruan jadwal");
  await page.getByRole("alertdialog").getByRole("button", { name: "Void dokumen", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: nomor + " dibatalkan." })).toBeVisible();
  await expect(kartu(page).getByRole("img")).toHaveAccessibleName(/0 sudah, 0 draf, 1 belum, 1 terlewat/);
});

test("P13b · lanjutkan Draf menambah kelompok yang kurang tanpa mengganti nilai", async ({ page }) => {
  const uji = await api();
  const nama = ["Garam Draf ", "Tepung Baru "].map((n) => n + uji.kode);
  const ids: string[] = [];
  for (const n of nama) ids.push(await uji.rpc<string>("ck_simpan_bahan", {
    nama: n, sku: n.replaceAll(" ", "-"), monitor: true, frekuensi_opname: jadwal(hariProduksi), satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
  }));
  const draf = await uji.rpc<{ id: string; nomor: string }>("ck_simpan_opname", {
    tanggal: hariProduksi, draf: true, baris: [{ item_id: ids[0], rincian_satuan: { g: 8 } }],
  });
  try {
    await batasiJadwal(page, ids, draf);
    await page.goto(opname);
    await tombol(page, "Lanjutkan " + draf.nomor).click();
    await expect(page.getByRole("status").filter({ hasText: "1 barang dari jadwal hari ini ditambahkan." })).toBeVisible();
    await expect(page.getByText("2 dari jadwal hari ini", { exact: true })).toBeVisible();
    const blok = (n: string) => page.locator("[data-opname-barang]").filter({ has: page.getByText(n, { exact: true }) }).filter({ visible: true });
    await expect(blok(nama[0]).getByRole("textbox", { name: "g", exact: true })).toHaveValue("8");
    await blok(nama[1]).getByRole("button", { name: "Hapus " + nama[1] }).click();
    await expect(page.getByText("1 dari jadwal hari ini", { exact: true })).toBeVisible();
  } finally {
    await uji.rpc("ck_hapus_opname_draf", { id: draf.id });
  }
});

async function banding(asli: Locator, mock: Locator, kanvas: Page, nama: string, batas?: number) {
  const [kiri, kanan] = await Promise.all([asli.screenshot({ animations: "disabled" }), mock.screenshot({ animations: "disabled" })]);
  const hasil = await kanvas.evaluate(async ({ a, b, batas }) => {
    const gambar = await Promise.all([a, b].map(async (data) => {
      const img = new Image();
      img.src = "data:image/png;base64," + data;
      await img.decode();
      return img;
    }));
    const canvas = document.createElement("canvas");
    canvas.width = gambar[0].width + gambar[1].width + 16;
    canvas.height = Math.min(batas ?? Infinity, Math.max(gambar[0].height, gambar[1].height)) + 30;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#f0f0f0";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#171717";
    ctx.font = "14px sans-serif";
    ctx.fillText("Aplikasi", 8, 20);
    ctx.fillText("Mockup", gambar[0].width + 24, 20);
    ctx.drawImage(gambar[0], 0, 30);
    ctx.drawImage(gambar[1], gambar[0].width + 16, 30);
    return canvas.toDataURL().split(",")[1];
  }, { a: kiri.toString("base64"), b: kanan.toString("base64"), batas });
  const lokasi = "docs/modul/produksi-ck/qa-screenshot/p13b";
  await mkdir(lokasi, { recursive: true });
  await writeFile(lokasi + "/banding-" + nama + ".png", Buffer.from(hasil, "base64"));
}

test("P13b · tangkapan banding mockup", async ({ page, context, browserName }) => {
  const hanyaDibuka = process.env.P13B_GAMBAR === "dibuka";
  test.skip((!hanyaDibuka && process.env.P13B_GAMBAR !== "1") || browserName !== "chromium");
  const lebar = page.viewportSize()!.width;
  const hp = lebar === 360;
  const mock = await context.newPage();
  const kanvas = await context.newPage();
  await mock.goto(pathToFileURL(resolve("docs/modul/produksi-ck/referensi-opname-hari-ini/mockup-opname-hari-ini.html")).href);
  await mock.addStyleTag({ content: `
    #kartu-laptop [hidden], #hp-tutup [hidden], #hp-draf [hidden] { display: none !important }
    #kartu-laptop .tb, #hp-buka .gulir { background: var(--card); }
    #hp-buka .gulir { padding-inline: 12px; margin-inline: 16px; border: 1px solid var(--border); border-radius: 8px; }
  ` });
  const dataMock = contoh(true);
  if (!hanyaDibuka) {
    const uji = await api();
    const buatBahan = (nama: string, unit: string, tambahan?: { satuan: string; konversi_ke_dasar: number }) =>
      uji.rpc<string>("ck_simpan_bahan", {
        nama: nama + " " + uji.kode, sku: "P13B-" + uji.kode + "-" + nama.replaceAll(" ", "-"),
        satuan: [{ satuan: unit, konversi_ke_dasar: 1 }, ...(tambahan ? [tambahan] : [])],
      });
    const f = await fixtureProduksi(100, "Saus Sambal");
    const g = await fixtureProduksi(100, "Dimsum Ayam");
    const id = [
      await buatBahan(dataMock.baris[0].nama, "g", { satuan: "kg", konversi_ke_dasar: 1000 }),
      f.produkId,
      await buatBahan(dataMock.baris[2].nama, "pcs", { satuan: "dus", konversi_ke_dasar: 100 }),
      await buatBahan(dataMock.baris[3].nama, "kg"),
      g.produkId,
      await buatBahan(dataMock.baris[5].nama, "lembar"),
      await buatBahan(dataMock.baris[6].nama, "kg"),
    ];
    id.forEach((item, i) => { dataMock.baris[i].item_id = item; });
  }
  let mode: "normal" | "draf" | "kosong" = "normal";
  await page.route(rpcJadwal, (route) => {
    const data = mode === "kosong" ? { ...dataMock, tanggal: "2026-12-04", baris: [] } : mode === "draf" ? {
      ...dataMock, draf: { id: "uji-draf", nomor: "SO-20261203-002" },
      baris: dataMock.baris.map((b, i) => [2, 3, 6].includes(i) ? { ...b, draf_nomor: "SO-20261203-002" } : b),
    } : dataMock;
    return route.fulfill({ json: data });
  });
  for (const tema of ["terang", "gelap"]) {
    await page.goto(opname);
    await page.evaluate(({ gelap, key }) => {
      localStorage.setItem("ssn-theme", gelap ? "dark" : "light");
      localStorage.removeItem(key);
    }, { gelap: tema === "gelap", key: kunci });
    await mock.getByRole("button", { name: tema === "gelap" ? "Gelap" : "Terang", exact: true }).click();
    const simpan = (asli: Locator, target: string, nama: string, batas?: number) =>
      banding(asli, mock.locator(target), kanvas, nama + "-" + lebar + "-" + tema, batas);
    mode = "normal";
    await page.goto(opname);
    const laptop = mock.locator("#kartu-laptop");
    const lipatMock = laptop.getByRole("button", { name: "Buka atau tutup daftar opname hari ini" });
    if (await lipatMock.getAttribute("aria-expanded") === "true") await lipatMock.click();
    if (hanyaDibuka) {
      await lipat(page).click();
      if (!hp) await lipatMock.click();
      await simpan(kartu(page), hp ? "#hp-buka" : "#kartu-laptop", "dibuka");
      continue;
    }
    await simpan(kartu(page), hp ? "#hp-tutup" : "#kartu-laptop", "tertutup");
    if (!hp) {
      await lipat(page).click();
      await lipatMock.click();
      await simpan(kartu(page), "#kartu-laptop", "dibuka");
    } else {
      await lipat(page).click();
      await simpan(kartu(page), "#hp-buka", "dibuka");
      await page.evaluate((key) => localStorage.removeItem(key), kunci);
      mode = "draf";
      await page.reload();
      await expect(kartu(page).getByText("Lanjutkan SO-20261203-002")).toBeVisible();
      await simpan(kartu(page), "#hp-draf", "draf");
      mode = "kosong";
      await page.reload();
      await expect(kartu(page).getByText("Tidak ada jadwal opname hari ini")).toHaveCount(0);
      await simpan(kartu(page), "#hp-kosong", "kosong");
    }
    mode = "normal";
    await page.evaluate((key) => localStorage.removeItem(key), kunci);
    await page.reload();
    await tombol(page, "Opname sekarang · 7 barang").click();
    const rincian = page.getByRole("heading", { name: "Rincian Barang", exact: true }).locator("xpath=ancestor::*[@data-slot='card'][1]");
    await expect(rincian.getByText("7 dari jadwal hari ini")).toBeVisible();
    if (hp) await page.setViewportSize({ width: lebar, height: 1600 });
    await simpan(rincian, hp ? ".hp:has(.blok) .content" : ".fsec:has(#form-laptop)", "form", hp ? 640 : 740);
    if (hp) await page.setViewportSize({ width: lebar, height: 900 });
  }
});
