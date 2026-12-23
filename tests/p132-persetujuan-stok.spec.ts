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

async function contoh() {
  const kode = randomUUID().slice(0, 8);
  const akun = await sesiUji("qa-p132-inv-" + kode, "inventory", true);
  const api = aksesProduksi(akun.access_token);
  const nama = "[C#5] Bahan " + kode;
  const bahan = await api.rpc<string>("ck_simpan_bahan", {
    nama, sku: "P132-" + kode, satuan: [{ satuan: "g", konversi_ke_dasar: 1 }],
  });
  await api.rpc("ck_simpan_opname", {
    tanggal: hariProduksi, baris: [{ item_id: bahan, rincian_satuan: { g: 100 } }],
  });
  const data = { tanggal: hariProduksi, baris: [{ item_id: bahan, satuan: "g", qty: 15, alasan: "Rusak" }] };
  async function call(path: string, body?: { data: object }) {
    const respons = await api.permintaan(path, body?.data);
    if (!respons.ok) throw Error(path + " gagal (" + respons.status + "): " + (await respons.json()).message);
    return respons.json();
  }
  return {
    akun, kode, api, nama, bahan, data,
    ajukan: () => ajukanTerbuangDenganFoto(
      Object.assign(call, { foto: (path: string) => unggahFotoUji(process.env.NEXT_PUBLIC_SUPABASE_URL, akun, path) }), data,
    ) as Promise<{ id: string; nomor: string }>,
  };
}

async function lebarPas(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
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
    await dialog.getByRole("button", { name: "Setujui", exact: true }).click();
    await expect(judulStatus(tab, "Disetujui")).toBeVisible();
    await expect(notifikasi(tab, /disetujui\./)).toHaveCount(1);
    expect(await uji.api.saldo(uji.bahan)).toBe(85);
    const gerak = await uji.api.permintaan("ck_kartu_stok?dokumen_id=eq." + draf.id);
    expect(await gerak.json()).toMatchObject([{ perubahan: -15, tanggal: hariProduksi }]);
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

    await baca.reload();
    await expect(judulStatus(baca, "Menunggu persetujuan")).toBeVisible();
    await expect(tombol(baca, "Setujui")).toHaveCount(0);
    await expect(tombol(baca, "Tolak")).toHaveCount(0);
    const pemilik = await owner.newPage();
    await pemilik.goto(jalur + "?id=" + draf.id);
    await expect(tombol(pemilik, "Setujui")).toBeEnabled();
    await expect(tombol(pemilik, "Tolak")).toBeEnabled();
  } finally {
    await Promise.all([manager.close(), finance.close(), owner.close(), inventory.close()]);
  }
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
      if (process.env.P132_BUKTI && info.project.name.startsWith("chromium") && (tema === "light" || nama === "tolak" || nama === "kartu")) {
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
    await expect(tombol(page, "Setujui")).toBeVisible();
    await tangkap("rincian");
    if (hp) await page.setViewportSize({ width: 360, height: 520 });
    await tombol(page, "Tolak").click();
    const dialog = page.getByRole("alertdialog", { name: "Tolak dokumen?" });
    await expect(dialog.getByLabel("Alasan penolakan")).toBeInViewport();
    await expect(dialog.getByRole("button", { name: "Tolak", exact: true })).toBeInViewport();
    const kotak = (await dialog.boundingBox())!;
    expect(kotak.width).toBeLessThanOrEqual(page.viewportSize()!.width - 32);
    expect(kotak.height).toBeLessThanOrEqual(page.viewportSize()!.height - 32);
    await tangkap("tolak");

    await page.route("**/rest/v1/ck_stok_terbuang?*", (route) => route.fulfill({ json: [] }));
    await page.goto(jalur);
    await expect(page.getByText("Tidak ada dokumen yang menunggu persetujuan.", { exact: true })).toBeVisible();
    await expect(tombol(page, "Buka atau tutup Menunggu persetujuan")).toHaveCount(0);
  });
}
