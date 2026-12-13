import type { Page } from "@playwright/test";

const tanggal = "2026-10-01";
const dibuat_pada = tanggal + "T00:00:00Z";
const view: Record<string, string> = {
  supplier: "ck_supplier", "bahan-baku": "ck_bahan", "inventori-stok": "ck_bahan",
  "purchase-order": "ck_purchase_order", "faktur-pembelian": "ck_faktur",
  "stok-opname": "ck_stok_opname", "stok-terbuang": "ck_stok_terbuang",
};
const rpc: Record<string, string> = {
  "acuan-produksi": "ck_acuan_produksi", "acuan-packing": "ck_acuan_packing",
  "rencana-produksi": "ck_rencana", "log-produksi": "ck_log_produksi",
};

export async function contohPagination(page: Page, slug: string, jumlah?: number) {
  const contoh = Array.from({ length: jumlah ?? 26 }, (_, i) => {
    const kode = "PAGE-" + String(i + 1).padStart(2, "0");
    return { id: kode, kode, sku: kode, nama: "Z Contoh " + kode, status: "aktif" };
  });
  const dokumen = (prefix: string) => contoh.map(({ id }) => ({
    id, nomor: prefix + "-" + id, tanggal, dibuat_pada, status: "Draf",
    barang: [], catatan: "", total: 0, supplier_id: "supplier-contoh",
  }));

  if (slug === "data-pembeli") {
    const alamat = "**/rest/v1/ck_pembeli?**";
    await page.route(alamat, async (route) => {
      if (new URL(route.request().url()).searchParams.has("id")) return route.fallback();
      const rows = contoh.map((b) => ({ ...b, telepon: "Fiktif", alamat: "", kota: "", keterangan: "" }));
      if (jumlah !== undefined) return route.fulfill({ json: rows });
      const response = await route.fetch();
      if (!response.ok()) return route.fulfill({ response });
      const asli = await response.json() as unknown[];
      return route.fulfill({ response, json: [...asli, ...rows] });
    });
    return () => page.unroute(alamat);
  }
  if (jumlah !== undefined && (slug === "harga-produk" || slug === "penjualan-ke-outlet")) {
    const harga = slug === "harga-produk";
    const alamat = "**/rest/v1/" + (harga ? "ck_harga_produk" : "ck_penjualan") + "?**";
    const rows = harga ? contoh.map((b) => ({
      item_id: b.id, jenis_item: "bahan", nama: b.nama, nama_varian: b.nama, satuan: "g",
      kelompok_id: null, kelompok_nama: "Bahan Baku", kategori: "Uji",
      stok_ck: 100, harga_jual: 200, harga_modal: 100,
    })) : dokumen("PJ").map((d) => ({
      ...d, status: "Final", pembeli_id: "p88-pembeli", pembeli_nama: "Pembeli Uji",
      pembeli_telepon: "", total_barang: 0, peran_pembuat: "inventory",
    }));
    await page.route(alamat, (route) => route.fulfill({ json: rows }));
    return () => page.unroute(alamat);
  }

  const namaView = view[slug];
  if (namaView) {
    const alamat = "**/rest/v1/" + namaView + "?**";
    const rows = ["ck_bahan", "ck_supplier"].includes(namaView)
      ? contoh.map((b) => ({ ...b, telepon: "Fiktif", monitor: false }))
      : dokumen(namaView === "ck_purchase_order" ? "PO" : namaView === "ck_faktur" ? "FP" : "STOK");
    await page.route(alamat, (route) => {
      if (new URL(route.request().url()).searchParams.has("id")) return route.fallback();
      return route.fulfill({ json: rows });
    });
    return () => page.unroute(alamat);
  }
  const namaRpc = rpc[slug];
  if (namaRpc) {
    const alamat = "**/rest/v1/rpc/" + namaRpc;
    await page.route(alamat, async (route) => {
      const data = route.request().postDataJSON()?.data ?? {};
      if (namaRpc === "ck_acuan_produksi")
        return route.fulfill({ json: contoh.map((b) => ({ ...b, jenis_produk: "Setengah jadi", satuan_hasil: "g", versi: [] })) });
      if (namaRpc === "ck_acuan_packing") {
        const rows = contoh.map((b) => ({ ...b, bahan: [], satuan_kemasan_id: "", modal: 0 }));
        return route.fulfill({ json: data.id ? rows.filter((b) => b.id === data.id) : rows });
      }
      if (data.tanggal || data.id || !data.ringkas) return route.fallback();
      if (namaRpc === "ck_rencana") return route.fulfill({ json: dokumen("RP").map((r, i) => ({
        ...r, tanggal: new Date(Date.UTC(2026, 9, 1 - i)).toISOString().slice(0, 10), baris: [],
      })) });
      const rows = dokumen("LP").map((r) => ({ ...r, status: "Selesai", produk_id: "", batch: 1, hasil_real: 1 }));
      if (jumlah !== undefined) return route.fulfill({ json: rows });
      const response = await route.fetch();
      if (!response.ok()) return route.fulfill({ response });
      const asli = await response.json() as unknown[];
      return route.fulfill({ response, json: [...asli, ...rows] });
    });
    return () => page.unroute(alamat);
  }
  return async () => {};
}
