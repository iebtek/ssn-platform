import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { ajukanTerbuangDenganFoto, fotoContoh, unggahFotoUji } from "./p5-foto-fixture.mjs";
import { sesiUji, storageUji } from "./local-auth.mjs";

const jalur = "/central-kitchen/stok-terbuang/";
const rpcKeputusan = "**/rest/v1/rpc/ck_putuskan_terbuang";
const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const judulStatus = (page: Page, nilai: string) =>
  page.locator("[data-kepala-detail]").getByText(nilai, { exact: true });
const notifikasi = (page: Page, teks: RegExp) => page.getByRole("status").filter({ hasText: teks });

async function contoh(tanggalOpname = hariProduksi) {
  const kode = randomUUID().slice(0, 8);
  const akun = await sesiUji("qa-p132-inv-" + kode, "inventory", true);
  const api = aksesProduksi(akun.access_token);
  const nama = "[C#5] Bahan " + kode;
  const bahan = await api.rpc<string>("ck_simpan_bahan", {
    nama, sku: "P132-" + kode, satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
  });
  const opname = await api.rpc<{ id: string }>("ck_simpan_opname", {
    tanggal: tanggalOpname, baris: [{ item_id: bahan, rincian_satuan: { g: 100 } }],
  });
  const data = { tanggal: hariProduksi, baris: [{ item_id: bahan, satuan: "g", qty: 15, alasan: "Rusak" }] };
  async function call(path: string, body?: { data: object }) {
    const respons = await api.permintaan(path, body?.data);
    if (!respons.ok) throw Error(path + " gagal (" + respons.status + "): " + (await respons.json()).message);
    return respons.json();
  }
  return {
    akun, kode, api, nama, bahan, data, opname,
    ajukan: () => ajukanTerbuangDenganFoto(
      Object.assign(call, { foto: (path: string) => unggahFotoUji(process.env.NEXT_PUBLIC_SUPABASE_URL, akun, path) }), data,
    ) as Promise<{ id: string; nomor: string }>,
  };
}

async function lebarPas(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
}

const barisTerbuang = "**/rest/v1/ck_stok_terbuang_baris?*";
const pesanVersi = "Status dokumen berubah. Muat ulang.";

for (const jenis of ["opname", "terbuang"] as const) {
  for (const gagal of [false, true]) {
    test("P132 koreksi · katalog " + (gagal ? "gagal" : "lambat") + " di " + jenis, async ({ page }) => {
      const uji = await contoh();
      const dok = jenis === "opname" ? uji.opname : await uji.ajukan();
      const pola = "**/rest/v1/ck_daftar_stok?*";
      let lepas!: () => void;
      function tahanKatalog() {
        return new Promise<void>((selesai) => { lepas = selesai; });
      }
      let tahan = tahanKatalog();
      await page.route(pola, async (route) => {
        await tahan;
        if (gagal) await route.fulfill({ status: 400, json: { message: "Katalog uji gagal" } });
        else await route.continue();
      });
      const katalogDiminta = page.waitForRequest(pola);
      const barisDimuat = page.waitForResponse(jenis === "opname" ? "**/rest/v1/ck_stok_opname_baris?*" : barisTerbuang);
      const alamat = "/central-kitchen/stok-" + jenis + "/";
      await page.goto(alamat + "?id=" + dok.id);
      const tombolCetak = tombol(page, "Cetak");
      const lembarCetak = page.locator(".ck-lembar-cetak");
      const barangTerhapus = page.getByText("Barang terhapus", { exact: true });
      try {
        await katalogDiminta;
        expect((await barisDimuat).ok()).toBe(true);
        await expect(page.getByRole("heading", { name: jenis === "opname" ? "Stok Opname" : "Stok Terbuang", exact: true })).toBeVisible();
        await expect(page.locator("table[aria-busy=true]").first()).toBeVisible();
        if (jenis === "terbuang") {
          await expect(tombol(page, "Setujui")).toBeDisabled();
          await expect(tombol(page, "Tolak")).toBeDisabled();
        }
        await expect(barangTerhapus).toHaveCount(0);
        await expect(lembarCetak).toHaveCount(0);
        await expect(tombolCetak).toHaveCount(0);
      } finally {
        lepas();
      }
      if (gagal) {
        await expect(page.getByRole("alert").filter({ hasText: "Katalog uji gagal" })).toBeVisible();
        await expect(barangTerhapus).toHaveCount(0);
        await expect(lembarCetak).toHaveCount(0);
        if (jenis === "terbuang") {
          await expect(tombol(page, "Setujui")).toBeDisabled();
          await expect(tombol(page, "Tolak")).toBeDisabled();
        }
      } else if (jenis === "opname") {
        await expect(tombolCetak).toBeEnabled();
        await expect(lembarCetak).toContainText(uji.nama);
      } else {
        await expect(page.getByLabel("Jumlah " + uji.nama)).toHaveValue("15");
        await expect(tombol(page, "Setujui")).toBeEnabled();
      }

      await page.goto(alamat);
      tahan = tahanKatalog();
      const katalogForm = page.waitForRequest(pola);
      const aksiForm = tombol(page, jenis === "opname" ? "Simpan Final" : "Ajukan");
      try {
        await tombol(page, "Buat dokumen").click();
        await katalogForm;
        await expect(page.locator("table[aria-busy=true]").first()).toBeVisible();
        await expect(aksiForm).toHaveCount(0);
      } finally {
        lepas();
      }
      if (gagal) {
        await expect(page.getByRole("alert").filter({ hasText: "Katalog uji gagal" })).toBeVisible();
        await expect(aksiForm).toHaveCount(0);
      } else {
        await expect(aksiForm).toBeEnabled();
      }
    });
  }
}

for (const tetapBasi of [false, true]) {
  test("P132 koreksi · versi berbeda menyegarkan daftar sekali " + (tetapBasi ? "dan menampilkan galat" : "lalu membuka keputusan"), async ({ page }) => {
    const uji = await contoh();
    const dok = await uji.ajukan();
    let daftarDiminta = 0;
    let isiDiminta = 0;
    await page.route("**/rest/v1/ck_stok_terbuang?*", async (route) => {
      const query = new URL(route.request().url()).searchParams;
      if (!query.has("order")) return route.continue();
      daftarDiminta += 1;
      const response = await route.fetch();
      const daftar: { id: string; diubah_pada: string }[] = await response.json();
      if (!tetapBasi && daftarDiminta === 1) {
        const target = daftar.find((d) => d.id === dok.id);
        if (target) target.diubah_pada = "2000-01-01T00:00:00+00:00";
      }
      await route.fulfill({ response, json: daftar });
    });
    await page.route(barisTerbuang, async (route) => {
      isiDiminta += 1;
      if (tetapBasi) {
        const response = await route.fetch();
        const baris: { ck_stok_terbuang: { diubah_pada: string } }[] = await response.json();
        for (const row of baris) row.ck_stok_terbuang.diubah_pada = "2000-01-01T00:00:00+00:00";
        await route.fulfill({ response, json: baris });
      } else {
        await route.continue();
      }
    });
    const isiDimuat = page.waitForResponse(barisTerbuang);
    await page.goto(jalur + "?id=" + dok.id);
    const respons = await isiDimuat;
    expect(new URL(respons.url()).searchParams.get("select")).toContain("ck_stok_terbuang(diubah_pada)");
    await expect(page.getByLabel("Jumlah " + uji.nama)).toHaveValue("15");
    if (tetapBasi) {
      await expect(page.getByRole("alert").filter({ hasText: pesanVersi })).toBeVisible();
      await expect(tombol(page, "Setujui")).toBeDisabled();
      await expect(tombol(page, "Tolak")).toBeDisabled();
    } else {
      await expect(tombol(page, "Setujui")).toBeEnabled();
      await expect(tombol(page, "Tolak")).toBeEnabled();
    }
    expect(daftarDiminta).toBe(2);
    expect(isiDiminta).toBe(2);
  });
}

test("P132 · Inventory ajukan dengan foto, Purchasing temukan dan setujui, stok berubah sekali", async ({ browser }, info) => {
  const uji = await contoh();
  const pembeli = await sesiUji("qa-p132-cek-" + uji.kode, "purchasing", true);
  const pengaju = await browser.newContext({ ...info.project.use, storageState: storageUji(uji.akun) });
  const pemeriksa = await browser.newContext({ ...info.project.use, storageState: storageUji(pembeli) });
  try {
    const page = await pengaju.newPage();
    const draf = await uji.api.rpc<{ id: string; nomor: string }>("ck_simpan_terbuang", { ...uji.data, draf: true });
    await page.goto(jalur + "?id=" + draf.id);
    await tombol(page, "Ubah").click();
    await page.getByLabel("Ambil/Pilih foto " + uji.nama).setInputFiles(fotoContoh);
    await tombol(page, "Ajukan").click();
    const konfirmasi = page.getByRole("alertdialog", { name: "Ajukan dokumen?" });
    await konfirmasi.getByRole("button", { name: "Ajukan", exact: true }).click();
    await expect(judulStatus(page, "Menunggu persetujuan")).toBeVisible();
    const riwayat = page.locator("[data-slot=card]").filter({ has: page.getByRole("heading", { name: "Riwayat status" }) });
    await expect(riwayat).toContainText("Inventory");
    await expect(notifikasi(page, /diajukan\./)).toHaveCount(1);
    await expect(tombol(page, "Setujui")).toHaveCount(0);
    expect(await uji.api.saldo(uji.bahan)).toBe(100);

    const tab = await pemeriksa.newPage();
    await tab.goto(jalur);
    await tab.getByRole("button", { name: /Filter Tanggal/ }).click();
    await tombol(tab, "Bulan Lalu").click();
    await tombol(tab, "Terapkan").click();
    await expect(tab.getByRole("row").filter({ hasText: draf.nomor })).toHaveCount(0);
    await tombol(tab, "Filter Status").click();
    await expect(tab.getByRole("option", { name: "Menunggu persetujuan", exact: true })).toBeVisible();
    await tab.keyboard.press("Escape");
    const buka = tombol(tab, "Buka atau tutup Menunggu persetujuan");
    await expect(buka).toHaveAttribute("aria-expanded", "false");
    await buka.click();
    const kartu = tab.getByRole("table", { name: "Dokumen menunggu persetujuan" });
    await expect(kartu.getByRole("columnheader", { name: "Total barang" })).toHaveCount(tab.viewportSize()!.width < 768 ? 0 : 1);
    await kartu.getByRole("button", { name: draf.nomor }).click();
    await expect(tab.getByLabel("Jumlah " + uji.nama)).toBeDisabled();
    await tombol(tab, "Setujui").click();
    const dialog = tab.getByRole("alertdialog", { name: "Setujui dokumen?" });
    await expect(dialog).toContainText("Stok akan berkurang memakai tanggal dokumen.");
    let daftarDiminta = 0;
    tab.on("request", (request) => {
      const url = new URL(request.url());
      if (url.pathname.endsWith("/rest/v1/ck_stok_terbuang") && url.searchParams.has("order")) daftarDiminta += 1;
    });
    await dialog.getByRole("button", { name: "Setujui", exact: true }).click();
    await expect(judulStatus(tab, "Disetujui")).toBeVisible();
    await expect(notifikasi(tab, /disetujui\./)).toHaveCount(1);
    expect(await uji.api.saldo(uji.bahan)).toBe(85);
    const gerak = await uji.api.permintaan("ck_kartu_stok?dokumen_id=eq." + draf.id);
    expect(await gerak.json()).toMatchObject([{ perubahan: -15, tanggal: hariProduksi }]);
    expect(daftarDiminta).toBe(1);
    await lebarPas(tab);
  } finally {
    await Promise.all([pengaju.close(), pemeriksa.close()]);
  }
});

test("P132 · Manager tolak, Inventory perbaiki, Finance hanya melihat, Owner bisa memutuskan", async ({ browser }, info) => {
  const uji = await contoh();
  const draf = await uji.ajukan();
  const roles = await Promise.all(["manager", "finance", "owner"].map((role) => sesiUji("qa-p132-" + role + "-" + uji.kode, role, true)));
  const [manager, finance, owner, inventory] = await Promise.all([...roles, uji.akun].map((akun) =>
    browser.newContext({ ...info.project.use, storageState: storageUji(akun) })));
  try {
    const tab = await manager.newPage();
    await tab.goto(jalur + "?id=" + draf.id);
    await tombol(tab, "Tolak").click();
    const dialog = tab.getByRole("alertdialog", { name: "Tolak dokumen?" });
    const tolak = dialog.getByRole("button", { name: "Tolak", exact: true });
    await dialog.getByLabel("Alasan penolakan").fill("   ");
    await expect(tolak).toBeDisabled();
    await dialog.getByLabel("Alasan penolakan").fill("Periksa kembali jumlah contoh.");
    await tolak.click();
    await expect(judulStatus(tab, "Ditolak")).toBeVisible();
    expect(await uji.api.saldo(uji.bahan)).toBe(100);

    const baca = await finance.newPage();
    await baca.goto(jalur);
    await expect(tombol(baca, "Buat dokumen")).toHaveCount(0);
    await expect(tombol(baca, "Buka atau tutup Menunggu persetujuan")).toHaveCount(0);
    await baca.goto(jalur + "?id=" + draf.id);
    await expect(judulStatus(baca, "Ditolak")).toBeVisible();
    await expect(tombol(baca, "Perbaiki")).toHaveCount(0);

    const ubah = await inventory.newPage();
    await ubah.goto(jalur + "?id=" + draf.id);
    await expect(ubah.getByRole("heading", { name: "Alasan penolakan" }).locator("..")).toContainText("Periksa kembali jumlah contoh.");
    await tombol(ubah, "Perbaiki").click();
    await ubah.getByLabel("Jumlah", { exact: true }).fill("7");
    await tombol(ubah, "Simpan Draf").click();
    await expect(judulStatus(ubah, "Draf")).toBeVisible();
    await expect(tombol(ubah, "Perbesar foto " + uji.nama)).toBeEnabled();
    await tombol(ubah, "Ajukan").click();
    await ubah.getByRole("alertdialog").getByRole("button", { name: "Ajukan", exact: true }).click();
    await expect(judulStatus(ubah, "Menunggu persetujuan")).toBeVisible();
    await expect(ubah.getByText("Periksa kembali jumlah contoh.", { exact: true })).toBeVisible();
    await expect(ubah.getByText("Periksa kembali stok tersedia sebelum menyetujui dokumen ini.", { exact: true })).toHaveCount(0);

    await baca.reload();
    await expect(judulStatus(baca, "Menunggu persetujuan")).toBeVisible();
    await expect(tombol(baca, "Setujui")).toHaveCount(0);
    await expect(tombol(baca, "Tolak")).toHaveCount(0);
    const pemilik = await owner.newPage();
    await pemilik.goto(jalur + "?id=" + draf.id);
    await expect(pemilik.getByText("Periksa kembali stok tersedia sebelum menyetujui dokumen ini.", { exact: true })).toBeVisible();
    await expect(tombol(pemilik, "Setujui")).toBeEnabled();
    await expect(tombol(pemilik, "Tolak")).toBeEnabled();
  } finally {
    await Promise.all([manager.close(), finance.close(), owner.close(), inventory.close()]);
  }
});

test("P132 · Perbaiki dengan foto pengganti menyimpan dan mengajukan foto baru", async ({ browser }, info) => {
  const uji = await contoh();
  const dok = await uji.ajukan();
  const managerAkun = await sesiUji("qa-p132-mgr-foto-" + uji.kode, "manager", true);
  const manager = await browser.newContext({ ...info.project.use, storageState: storageUji(managerAkun) });
  const inventory = await browser.newContext({ ...info.project.use, storageState: storageUji(uji.akun) });
  try {
    const mgr = await manager.newPage();
    await mgr.goto(jalur + "?id=" + dok.id);
    await tombol(mgr, "Tolak").click();
    const dialog = mgr.getByRole("alertdialog", { name: "Tolak dokumen?" });
    await dialog.getByLabel("Alasan penolakan").fill("Foto belum jelas.");
    await dialog.getByRole("button", { name: "Tolak", exact: true }).click();
    await expect(judulStatus(mgr, "Ditolak")).toBeVisible();

    const inv = await inventory.newPage();
    await inv.goto(jalur + "?id=" + dok.id);
    await tombol(inv, "Perbaiki").click();
    const unggah = inv.waitForResponse((res) =>
      res.url().includes("/storage/v1/object/ck-terbuang-foto/") && res.request().method() === "POST" && res.ok(),
    );
    await inv.getByLabel("Ganti foto " + uji.nama).setInputFiles(fotoContoh);
    await tombol(inv, "Simpan Draf").click();
    await unggah;
    await expect(judulStatus(inv, "Draf")).toBeVisible();
    await expect(tombol(inv, "Perbesar foto " + uji.nama)).toBeEnabled();
    await tombol(inv, "Ajukan").click();
    await inv.getByRole("alertdialog", { name: "Ajukan dokumen?" }).getByRole("button", { name: "Ajukan", exact: true }).click();
    await expect(judulStatus(inv, "Menunggu persetujuan")).toBeVisible();
  } finally {
    await Promise.all([manager.close(), inventory.close()]);
  }
});

test("P132 · popup Setujui berisi info Telat Input muat di 360x520", async ({ page }) => {
  const kemarin = new Date(hariProduksi + "T00:00:00Z");
  kemarin.setUTCDate(kemarin.getUTCDate() - 1);
  const uji = await contoh(kemarin.toISOString().slice(0, 10));
  await uji.api.rpc("ck_simpan_opname", {
    tanggal: hariProduksi, baris: [{ item_id: uji.bahan, rincian_satuan: { g: 100 } }],
  });
  const dok = await uji.ajukan();
  await page.setViewportSize({ width: 360, height: 520 });
  await page.goto(jalur + "?id=" + dok.id);
  await expect(page.getByText("Periksa kembali stok tersedia sebelum menyetujui dokumen ini.", { exact: true })).toBeVisible();
  await tombol(page, "Setujui").click();
  const dialog = page.getByRole("alertdialog", { name: "Setujui dokumen?" });
  await expect(dialog.getByText(/Selisihnya dicatat sebagai Telat Input/)).toBeVisible();
  const aksi = dialog.getByRole("button", { name: "Setujui", exact: true });
  await expect(aksi).toBeInViewport();
  const kotak = (await dialog.boundingBox())!;
  expect(kotak.width).toBeLessThanOrEqual(360 - 32);
  expect(kotak.height).toBeLessThanOrEqual(520 - 32);
  await lebarPas(page);
});

test("P132 · galat jaringan bisa dicoba ulang, klik ganda dan dua tab hanya menghasilkan satu keputusan", async ({ page, context }) => {
  const uji = await contoh();
  const draf = await uji.ajukan();
  const kedua = await context.newPage();
  const alamat = jalur + "?id=" + draf.id;
  await Promise.all([page.goto(alamat), kedua.goto(alamat)]);
  const popup = (tab: Page) => tab.getByRole("alertdialog", { name: "Setujui dokumen?" });
  for (const tab of [page, kedua]) await tombol(tab, "Setujui").click();
  const konfirmasi = (tab: Page) => popup(tab).getByRole("button", { name: "Setujui", exact: true });

  await page.route(rpcKeputusan, (route) => route.abort("internetdisconnected"), { times: 1 });
  await konfirmasi(page).click();
  await expect(popup(page).getByRole("alert")).toBeVisible();
  await expect(konfirmasi(page)).toBeEnabled();
  expect(await uji.api.saldo(uji.bahan)).toBe(100);

  let permintaan = 0;
  let teruskan!: () => void;
  const tertahan = new Promise<void>((resolve) => { teruskan = resolve; });
  await context.route(rpcKeputusan, async (route) => {
    permintaan++;
    await tertahan;
    await route.continue();
  });
  try {
    await konfirmasi(page).evaluate((el: HTMLButtonElement) => { el.click(); el.click(); });
    await konfirmasi(kedua).click();
    await expect.poll(() => permintaan).toBe(2);
    await expect(konfirmasi(page)).toBeDisabled();
  } finally {
    teruskan();
  }
  await expect.poll(async () => (await Promise.all([page, kedua].map((tab) =>
    tab.getByRole("alert").filter({ hasText: "Status dokumen berubah. Muat ulang." }).count()))).reduce((a, b) => a + b)).toBe(1);
  await expect(judulStatus(page, "Disetujui")).toBeVisible();
  await expect(judulStatus(kedua, "Disetujui")).toBeVisible();
  expect(permintaan).toBe(2);
  expect(await uji.api.saldo(uji.bahan)).toBe(85);
});

for (const tema of ["light", "dark"] as const) {
  test("P132 · kartu, detail, dan popup muat di layar " + tema, async ({ page }, info) => {
    const hp = page.viewportSize()!.width < 768;
    await page.setViewportSize(hp ? { width: 360, height: 800 } : { width: 1280, height: 720 });
    await page.addInitScript((nilai) => localStorage.setItem("ssn-theme", nilai), tema);
    const uji = await contoh();
    const draf = await uji.ajukan();
    async function tangkap(nama: string) {
      await lebarPas(page);
      if (process.env.P132_BUKTI && info.project.name.startsWith("chromium")) {
        await page.screenshot({ path: process.env.P132_BUKTI + "/" + nama + "-" + page.viewportSize()!.width + "-" + tema + ".png", animations: "disabled" });
      }
    }
    await page.goto(jalur);
    const buka = tombol(page, "Buka atau tutup Menunggu persetujuan");
    await expect(buka).toHaveAttribute("aria-expanded", "false");
    await tangkap("kartu-tertutup");
    await buka.click();
    const tabel = page.getByRole("table", { name: "Dokumen menunggu persetujuan" });
    await expect(tabel.getByRole("button", { name: draf.nomor })).toBeVisible();
    await tangkap("kartu");
    await tabel.getByRole("button", { name: draf.nomor }).click();
    await expect(judulStatus(page, "Menunggu persetujuan")).toBeVisible();
    await expect(page.getByText("Periksa kembali stok tersedia sebelum menyetujui dokumen ini.", { exact: true })).toBeVisible();
    await expect(tombol(page, "Setujui")).toBeVisible();
    await tangkap("rincian");
    if (hp) await page.setViewportSize({ width: 360, height: 520 });
    await tombol(page, "Setujui").click();
    const dialogSetujui = page.getByRole("alertdialog", { name: "Setujui dokumen?" });
    await expect(dialogSetujui.getByRole("button", { name: "Setujui", exact: true })).toBeInViewport();
    await tangkap("setujui");
    await dialogSetujui.getByRole("button", { name: "Batal", exact: true }).click();
    await tombol(page, "Tolak").click();
    const dialog = page.getByRole("alertdialog", { name: "Tolak dokumen?" });
    await expect(dialog.getByLabel("Alasan penolakan")).toBeInViewport();
    await expect(dialog.getByRole("button", { name: "Tolak", exact: true })).toBeInViewport();
    const kotak = (await dialog.boundingBox())!;
    expect(kotak.width).toBeLessThanOrEqual(page.viewportSize()!.width - 32);
    expect(kotak.height).toBeLessThanOrEqual(page.viewportSize()!.height - 32);
    await tangkap("tolak");
    await dialog.getByLabel("Alasan penolakan").fill("Periksa jumlah.");
    await dialog.getByRole("button", { name: "Tolak", exact: true }).click();
    await expect(judulStatus(page, "Ditolak")).toBeVisible();
    if (hp) await page.setViewportSize({ width: 360, height: 800 });
    await tangkap("ditolak");
    await page.goto(jalur);
    await expect(page.getByText("Ditolak", { exact: true }).first()).toBeVisible();
    await tangkap("daftar");
    const drafBaru = await uji.api.rpc<{ id: string }>("ck_simpan_terbuang", { ...uji.data, draf: true });
    await page.goto(jalur + "?id=" + drafBaru.id);
    if (hp) await page.setViewportSize({ width: 360, height: 520 });
    await tombol(page, "Ajukan").click();
    await expect(page.getByRole("alertdialog", { name: "Ajukan dokumen?" })).toBeVisible();
    await tangkap("ajukan");
    await page.getByRole("alertdialog", { name: "Ajukan dokumen?" }).getByRole("button", { name: "Batal", exact: true }).click();

    await page.route("**/rest/v1/ck_stok_terbuang?*", (route) => route.fulfill({ json: [] }));
    await page.goto(jalur);
    await expect(page.getByText("Tidak ada dokumen yang menunggu persetujuan.", { exact: true })).toBeVisible();
    await expect(tombol(page, "Buka atau tutup Menunggu persetujuan")).toHaveCount(0);
  });
}

test("P132 koreksi · keputusan terkunci saat rincian memuat atau gagal", async ({ page }) => {
  const uji = await contoh();
  const dok = await uji.ajukan();
  let lepas!: () => void;
  const tahan = new Promise<void>((selesai) => { lepas = selesai; });
  const baris = barisTerbuang;
  await page.route(baris, async (route) => {
    await tahan;
    await route.fulfill({ status: 400, json: { message: "Rincian uji gagal" } });
  });
  try {
    await page.goto(jalur + "?id=" + dok.id);
    await expect(judulStatus(page, "Menunggu persetujuan")).toBeVisible();
    await expect(tombol(page, "Setujui")).toBeDisabled();
    await expect(tombol(page, "Tolak")).toBeDisabled();
  } finally {
    lepas();
  }
  await expect(page.getByRole("alert").filter({ hasText: "Rincian uji gagal" })).toBeVisible();
  for (const nama of ["Setujui", "Tolak"]) await expect(tombol(page, nama)).toBeDisabled();
  await page.unroute(baris);
  await page.reload();
  await expect(tombol(page, "Setujui")).toBeEnabled();
  await expect(tombol(page, "Tolak")).toBeEnabled();
});

test("P132 koreksi · keputusan memakai versi isi yang dibaca", async ({ page }) => {
  const uji = await contoh();
  const dok = await uji.ajukan();
  async function versi() {
    const respons = await uji.api.permintaan("ck_stok_terbuang?select=diubah_pada&id=eq." + dok.id);
    expect(respons.ok).toBe(true);
    const [data] = await respons.json();
    return data.diubah_pada as string;
  }
  const sebelum = await versi();
  await page.goto(jalur + "?id=" + dok.id);
  await expect(page.getByLabel("Jumlah " + uji.nama)).toHaveValue("15");
  await tombol(page, "Setujui").click();

  const manager = await sesiUji("qa-p132-revisi-" + uji.kode, "manager", true);
  await aksesProduksi(manager.access_token).rpc("ck_putuskan_terbuang", {
    id: dok.id, keputusan: "tolak", alasan: "Uji ganti rincian", diubah_pada: sebelum,
  });
  const perbaikan = { ...uji.data, id: dok.id, baris: uji.data.baris.map((b) => ({ ...b, qty: 8 })) };
  await uji.api.rpc("ck_simpan_terbuang", { ...perbaikan, draf: true, perbaiki: true });
  await uji.api.rpc("ck_simpan_terbuang", { ...perbaikan, draf: false });
  expect(await versi()).not.toBe(sebelum);

  const kirim = page.waitForRequest(rpcKeputusan);
  await page.getByRole("alertdialog").getByRole("button", { name: "Setujui", exact: true }).click();
  expect((await kirim).postDataJSON().data.diubah_pada).toBe(sebelum);
  await expect(page.getByRole("alert").filter({ hasText: "Status dokumen berubah. Muat ulang." })).toHaveText("Status dokumen berubah. Muat ulang.");
  await expect(page.getByLabel("Jumlah " + uji.nama)).toHaveValue("8");
  expect(await uji.api.saldo(uji.bahan)).toBe(100);
});

test("P132 koreksi · riwayat Ditolak melindungi draf yang diperbaiki", async ({ page }) => {
  const uji = await contoh();
  const dok = await uji.ajukan();
  await page.goto(jalur + "?id=" + dok.id);
  await tombol(page, "Tolak").click();
  const dialog = page.getByRole("alertdialog");
  await dialog.getByLabel("Alasan penolakan").fill("Riwayat uji tetap ada.");
  await dialog.getByRole("button", { name: "Tolak", exact: true }).click();
  await tombol(page, "Perbaiki").click();
  await tombol(page, "Simpan Draf").click();
  await expect(judulStatus(page, "Draf")).toBeVisible();
  const hapus = page.getByRole("button", { name: "Hapus", exact: true, includeHidden: true });
  await expect(hapus).toHaveCount(0);
  await tombol(page, "Ubah").click();
  await expect(hapus).toHaveCount(0);
  await tombol(page, "Simpan Draf").click();
  await expect(page.getByText("Riwayat uji tetap ada.", { exact: true })).toBeVisible();
  await page.goto(jalur);
  await page.getByLabel("Cari nomor atau barang").fill(dok.nomor);
  await tombol(page, "Aksi " + dok.nomor).click();
  await expect(page.getByRole("menuitem")).toHaveText(["Lihat detail", "Ubah", "Ajukan"]);
});

test("P132 koreksi · Ajukan menunjukkan Telat Input jika tanggal sama dengan opname", async ({ page }) => {
  const kemarin = new Date(hariProduksi + "T00:00:00Z");
  kemarin.setUTCDate(kemarin.getUTCDate() - 1);
  const uji = await contoh(kemarin.toISOString().slice(0, 10));
  await uji.api.rpc("ck_simpan_opname", {
    tanggal: hariProduksi, baris: [{ item_id: uji.bahan, rincian_satuan: { g: 100 } }],
  });
  const draf = await uji.api.rpc<{ id: string }>("ck_simpan_terbuang", { ...uji.data, draf: true });
  await page.goto(jalur + "?id=" + draf.id);
  await tombol(page, "Ajukan").click();
  const dialog = page.getByRole("alertdialog", { name: "Ajukan dokumen?" });
  await expect(dialog.getByText(/Selisihnya dicatat sebagai Telat Input/)).toBeVisible();
  expect(await uji.api.saldo(uji.bahan)).toBe(100);
});

test("P132 koreksi · Status di kanan sebelum Aksi, HP sama dengan laptop", async ({ page }) => {
  const uji = await contoh();
  await uji.ajukan();
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(jalur);
  const kolom = page.locator("main table").last().getByRole("columnheader");
  await expect(kolom).toHaveText(["Nomor", "Tanggal", "Barang", "Total barang", "Status", "Aksi"]);
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(kolom).toHaveText(["Nomor", "Tanggal", "Barang", "Total barang", "Status", "Aksi"]);
});
