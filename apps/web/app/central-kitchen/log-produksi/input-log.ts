import { kebutuhanMasakLog, type BahanPackingLog, type PackingLog, type ResepLog } from "@ssn/domain";
import { acuanPacking, bahan, cariProduk, type JenisKemasan, type Produk } from "./contoh";
import type { LogMasak, Packing } from "./sesi";

export function resepLog(p: Produk, masak?: Pick<LogMasak, "timbang" | "sebelum">): ResepLog {
  return {
    versi: p.versi, barang: p.id, jenis: p.jenis, standar: p.standar, biayaTambahan: p.biaya, toleransi: p.toleransi,
    bahan: p.resep.map((t) => ({
      barang: t.bahan, takaran: t.jumlah, modal: bahan[t.bahan].harga, menyusut: t.susut, sebelum: masak?.sebelum?.[t.bahan], sesudah: masak?.timbang[t.bahan],
    })),
  };
}

export function bahanPackingLog(id: JenisKemasan): BahanPackingLog[] {
  return acuanPacking[id].bahan.map((barang) => ({ barang, takaran: 1, modal: bahan[barang].harga }));
}

export function packingLog(produk: string, packing: Packing, id: string): PackingLog {
  const p = cariProduk(produk);
  return {
    id, tanggal: packing.tanggal, dibuang: packing.dibuang, catatan: packing.catatan, jumlahFoto: packing.fotoQC?.length ?? 0,
    baris: packing.baris.map((r) => ({
      ...r, barang: p.id + ":" + r.id, isi: p.kemasan.find((k) => k.id === r.id)!.isi, bahan: bahanPackingLog(r.id as JenisKemasan),
    })),
  };
}

export function kebutuhanLog(p: Produk, batch: number, sebelum?: LogMasak["sebelum"]) {
  return p.resep.map((t) => ({ id: t.bahan, ...bahan[t.bahan], butuh: Number(kebutuhanMasakLog(t.jumlah, batch, sebelum?.[t.bahan]).decimal(3)) }));
}
