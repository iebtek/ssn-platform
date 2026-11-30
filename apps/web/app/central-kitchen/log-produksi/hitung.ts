import { hitungPacking, kebutuhanMasakLog, type PackingLog, type ResepLog } from "@ssn/domain";
import { dataBarang, type KatalogProduksi, type ResepProduksi } from "./data";
import type { Log, LogMasak, Packing } from "./sesi";

export function resepLog(katalog: KatalogProduksi, p: ResepProduksi, masak?: Pick<LogMasak, "sebelum" | "timbang" | "harga">): ResepLog {
  return {
    versi: p.nomor, barang: p.produk_id, jenis: p.jenis, standar: p.hasil_standar, biayaTambahan: p.biaya, toleransi: p.toleransi,
    bahan: p.bahan.map((t) => ({
      barang: t.item_id, takaran: t.takaran, modal: masak?.harga?.[t.item_id] ?? dataBarang(katalog, t.item_id).harga,
      menyusut: t.menyusut, sebelum: masak?.sebelum?.[t.item_id], sesudah: masak?.timbang[t.item_id],
    })),
  };
}

export function kebutuhanLog(katalog: KatalogProduksi, p: ResepProduksi, batch: number, sebelum?: LogMasak["sebelum"]) {
  return p.bahan.map((t) => ({
    ...dataBarang(katalog, t.item_id),
    butuh: Number(kebutuhanMasakLog(t.takaran, batch, sebelum?.[t.item_id]).decimal(3)),
  }));
}
export function bahanPackingLog(katalog: KatalogProduksi, p: ResepProduksi, id: string) {
  const kemasan = p.kemasan.find((v) => v.id === id);
  return (kemasan?.bahan ?? []).map((b) => ({ barang: b.id, takaran: b.jumlah, modal: dataBarang(katalog, b.id).harga }));
}
export function packingLog(katalog: KatalogProduksi, p: ResepProduksi, packing: Packing, id: string): PackingLog {
  return {
    id, tanggal: packing.tanggal, dibuang: packing.dibuang, catatan: packing.catatan, jumlahFoto: packing.fotoQC?.length ?? 0,
    baris: packing.baris.map((r) => ({
      ...r, barang: r.id, isi: p.kemasan.find((k) => k.id === r.id)?.isi ?? 0, bahan: bahanPackingLog(katalog, p, r.id),
    })),
  };
}
export function ukuranPacking(katalog: KatalogProduksi, p: ResepProduksi, packing: Packing) {
  return hitungPacking(packingLog(katalog, p, packing, "").baris, packing.dibuang);
}

export function minusPacking(katalog: KatalogProduksi, p: ResepProduksi, packing: Packing, lama?: Packing) {
  const perlu = new Map<string, number>();
  for (const [kejadian, tanda] of [[packing, 1], [lama, -1]] as const)
    for (const baris of kejadian?.baris ?? [])
      for (const b of bahanPackingLog(katalog, p, baris.id))
        perlu.set(b.barang, (perlu.get(b.barang) ?? 0) + tanda * b.takaran * baris.jumlah);
  return [...perlu].flatMap(([id, qty]) => {
    const b = dataBarang(katalog, id);
    return qty > 0 && b.saldo < qty ? [{ ...b, saldo: b.saldo - qty }] : [];
  });
}

export function modalPackingTersimpan(log: Log, id: string) {
  return log.packing.slice().reverse().flatMap((p) => p.baris).find((b) => b.id === id)?.modal;
}
