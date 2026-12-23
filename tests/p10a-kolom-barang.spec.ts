import { buktiP45 } from "./p45-bukti";
import { fixtureRencana } from "./fixture-produksi-db";
import { randomUUID } from "node:crypto";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { sesiUji, storagePeran } from "./local-auth.mjs";
import { terbuangDenganFoto, unggahFotoUji } from "./p5-foto-fixture.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")), colorScheme: "light" });

async function contohStok(jenis: "opname" | "terbuang") {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !/^http:\/\/127\.0\.0\.1:(54321|60101|60201|60301|60401|60501|60601|60701|60801)$/.test(url))
    throw Error("P10a memakai Supabase lokal.");
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p10a-" + kode, "owner", true);
  async function baca(path: string, body?: unknown) {
    const respons = await fetch(url + "/rest/v1/" + path, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: "Bearer " + sesi.access_token,
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const hasil = await respons.json();
    expect(respons.ok, path.split("?")[0] + " · " + (hasil?.message ?? respons.status)).toBe(true);
    return hasil;
  }
  const panggil = Object.assign(baca, { foto: (path: string) => unggahFotoUji(url, sesi, path) });
  const rpc = (nama: string, data: unknown) => panggil("rpc/ck_" + nama, { data });
  const nama = ["Tepung " + kode, "Kencur " + kode];
  const item = await Promise.all(nama.map((namaBahan, i) => rpc("simpan_bahan", {
    nama: namaBahan, sku: "P10A-" + kode + "-" + i,
    satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
  })));
  const tanggal = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
  const opname = item.map((item_id) => ({ item_id, rincian_satuan: { g: 10 } }));
  const baris = jenis === "opname" ? opname : item.map((item_id) => ({
    item_id, satuan: "g", qty: 1, alasan: "Rusak",
  }));
  if (jenis === "terbuang") await rpc("simpan_opname", { tanggal, baris: opname });
  const dokumen = jenis === "opname" ? await rpc("simpan_opname", { tanggal, baris })
    : await terbuangDenganFoto(panggil, { tanggal, baris });
  await rpc("void_" + jenis, { id: dokumen.id, alasan_void: "Uji P10a" });
  const lain = await rpc("simpan_" + jenis, { tanggal, draf: true, baris: baris.slice(0, 1) });
  return { dokumen, lain, nama };
}

async function tangkap(page: Page, slug: string) {
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (process.env.P10A_GAMBAR)
    await page.screenshot({
      path: "docs/modul/produksi-ck/qa-screenshot/p10a/" + slug + "-" + lebar + ".png",
      animations: "disabled", scale: "css",
    });
}

async function buktiCari(page: Page, tanda: Locator, total: Locator, slug: string) {
  await tanda.scrollIntoViewIfNeeded();
  if (process.env.P10A_GAMBAR && page.viewportSize()!.width === 360) {
    // Sisakan ruang untuk kolom Aksi yang tetap berada di tepi kanan.
    const tampil = (sasaran: Locator) => sasaran.evaluate((el) => {
      const wadah = el.closest("[data-slot=table-container]")!;
      const aksi = wadah.querySelector("thead tr > :last-child")!;
      wadah.scrollLeft += Math.max(0, el.getBoundingClientRect().right - aksi.getBoundingClientRect().left + 4);
    });
    await tampil(tanda);
    await tangkap(page, slug);
    await tampil(total);
    await tangkap(page, slug + "-total");
  } else {
    await tangkap(page, slug);
  }
}

for (const jenis of ["opname", "terbuang"] as const) {
  test("P10a · barang, pencarian, dan ikon mata Stok " + jenis, async ({ page }) => {
    const { dokumen, lain, nama } = await contohStok(jenis);
    await page.goto("/central-kitchen/stok-" + jenis + "/");
    const tabel = page.getByRole("table");
    const cari = page.getByPlaceholder("Cari nomor atau barang…");
    const statusDiDepan = jenis === "terbuang" && page.viewportSize()!.width < 768;
    const indeksBarang = statusDiDepan ? 3 : 2;
    const indeksTotal = statusDiDepan ? 4 : 3;
    await expect(tabel.getByRole("columnheader")).toHaveText(statusDiDepan
      ? ["Nomor", "Status", "Tanggal", "Barang", "Total barang", "Aksi"]
      : ["Nomor", "Tanggal", "Barang", "Total barang", "Status", "Aksi"]);
    if (jenis === "opname") {
      await page.getByRole("button", { name: /^Kolom/ }).click();
      await expect(page.getByRole("option", { name: "Barang", exact: true })).toHaveAttribute("aria-checked", "true");
      await expect(page.getByRole("option", { name: "Total barang", exact: true })).toHaveAttribute("aria-checked", "true");
      await page.keyboard.press("Escape");
    }
    const nomor = (nilai: string) => tabel.getByRole("row").filter({ has: page.getByRole("cell", { name: nilai, exact: true }) });
    await expect(nomor(lain.nomor).getByRole("button", { name: "Aksi " + lain.nomor, exact: true })).toBeVisible();
    const baris = nomor(dokumen.nomor);
    const sel = baris.getByRole("cell");
    await expect(sel.nth(indeksBarang)).toHaveText(nama.join(", "));
    await cari.fill(nama[1].toUpperCase());
    await expect(nomor(lain.nomor)).toHaveCount(0);
    await expect(sel.nth(0).locator("a, button")).toHaveCount(0);
    await expect(sel.nth(indeksBarang)).toHaveText([nama[1], nama[0]].join(", "));
    await expect(sel.nth(indeksBarang).locator("[title]")).toHaveAttribute("title", nama.join(", "));
    await expect(sel.nth(indeksBarang).locator("mark")).toHaveText(nama[1]);
    await expect(sel.nth(indeksTotal)).toHaveText("2");
    await expect(sel.nth(indeksTotal)).toHaveCSS("text-align", "right");
    await expect(baris.getByText("Void", { exact: true })).toBeVisible();
    await cari.blur();
    await buktiCari(page, sel.nth(indeksBarang).locator("mark"), tabel.getByRole("columnheader", { name: "Total barang" }), "stok-" + jenis);
    if (jenis === "opname") {
      await baris.getByRole("button", { name: "Aksi " + dokumen.nomor, exact: true }).click();
      await expect(page.getByRole("menuitem")).toHaveText(["Lihat detail"]);
    } else {
      await expect(baris.getByRole("button")).toHaveCount(1);
    }
    const lihat = jenis === "opname" ? page.getByRole("menuitem", { name: "Lihat detail", exact: true })
      : baris.getByRole("button", { name: "Lihat detail " + dokumen.nomor, exact: true });
    await buktiP45(page, "stok-" + jenis);
    await expect(lihat.locator("svg.lucide-eye")).toBeVisible();
    await lihat.click();
    await expect(page).toHaveURL(new RegExp("id=" + dokumen.id));
    const kepala = page.locator("[data-kepala-detail]");
    await expect(kepala.getByText("Void", { exact: true })).toBeVisible();
    await expect(kepala.getByText(dokumen.nomor, { exact: true })).toBeVisible();
  });
}

test("P10a · daftar tetap terbuka sebelum view Barang dipasang", async ({ page }) => {
  const { dokumen } = await contohStok("opname");
  await page.route("**/rest/v1/ck_stok_opname?*", async (route) => {
    const kolom = new URL(route.request().url()).searchParams.get("select");
    if (kolom?.split(",").includes("barang")) {
      await route.fulfill({ status: 400, json: { code: "42703", message: "column ck_stok_opname.barang does not exist" } });
    } else {
      await route.continue();
    }
  });
  await page.goto("/central-kitchen/stok-opname/");
  await page.getByPlaceholder("Cari nomor atau barang…").fill(dokumen.nomor);
  const sel = page.getByRole("row").filter({ hasText: dokumen.nomor }).getByRole("cell");
  await expect(sel.nth(2)).toHaveText("—");
  await expect(sel.nth(3)).toHaveText("—");
});

test("P10a · Rencana menampilkan nama, total, dan stabilo produk", async ({ page }, info) => {
  const uji = await fixtureRencana(info, 3, false, "Bumbu Kencur");
  const [daftar, katalog] = await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/rest/v1/rpc/ck_rencana"
      && r.request().postDataJSON()?.data?.ringkas === true),
    page.waitForResponse((r) => new URL(r.url()).pathname === "/rest/v1/rpc/ck_data_produksi"),
    page.goto("/central-kitchen/rencana-produksi/"),
  ]);
  for (const respons of [daftar, katalog]) expect(respons.ok()).toBe(true);
  await Promise.all([daftar.finished(), katalog.finished()]);
  await expect(page.getByRole("button", { name: "Buat Rencana", exact: true })).toBeEnabled();
  const tabel = page.getByRole("table");
  await expect(tabel.getByRole("columnheader", { name: "Produk", exact: true })).toBeVisible();
  await expect(tabel.getByRole("columnheader", { name: "Total produk", exact: true })).toBeVisible();
  const cari = page.getByRole("textbox", { name: "Cari tanggal atau produk" });
  await cari.fill("KENCUR");
  const baris = tabel.locator("tbody tr").filter({ hasText: uji.nama });
  await expect(baris.first().locator("mark")).toHaveText("Kencur");
  for (const r of await baris.all()) {
    const sel = r.getByRole("cell");
    await expect(sel.nth(0).locator("a, button")).toHaveCount(0);
    await expect(sel.nth(1)).toHaveText(/^Bumbu Kencur/);
    await expect(sel.nth(1).locator("mark")).toHaveText("Kencur");
    const namaProduk = sel.nth(1).locator("[title]");
    await expect(namaProduk).toHaveCSS("text-overflow", "ellipsis");
    await expect(namaProduk).toHaveCSS("white-space", "nowrap");
    expect(await namaProduk.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    await expect(sel.nth(2)).toHaveText("3");
    await expect(sel.nth(2)).toHaveCSS("text-align", "right");
    await expect(r.getByRole("button", { name: /^Lihat rencana/ })).toBeVisible();
  }
  await cari.blur();
  await buktiCari(page, baris.first().locator("mark"), tabel.getByRole("columnheader", { name: "Total produk" }), "rencana-produksi");
});
