import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { klikAksiBilah } from "./bilah-aksi";
import { aksesProduksi } from "./fixture-produksi-db";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { buktiVisualP91 } from "./p91-bukti-visual";
import { portJalur } from "../scripts/lokal/port.mjs";

function isiJadwalLama(id: string) {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api || !/^[a-f0-9-]{36}$/.test(id)) {
    throw new Error("Fixture PO P91 memerlukan Supabase lokal.");
  }
  execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-Xq", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: `update ck.purchase_order set pengambilan=jsonb_build_object(
      'tanggal',(statement_timestamp() at time zone 'Asia/Jakarta')::date-1,'tujuan','00','catatan','Jadwal uji')
      where id='${id}' and status='Draf';
      update hrd.ambil_barang set perlu_atur_ulang=true where po_id='${id}';`,
    stdio: ["pipe", "pipe", "pipe"],
  });
}

for (const aksi of ["Final", "Void"]) {
  test(`panel langsung mengikuti status setelah ${aksi} tanpa membuka ulang detail`, async ({ browser }, info) => {
    const kode = randomUUID().slice(0, 8);
    const owner = await sesiUji("qa-p91-panel-" + kode, "owner", true);
    const { rpc } = aksesProduksi(owner.access_token);
    const [bahan, supplier, jadwal] = await Promise.all([
      rpc<string>("ck_simpan_bahan", { nama: "Bahan panel " + kode, sku: "P91-PANEL-" + kode,
        satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }] }),
      rpc<string>("ck_simpan_supplier", { nama: "Pemasok panel " + kode, telepon: "uji" }),
      rpc<{ hari_ini: string; hari: number[]; pengecualian: Record<string,string> }>("hrd_pengambilan_po", {}),
    ]);
    const tanggal = new Date(jadwal.hari_ini + "T00:00:00Z");
    const boleh = () => {
      const tanggalIso = tanggal.toISOString().slice(0, 10);
      const khusus = jadwal.pengecualian[tanggalIso];
      return khusus === "Tambah rute" || (!khusus && jadwal.hari.includes(tanggal.getUTCDay() || 7));
    };
    while (!boleh()) tanggal.setUTCDate(tanggal.getUTCDate() + 1);
    const po = await rpc<{ id: string }>("ck_simpan_po", { draf: aksi === "Final", tanggal: jadwal.hari_ini, supplier_id: supplier,
      baris: [{ bahan_id: bahan, satuan: "kg", qty: 2, harga_satuan: 3000 }],
      pengambilan: { tanggal: tanggal.toISOString().slice(0, 10), tujuan: "00" } });
    isiJadwalLama(po.id);
    const page = await browser.newPage({ ...info.project.use, storageState: storageUji(owner) });
    try {
      await page.goto("/central-kitchen/purchase-order/?id=" + po.id);
      const panel = page.getByRole("region", { name: "Pengambilan barang" });
      const aturUlang = panel.getByRole("button", { name: "Simpan tanggal" });
      await expect(panel).toBeVisible();
      const awal = page.url();
      await page.evaluate(() => { document.documentElement.dataset.p91Panel = "tetap"; });
      if (aksi === "Final") {
        await expect(panel.getByRole("link", { name: "Lihat tugas" })).toHaveCount(0);
        await klikAksiBilah(page, "Simpan Final");
        const [respons] = await Promise.all([page.waitForResponse("**/rpc/ck_simpan_po"),
          page.getByRole("alertdialog").getByRole("button", { name: "Ya, Simpan" }).click()]);
        expect(respons.ok()).toBe(true);
        expect(respons.request().postDataJSON().data).not.toHaveProperty("pengambilan");
        await expect(panel.getByRole("link", { name: "Lihat tugas" })).toHaveAttribute("href", "/head-office/checkpoint/?tab=pantau&ambil=" + po.id);

        await expect(panel.getByText("Terlewat", { exact: true })).toBeVisible();
        await panel.getByRole("button", { name: "Jadwalkan ulang", exact: true }).click();
        await expect(aturUlang).toBeVisible();
      } else {
        await expect(aturUlang).toBeVisible();
        await klikAksiBilah(page, "Void");
        const dialog = page.getByRole("alertdialog");
        await dialog.getByRole("textbox", { name: "Alasan Void" }).fill("Batalkan PO sintetis");
        const [respons] = await Promise.all([page.waitForResponse("**/rpc/ck_void_po"),
          dialog.getByRole("button", { name: /^Void/ }).click()]);
        expect(respons.ok()).toBe(true);
        await expect(panel.getByText("Dibatalkan", { exact: true })).toBeVisible();
        await expect(aturUlang).toHaveCount(0);
        await expect(panel.getByRole("button", { name: "Konfirmasi Tidak bisa diambil" })).toHaveCount(0);
      }
      await expect(page).toHaveURL(awal);
      await expect(page.locator("html")).toHaveAttribute("data-p91-panel", "tetap");
      if (aksi === "Final") {
        await page.goto("/central-kitchen/faktur-pembelian/?po=" + po.id);
        const judul = ["Informasi Dokumen", "Pengambilan barang", "Barang Diterima"];
        await expect(page.getByRole("heading", { name: "Pengambilan barang", exact: true })).toBeVisible();
        await expect(page.getByRole("heading", { level: 2 }).filter({ hasText: /^(Informasi Dokumen|Pengambilan barang|Barang Diterima)$/ }))
          .toHaveText(judul);
        await expect(panel.getByRole("switch")).toHaveCount(0);
        await buktiVisualP91(page, info, "faktur-urutan-kartu");
        if (process.env.P91_VISUAL) {
          await panel.evaluate((el) => el.scrollIntoView({ block: "center" }));
          await buktiVisualP91(page, info, "faktur-urutan-rincian");
        }
      }
    } finally {
      await page.context().close();
    }
  });
}
