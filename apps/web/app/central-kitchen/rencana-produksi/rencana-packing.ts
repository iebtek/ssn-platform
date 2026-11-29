import { hasilStandarRencana, isiKemasanRencana, kebutuhanBahanRencana, sisaPackingRencana } from "@ssn/domain";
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
      ...varian, jumlah, total: isiKemasanRencana(varian.isi, jumlah),
      bahan: acuan.bahan.map((id) => ({ id, jumlah: 1 })),
      nama: acuan.nama.replace(/^\[Contoh\] /, "").replace(/^Refill Pouch /, "Refill "),
      satuan: satuanKemasan[varian.id],
    };
  });
}

export function bahanRencana(rencana: readonly Rencana[], saldo: Record<Bahan, number>) {
  const { masak, packing } = kebutuhanBahanRencana(rencana.map((r) => ({
    batch: r.batch,
    resep: cariProduk(r.produk).resep.map(({ bahan: id, jumlah }) => ({ id, jumlah })),
    packing: varianRencana(r),
  })), saldo);
  return [
    { nama: "Bahan masak", baris: masak.map((r) => ({ ...r, ...bahan[r.id] })) },
    { nama: "Bahan packing", baris: packing.map((r) => ({ ...r, ...bahan[r.id] })) },
  ];
}

export function sisaRencana(rencana: Pick<Rencana, "produk" | "packing" | "batch">) {
  return sisaPackingRencana(cariProduk(rencana.produk).standar, rencana.batch, varianRencana(rencana));
}

export function hasilRencana(rencana: Pick<Rencana, "produk" | "batch">) {
  return hasilStandarRencana(cariProduk(rencana.produk).standar, rencana.batch);
}
