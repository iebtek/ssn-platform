import { buktiP45 } from "./p45-bukti";
import { dataFotoNotaUji } from "./p14b-nota-fixture";
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { sesiUji, storagePeran } from "./local-auth.mjs";
import { hariIni, setelah, urutHari } from "../apps/web/app/central-kitchen/_bersama/tanggal-ck";
import type { DataBeranda } from "../apps/web/app/central-kitchen/beranda/data";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("inventory")) });
const rpcBeranda = "**/rest/v1/rpc/ck_beranda";
const hari = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

async function seed() {
  const kode = randomUUID().slice(0, 8);
  const akun = await sesiUji("qa-p9d-" + kode, "inventory", true);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  async function rpc(nama: string, data?: unknown) {
    const r = await fetch(url + "/rest/v1/rpc/ck_" + nama, {
      method: "POST",
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: "Bearer " + akun.access_token, "Content-Type": "application/json" },
      body: JSON.stringify(data ? { data } : {}),
    });
    const hasil = await r.json();
    expect(r.ok, JSON.stringify(hasil)).toBe(true);
    return hasil;
  }
  const { hari: kini } = await rpc("beranda") as DataBeranda;
  const buat = (sebutan: string, periode: string, hariPilihan: string[]) => rpc("simpan_bahan", {
    nama: "[Contoh] " + sebutan + " " + kode, sku: kode + "-" + sebutan, monitor: true, min_stok: 150,
    frekuensi_opname: { setiap: 1, periode, hari: hariPilihan },
    satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
  });
  const [id, terlewat, supplier] = await Promise.all([
    buat("Dihitung", "hari", []),
    buat("Terlewat", "minggu", [hari[urutHari(setelah(kini, -1))]]),
    rpc("simpan_supplier", { nama: "[Contoh] Vendor " + kode, telepon: "uji" }),
  ]);
  const opname = (tanggal: string, g: number) => rpc("simpan_opname", { tanggal, baris: [{ item_id: id, rincian_satuan: { g } }] });
  await opname(setelah(kini, -8), 100);
  await opname(kini, 90);
  const faktur = await rpc("simpan_faktur", {
    ...await dataFotoNotaUji(akun.access_token), tanggal: setelah(kini, -1), supplier_id: supplier,
    baris: [{ bahan_id: id, satuan: "g", qty: 2, harga_satuan: 12 }] });
  return { kode, id, terlewat, kini, nomor: faktur.nomor };
}

test("P9d · Beranda membaca satu RPC dan menampilkan data stok, opname, serta telat input", async ({ page }) => {
  const { kode, id, terlewat, kini, nomor } = await seed();
  const panggilan: string[] = [];
  page.on("request", (r) => {
    const { pathname } = new URL(r.url());
    if (pathname.startsWith("/rest/v1/") && pathname.includes("ck_")) panggilan.push(pathname);
  });
  await page.route(rpcBeranda, async (route) => {
    const response = await route.fetch();
    expect(response.ok()).toBe(true);
    const data = await response.json() as DataBeranda;
    expect(data.stok.find((b) => b.id === id)).toMatchObject({ status: "Di bawah Min" });
    expect(data.jadwal.find((b) => b.id === id)).toMatchObject({ terakhir: kini });
    expect(data.telat.filter((t) => t.nomor === nomor)).toHaveLength(1);
    // Isolasi data uji yang terbaca dari database bersama agar tampak di daftar.
    await route.fulfill({ response, json: { ...data, stok: data.stok.filter((b) => b.id === id),
      jadwal: data.jadwal.filter((b) => b.id === id || b.id === terlewat),
      telat: data.telat.filter((t) => t.nomor === nomor) } });
  });
  await page.goto("/central-kitchen/");
  for (const [judul, nama, status] of [
    ["Opname hari ini", "[Contoh] Dihitung " + kode, "Sudah"],
    ["Opname hari ini", "[Contoh] Terlewat " + kode, "Terlewat"],
    ["Stok perlu dibeli", "[Contoh] Dihitung " + kode, "Di bawah Min"],
    ["Telat Input", nomor, "+1 hari"],
  ]) {
    const row = page.getByRole("region", { name: "Daftar " + judul, exact: true }).getByRole("listitem").filter({ hasText: nama });
    await expect(row.getByText(status, { exact: true })).toBeVisible();
  }
  expect(panggilan).toEqual(["/rest/v1/rpc/ck_beranda"]);
});

const dataContoh: DataBeranda = {
  hari: "2026-11-29", waktu: "2026-11-29T00:42:00Z",
  stok: ["Bawang Putih Uji", "Minyak Goreng", "Botol 150 ml", "Kencur", "Plastik Vakum", "Segel Botol", "Santan", "Kecap"].map((nama, i) => ({
    id: "b" + i, nama: "[Contoh] " + nama, satuan: "g", jenis: "bahan", saldo: i === 0 ? -1200 : 300 + 40 * i,
    minimum: 2000, status: i === 0 ? "Minus" : "Di bawah Min",
  })),
  jadwal: ["Bawang Merah", "Daging Ayam", "Cabai Rawit", "Bawang Putih", "Minyak Goreng", "Tepung Terigu", "Gula Pasir"].map((nama, i) => ({
    id: "o" + i, nama: "[Contoh] " + nama, terakhir: i === 3 || i === 4 ? "2026-11-29" : null,
    nomor: i === 3 || i === 4 ? "SO-20261129-001" : null,
    jadwal: { setiap: 1, periode: i < 5 ? "hari" : "minggu", hari: [i === 5 ? "Rabu" : "Kamis"], urutan: "", tanggal: 1, bulanan: "" },
  })),
  telat: [1, 2, 3].map((i) => ({ id: "t" + i, jenis: "Faktur", nomor: "FP-20261126-00" + i,
    tanggal: "2026-11-26", simpan: "2026-11-28", opname: "2026-11-27" })),
  nilaiStok: 48_200_000, nilaiLalu: 46_700_000, terbuang: 412_000,
  produksi: {
    rencana: Array.from({ length: 6 }, (_, i) => ({
      id: "r" + i, nama: "Produk uji " + i, nomor: "RP-20261129-001", batch: 1, status: "Dimasak", bisaDikemas: true,
    })),
    kurang: Array.from({ length: 6 }, (_, i) => ({
      id: "k" + i, nama: "[Contoh] Kekurangan " + i, satuan: "g", butuh: 300, stok: 50, kurang: 250,
    })),
    belumDikemas: [], kini: { batch: 6, selesai: 0, produk: 6 }, batchLalu: 5,
    waste: [{ id: "w", nama: "Produk uji 0", persen: 6.7, toleransi: 5, diAtas: true }],
  },
  penjualan: [1, 8, 38].map((mundur) => ({ tanggal: setelah("2026-11-29", -mundur), nilai: mundur * 500_000 })),
  pembelian: [2, 9, 10, 23, 43, 60, 76].map((mundur, i) => ({
    tanggal: setelah("2026-11-29", -mundur), nilai: 640_000 + i * 270_000,
  })),
  naik: ["Cabai Rawit", "Bawang Merah", "Minyak Goreng", "Telur Ayam", "Gula Pasir"].map((nama, i) =>
    ({ id: "p" + i, nama: "[Contoh] " + nama, persen: [18.4, 9.2, 6, 4.5, 2.1][i] })),
};

test("P12e · status Produksi hari ini tampil utuh", async ({ page, viewport }, info) => {
  await page.addInitScript((laptop) => {
    localStorage.setItem("ssn-theme", "light");
    if (laptop) localStorage.setItem("ssn-sidebar-aplikasi", "terbuka");
  }, viewport?.width === 1280);
  await page.route(rpcBeranda, (route) => route.fulfill({ json: {
    ...dataContoh,
    produksi: { ...dataContoh.produksi, hariIni: {
      batchDimasak: 5, batchRencana: 10, log: 8, selesai: 3, tahapDipacking: 2, tahapPeriksa: 3,
    } },
  } }));
  await page.goto("/central-kitchen/");
  const judul = page.getByText("Produksi hari ini", { exact: true });
  const kartu = page.locator("[data-kartu-angka]").filter({ has: judul });
  for (const teks of ["sedang dipacking 2 · perlu diperiksa 3", "dimasak 5 dari rencana 10 batch"]) {
    const baris = kartu.getByText(teks, { exact: true });
    await expect(baris).toBeVisible();
    expect(await baris.evaluate((el) => {
      const kaki = el.closest("[data-kaki]")!.getBoundingClientRect();
      const teks = document.createRange();
      teks.selectNodeContents(el);
      const batas = el.getBoundingClientRect();
      return [...teks.getClientRects()].every((kotak) =>
        kotak.left >= batas.left - 1 && kotak.right <= batas.right + 1
        && kotak.top >= kaki.top - 1 && kotak.bottom <= kaki.bottom + 1);
    })).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport!.width);
  if (process.env.P12E_GAMBAR && info.project.name.startsWith("chromium")) {
    const tinggi = await page.locator("[data-kisi-angka]").first().evaluate((el) => Math.ceil(el.getBoundingClientRect().bottom) + 24);
    await page.setViewportSize({ width: viewport!.width, height: Math.max(viewport!.height, tinggi) });
    await page.screenshot({ path: `docs/modul/produksi-ck/qa-screenshot/p12e/beranda-${viewport!.width}.png`, animations: "disabled", scale: "css" });
  }
});

for (const tema of ["light", "dark"]) {
  test("P9d · kisi, gulir, dan rentang grafik · " + tema, async ({ page }, info) => {
    const lebar = page.viewportSize()!.width;
    await page.addInitScript(({ tema, laptop }) => {
      localStorage.setItem("ssn-theme", tema);
      if (laptop) localStorage.setItem("ssn-sidebar-aplikasi", "terbuka");
    }, { tema, laptop: lebar === 1280 });
    await page.clock.setFixedTime(new Date("2026-11-29T00:42:00Z"));
    await page.route(rpcBeranda, (route) => route.fulfill({ json: dataContoh }));
    await page.goto("/central-kitchen/");
    const stok = page.getByRole("region", { name: "Daftar Stok perlu dibeli" });
    const produksi = page.getByRole("region", { name: "Daftar Produksi hari ini" });
    await expect(page.locator("html")).toHaveClass(tema === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b)/);
    await expect(stok.getByText("Minus", { exact: true })).toBeVisible();
    await expect(stok.getByRole("listitem").last()).toContainText("[Contoh] Kecap");
    await expect(page.locator("[data-grafik-penjualan] .recharts-area-curve")).toHaveCount(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
    await expect(page.getByText("+18,4%", { exact: true })).toBeVisible();
    await expect(page.locator("[data-kisi-angka]").getByText("6,7%", { exact: true })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).include("[data-beranda-siap]").withRules(["color-contrast"]).analyze();
    expect(violations.flatMap((v) => v.nodes.map((n) => [n.target, n.failureSummary]))).toEqual([]);
    const kartuStok = page.locator("[data-kartu-daftar]").filter({ has: stok });
    await expect(kartuStok.getByRole("link")).toHaveCount(1);
    await expect(kartuStok.getByRole("link", { name: "Buka Purchase Order →", exact: true }))
      .toHaveAttribute("href", "/central-kitchen/purchase-order/");
    for (const area of [stok, produksi]) {
      const barisData = area.getByRole("list").first().getByRole("listitem");
      await expect(barisData).toHaveCount(6);
      for (const baris of await barisData.all()) await expect(baris).toContainText(area === stok ? "[Contoh]" : "Produk uji");
      const posisi = await area.evaluate((el) => {
        const kotak = el.getBoundingClientRect();
        const tampak = [...el.querySelectorAll("li")].filter((r) => r.getBoundingClientRect().bottom <= kotak.bottom + 1).length;
        return { tampak, gulir: el.scrollHeight > el.clientHeight };
      });
      expect(posisi.gulir).toBe(true);
      expect(posisi.tampak).toBeGreaterThan(0);
      expect(posisi.tampak).toBeLessThanOrEqual(lebar === 360 ? 4 : 5);
      const kartu = page.locator("[data-kartu-daftar]").filter({ has: area });
      const jumlah = await area.getByRole("listitem").count();
      await expect(kartu.getByText(jumlah + " item · gulir untuk melihat semua", { exact: true })).toBeVisible();
      await expect(kartu.locator("[data-pudar]")).toBeVisible();
    }
    const kaki = await page.locator("[data-kaki]").evaluateAll((els) => els.map((e) => {
      const kartu = e.parentElement!.getBoundingClientRect();
      const kaki = e.getBoundingClientRect();
      return { kelompok: e.parentElement!.parentElement!.getAttributeNames().join(","), atas: kartu.top,
        garis: kaki.top, dasar: kartu.bottom - kaki.bottom, tinggi: kaki.height };
    }));
    for (const k of kaki) {
      expect(Math.abs(k.dasar)).toBeLessThanOrEqual(1);
      for (const lain of kaki.filter((x) => x.atas === k.atas && x.kelompok === k.kelompok)) {
        expect(Math.abs(k.garis - lain.garis)).toBeLessThanOrEqual(1);
      }
    }
    for (const kisi of await page.locator("[data-kisi-angka]").all()) {
      const tinggi = await kisi.locator("[data-kaki]").evaluateAll((all) => all.map((e) => e.clientHeight));
      expect(new Set(tinggi).size).toBe(1);
    }
    const grafik = page.locator("[data-grafik-penjualan]");
    await expect(grafik.getByRole("tab", { name: "30 hari" })).toHaveAttribute("aria-selected", "true");
    if (process.env.P9D_GAMBAR && info.project.name.startsWith("chromium")) {
      // Halaman bergulir di dalam kerangka aplikasi. Tambah tinggi viewport sementara untuk bukti seluruh Beranda.
      const viewport = page.viewportSize()!;
      const tinggi = await page.locator("[data-beranda-siap]").evaluate((el) => Math.ceil(el.getBoundingClientRect().bottom) + 32);
      await page.setViewportSize({ width: lebar, height: Math.max(viewport.height, tinggi) });
      await page.screenshot({ path: `docs/modul/produksi-ck/qa-screenshot/p9d/${lebar}-${tema}.png`, animations: "disabled", scale: "css" });
      await page.setViewportSize(viewport);
    }
    const angkaGrafik = ["Total penjualan", "Total pembelian", "Selisih"].map((judul) =>
      grafik.getByText(judul, { exact: true }).locator("..").locator("[title]"));
    const nilaiPerRentang = [];
    for (const rentang of ["30 hari", "7 hari", "3 bulan"]) {
      const pilihan = grafik.getByRole("tab", { name: rentang });
      await pilihan.click();
      await expect(pilihan).toHaveAttribute("aria-selected", "true");
      await expect(grafik.locator(".recharts-area")).toHaveCount(2);
      if (tema === "light" && rentang === "3 bulan") await buktiP45(page, "beranda-grafik", pilihan);
      nilaiPerRentang.push(await Promise.all(angkaGrafik.map((angka) => angka.textContent())));
      const bawahNol = await grafik.locator(".recharts-area").evaluateAll((seri) => seri.map((g) => {
        const garis = g.querySelector<SVGPathElement>(".recharts-area-curve")!;
        const isi = g.querySelector(".recharts-area-area")!.getAttribute("d")!;
        // Area ditutup pada dasar nol. Koordinat Y SVG yang lebih besar berarti di bawah nol.
        const nol = Number(isi.match(/L[-\d.]+,([-\d.]+)/)?.[1]);
        if (!Number.isFinite(nol)) throw new Error("Dasar nol grafik tidak ditemukan.");
        const panjang = garis.getTotalLength();
        return Array.from({ length: 401 }, (_, i) => garis.getPointAtLength(panjang * i / 400).y)
          .some((y) => y > nol + 0.1);
      }));
      expect(bawahNol).toEqual([false, false]);
    }
    for (const i of angkaGrafik.keys()) expect(new Set(nilaiPerRentang.map((nilai) => nilai[i])).size).toBe(3);

    for (const area of [stok, produksi]) {
      await area.evaluate((el) => el.scrollTo(0, el.scrollHeight));
      await expect.poll(() => area.evaluate((el) =>
        el.scrollTop > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 1)).toBe(true);
      const kartu = page.locator("[data-kartu-daftar]").filter({ has: area });
      await expect(kartu.locator("[data-pudar]")).toHaveCount(0);
    }
  });
}

test("P9d · kerangka tetap tampil saat fungsi Beranda belum tersedia", async ({ page }, info) => {
  const pesanTeknis = "Could not find the function public.ck_beranda without parameters in the schema cache";
  let lanjut: () => void = () => {};
  const tahan = new Promise<void>((selesai) => { lanjut = selesai; });
  let panggilan = 0;
  await page.clock.setFixedTime(new Date("2026-11-29T00:42:00Z"));
  await page.route(rpcBeranda, async (route) => {
    if (++panggilan === 1) {
      await route.fulfill({ status: 404, json: { code: "PGRST202", message: pesanTeknis } });
    } else {
      await tahan;
      await route.fulfill({ json: dataContoh });
    }
  });

  try {
    await page.goto("/central-kitchen/");
    const beranda = page.getByRole("region", { name: "Beranda Central Kitchen" });
    const nilaiStok = beranda.locator('[data-slot="card"]').filter({ hasText: "Nilai stok" });
    const produksi = beranda.locator("[data-kartu-daftar]").filter({ hasText: "Rencana Produksi" });
    await expect(nilaiStok.getByText("Data Beranda belum bisa dimuat.", { exact: true })).toBeVisible();
    await expect(beranda.getByText(pesanTeknis, { exact: false })).toHaveCount(0);
    await expect(beranda.getByRole("heading", { name: "Perlu tindakan hari ini" })).toBeVisible();
    await expect(beranda.getByRole("heading", { name: "Ringkasan CK" })).toBeVisible();
    await expect(produksi).toBeVisible();
    await expect(produksi.getByRole("listitem")).toHaveCount(0);
    await expect(beranda.getByText("Penjualan vs pembelian", { exact: true })).toBeVisible();
    await expect(beranda.getByText("Waste per produk", { exact: true })).toBeVisible();
    await expect(beranda.getByText("Ruang untuk kartu audit", { exact: false })).toBeVisible();
    await expect(beranda.getByText("Belum ada kenaikan harga.", { exact: true })).toHaveCount(0);
    await expect(beranda.getByText("Total pembelian", { exact: true })).toHaveCount(0);

    const { violations } = await new AxeBuilder({ page }).include('section[aria-labelledby="judul-beranda-ck"]').analyze();
    expect(violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])])).toEqual([]);

    if (process.env.P9D_GALAT_GAMBAR && info.project.name.startsWith("chromium")) {
      await beranda.locator("[data-kisi-angka]").first().screenshot({
        path: `docs/modul/produksi-ck/qa-screenshot/p9d/galat-${page.viewportSize()!.width}.png`,
        animations: "disabled", scale: "css",
      });
    }

    await nilaiStok.getByRole("button", { name: "Coba lagi" }).click();
    await expect(nilaiStok.getByText("Memuat data Beranda…", { exact: true })).toBeVisible();
    await expect(produksi).toBeVisible();
    lanjut();
    await expect(beranda.getByText("Data Beranda belum bisa dimuat.", { exact: true })).toHaveCount(0);
    await expect(beranda.getByText("Total pembelian", { exact: true })).toBeVisible();
    await expect(produksi.getByText("Produk uji 0", { exact: true })).toBeVisible();
    expect(panggilan).toBe(2);
  } finally {
    lanjut();
  }
});

test("P9d · ukur buka pertama di HP 4G", async ({ page, context }, info) => {
  test.skip(info.project.name !== "chromium-360" || !process.env.P9D_UKUR, "Benchmark lokal P6k");
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false, latency: 20, downloadThroughput: 9_000_000 / 8, uploadThroughput: 1_500_000 / 8, connectionType: "cellular4g",
  });
  const rpc = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin;
  await page.route(rpc + "/**", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 150));
    await route.continue();
  });
  const mulai = performance.now();
  await page.goto("/central-kitchen/", { waitUntil: "commit" });
  await expect(page.locator("[data-beranda-siap]")).toBeVisible();
  console.log("P9d 4G (ms):", Math.round(performance.now() - mulai), "WIB:", hariIni());
});
