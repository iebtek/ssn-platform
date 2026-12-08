import { tungguDokumenPembelian } from "./siap-dokumen-pembelian";
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { lampirkanNotaUji } from "./p14b-nota-fixture";

const daftarPO = "/central-kitchen/purchase-order/";
const daftarFaktur = "/central-kitchen/faktur-pembelian/";

for (const daftarTertinggal of [false, true]) {
  test("BUG-6 · Owner melihat Cek harga setelah Final dari PO" + (daftarTertinggal ? " saat daftar tertinggal" : ""), async ({ browser }, info) => {
    const kode = randomUUID().slice(0, 8);
    const owner = await sesiUji("qa-bug6-" + kode, "owner", true);
    const { rpc } = aksesProduksi(owner.access_token);
    const supplier = await rpc<string>("ck_simpan_supplier", { nama: "Supplier BUG-6 " + kode, telepon: "uji" });
    const bahan = await rpc<string>("ck_simpan_bahan", {
      nama: "Bahan BUG-6 " + kode, sku: "BUG6-" + kode, satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }],
    });
    const po = await rpc<{ id: string; nomor: string }>("ck_simpan_po", { tanggal: hariProduksi, supplier_id: supplier,
      baris: [{ bahan_id: bahan, satuan: "kg", qty: 2, harga_satuan: 40000 }],
    });
    const context = await browser.newContext({ ...info.project.use, storageState: storageUji(owner) });
    const page = await context.newPage();
    const tombol = (nama: string) => page.getByRole("button", { name: nama, exact: true });
    const wilayah = page.getByRole("region", { name: "Pembayaran faktur" });
    const { promise: izinkanBaca, resolve: lanjutBaca } = Promise.withResolvers<void>();
    try {
      // Tahan permintaan, lalu jalankan Edge dan SQL nyata dalam mode contoh.
      await page.route("**/functions/v1/nota-baca", async (route) => {
        if (route.request().method() === "POST") await izinkanBaca;
        await route.continue();
      });
      let tahanDaftar = false;
      if (daftarTertinggal) {
        await page.route("**/rest/v1/ck_faktur?*", async (route) => {
          const url = new URL(route.request().url());
          // Pembacaan ulang dokumen belum melihat Faktur yang baru dibuat.
          // Kueri status nota terpisah tetap dijawab database.
          if (tahanDaftar && url.searchParams.has("id") && url.searchParams.has("order")) {
            return route.fulfill({ json: [], headers: { "x-uji-daftar-lama": "1" } });
          }
          await route.continue();
        });
      }
      await page.goto(daftarPO);
      await page.getByRole("textbox", { name: "Cari dokumen" }).fill(po.nomor);
      await tombol("Aksi " + po.nomor).click();
      await page.getByRole("menuitem", { name: "Buat Faktur Pembelian", exact: true }).click();
      await expect(page.getByRole("link", { name: "Kembali ke Purchase Order", exact: true })).toBeVisible();
      await page.getByLabel("Diterima", { exact: true }).fill("2");
      await lampirkanNotaUji(page);

      tahanDaftar = daftarTertinggal;
      const simpanFinal = page.waitForResponse((r) => r.url().endsWith("/rpc/ck_simpan_faktur") && r.ok());
      const antreBaca = page.waitForResponse((r) => r.request().method() === "POST" && r.url().endsWith("/functions/v1/nota-baca"));
      const daftarLama = daftarTertinggal ? page.waitForResponse((r) => !!r.headers()["x-uji-daftar-lama"]) : undefined;
      await tombol("Simpan Final").click();
      await tombol("Ya, Simpan").click();
      const faktur = await (await simpanFinal).json() as { id: string; nomor: string };
      await expect(wilayah).toHaveText("Dibaca AI…");
      await expect(tombol("Cek harga")).toHaveCount(0);
      await daftarLama;
      lanjutBaca();
      expect((await antreBaca).status()).toBe(202);
      await expect.poll(() => rpc("ck_rincian_cek_nota", { id: faktur.id })).toMatchObject({ status: "perlu_cek", contoh: true });
      await expect.soft(wilayah).toHaveText("Perlu cek harga", { timeout: 10_000 });
      await expect.soft(tombol("Cek harga")).toBeEnabled();
      await expect(page).toHaveURL((url) => url.pathname === daftarFaktur && url.searchParams.get("po") === po.id);
      if (!info.errors.length) {
        if (daftarTertinggal && info.project.name.startsWith("chromium"))
          await page.screenshot({ path: info.outputPath("cek-harga.png"), animations: "disabled" });
        await tombol("Cek harga").click();
        await expect(page).toHaveURL((url) => url.searchParams.get("cek") === faktur.id);
      }

      tahanDaftar = false;
      async function tungguDetail(buka: () => Promise<unknown>) {
        const [baris] = await Promise.all([
          page.waitForResponse((r) => {
            const url = new URL(r.url());
            return url.pathname.endsWith("/ck_faktur_baris") && url.searchParams.get("faktur_id") === "eq." + faktur.id;
          }),
          buka(),
        ]);
        expect(baris.ok(), "Baris Faktur termuat untuk detail yang dibuka").toBe(true);
        await tungguDokumenPembelian(page);
      }
      await tungguDetail(() => page.goto(daftarFaktur + "?id=" + faktur.id));
      await expect(tombol("Cek harga")).toBeEnabled();
      await tungguDetail(() => page.reload());
      await expect(wilayah).toHaveText("Perlu cek harga");
      await expect(tombol("Cek harga")).toBeEnabled();
    } finally {
      lanjutBaca();
      await context.close();
    }
  });
}
