import { acuanPacking, bahan, cariProduk, type Bahan } from "../log-produksi/contoh";
import type { Rencana } from "../log-produksi/sesi";

export function varianRencana(rencana: Pick<Rencana, "produk" | "packing">) {
  const produk = cariProduk(rencana.produk);
  if (produk.jenis === "Sub Produk") return [];

  return produk.kemasan.map((varian) => {
    const jumlah = rencana.packing?.[varian.id] ?? 0;
    const acuan = acuanPacking[varian.id];
    const satuanKemasan = { botol150: "botol", botol250: "botol", refill: "pouch", vakum: "pack", plastik10: "pack" };
    return {
      ...varian, jumlah, total: jumlah * varian.isi, bahan: acuan.bahan,
      nama: acuan.nama.replace(/^\[Contoh\] /, "").replace(/^Refill Pouch /, "Refill "),
      satuan: satuanKemasan[varian.id],
    };
  });
}

export function kebutuhanPacking(rencana: readonly Pick<Rencana, "produk" | "packing">[]) {
  const jumlah = new Map<Bahan, number>();
  for (const r of rencana) {
    for (const varian of varianRencana(r)) {
      if (!varian.jumlah) continue;
      for (const id of varian.bahan) jumlah.set(id, (jumlah.get(id) ?? 0) + varian.jumlah);
    }
  }
  return Array.from(jumlah, ([id, butuh]) => ({ id, ...bahan[id], butuh }));
}

export function sisaRencana(rencana: Pick<Rencana, "produk" | "packing" | "batch">) {
  return cariProduk(rencana.produk).standar * rencana.batch -
    varianRencana(rencana).reduce((total, varian) => total + varian.total, 0);
}
