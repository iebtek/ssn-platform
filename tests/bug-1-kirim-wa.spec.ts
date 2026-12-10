import { expect, test } from "@playwright/test";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storageUji } from "./local-auth.mjs";

test("Bilah PO tetap di tempat saat dialog WhatsApp dimuat dan dibuka ulang", async ({ browser, baseURL }, info) => {
  const kode = crypto.randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-bug-1-" + kode, "purchasing", true);
  const { rpc } = aksesProduksi(sesi.access_token);
  const [supplier_id, bahan_id] = await Promise.all([
    rpc<string>("ck_simpan_supplier", { nama: "Pemasok Uji " + kode, telepon: "uji" }),
    rpc<string>("ck_simpan_bahan", {
      nama: "Tepung Uji " + kode, sku: "BUG1-" + kode,
      satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }],
    }),
  ]);
  const po = await rpc<{ id: string; nomor: string }>("ck_simpan_po", {
    tanggal: hariProduksi, supplier_id,
    baris: [{ bahan_id, satuan: "kg", qty: 1, harga_satuan: 12000 }],
  });

  const konteks = await browser.newContext({ ...info.project.use, baseURL, storageState: storageUji(sesi) });
  const diminta = Promise.withResolvers<void>();
  const lanjut = Promise.withResolvers<void>();
  try {
    const page = await konteks.newPage();
    const [baris] = await Promise.all([
      page.waitForResponse((r) => {
        const url = new URL(r.url());
        return url.pathname.endsWith("/ck_purchase_order_baris") && url.searchParams.get("po_id") === "eq." + po.id;
      }),
      page.goto("/central-kitchen/purchase-order/?id=" + po.id),
    ]);
    expect(baris.ok(), "Baris PO termuat sebelum mengukur bilah").toBe(true);
    const bilah = page.getByRole("region", { name: "Ringkasan", exact: true });
    const kirim = bilah.getByRole("button", { name: "Kirim ke WA", exact: true });
    const dialog = page.getByRole("dialog", { name: "Kirim " + po.nomor + " ke WhatsApp" });
    const teksMemuat = page.getByText("Menyiapkan dialog WhatsApp…", { exact: true });
    await expect(kirim).toBeEnabled();
    const posisiAwal = await bilah.boundingBox();

    // Tahan respons modul dialog, terlepas dari nama berkas hasil build.
    await page.route((url) => url.pathname.startsWith("/_next/static/chunks/") && url.pathname.endsWith(".js"), async (rute) => {
      const respons = await rute.fetch();
      if ((await respons.text()).includes("Isi nomor WhatsApp penerima yang valid.")) {
        diminta.resolve();
        await lanjut.promise;
      }
      await rute.fulfill({ response: respons });
    });

    await kirim.click();
    await diminta.promise;
    await page.evaluate(() => new Promise<void>((selesai) => {
      requestAnimationFrame(() => requestAnimationFrame(() => selesai()));
    }));
    await expect(dialog).toHaveCount(0);
    expect(await teksMemuat.count(), "Teks pemuatan tidak boleh masuk ke tata letak halaman").toBe(0);
    expect(await bilah.boundingBox()).toEqual(posisiAwal);
    if (process.env.BUG_1_GAMBAR && info.project.name.startsWith("chromium")) {
      await page.screenshot({
        path: "docs/modul/produksi-ck/qa-screenshot/bug-1/po-menunggu-" + page.viewportSize()!.width + ".png",
        animations: "disabled",
      });
    }
    lanjut.resolve();

    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Batal", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    expect(await bilah.boundingBox()).toEqual(posisiAwal);
    await kirim.click();
    await expect(dialog).toBeVisible();
    await expect(teksMemuat).toHaveCount(0);
  } finally {
    lanjut.resolve();
    try {
      await Promise.all(konteks.pages().map((page) => page.unrouteAll({ behavior: "wait" })));
    } finally {
      await konteks.close();
    }
  }
});
