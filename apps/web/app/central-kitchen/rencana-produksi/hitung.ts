import { hasilStandarRencana, isiKemasanRencana, kebutuhanBahanRencana, sisaPackingRencana } from "@ssn/domain";
import { dataBarang, resepProduksi, type KatalogProduksi, type detailRencana } from "../log-produksi/data";
import type { Rencana } from "../log-produksi/sesi";

export function produkRencana(katalog: KatalogProduksi, r: Pick<Rencana, "produk" | "versiId">) {
  return resepProduksi(katalog, r.produk, r.versiId);
}

export function varianRencana(katalog: KatalogProduksi, r: Rencana) {
  return (produkRencana(katalog, r)?.kemasan ?? []).filter((v) => r.versiId || v.aktif).map((v) => {
    const jumlah = r.packing?.[v.id] ?? 0;
    return { ...v, jumlah, total: isiKemasanRencana(v.isi, jumlah) };
  });
}

type KebutuhanServer = Awaited<ReturnType<typeof detailRencana>>["kebutuhan"];

export function bahanRencana(katalog: KatalogProduksi, rencana: Rencana[], server?: KebutuhanServer) {
  const saldo = Object.fromEntries(Object.values(katalog.barang).map((b) => [b.id, b.saldo]));
  const { masak, packing } = server ? {
    masak: server.filter((b) => b.kelompok === "masak").map(dariServer),
    packing: server.filter((b) => b.kelompok === "packing").map(dariServer),
  } : kebutuhanBahanRencana(rencana.map((r) => ({
    batch: r.batch,
    resep: (produkRencana(katalog, r)?.bahan ?? []).map((b) => ({ id: b.item_id, jumlah: b.takaran })),
    packing: varianRencana(katalog, r),
  })), saldo);
  return [
    { nama: "Bahan masak", baris: masak.map((r) => ({ ...dataBarang(katalog, r.id), ...r })) },
    { nama: "Bahan packing", baris: packing.map((r) => ({ ...dataBarang(katalog, r.id), ...r })) },
  ];
}

function dariServer(r: KebutuhanServer[number]) {
  return { id: r.item_id, butuh: r.jumlah, kurang: r.kurang, stok: r.stok };
}

export function sisaRencana(katalog: KatalogProduksi, r: Rencana) {
  return r.sisa ?? sisaPackingRencana(produkRencana(katalog, r)?.hasil_standar ?? 0, r.batch, varianRencana(katalog, r));
}

export function hasilRencana(katalog: KatalogProduksi, r: Rencana) {
  return hasilStandarRencana(produkRencana(katalog, r)?.hasil_standar ?? 0, r.batch);
}
