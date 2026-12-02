import type { Barang } from "../inventori-stok/data";
import type { Isian } from "./transaksi";

export function kunciOpname(id: string, barang: Map<string, Barang>) {
  const induk = barang.get(id)?.indukId;
  return induk && barang.has(induk) ? induk : id;
}

export function kelompokOpname<T extends { row: Isian }>(baris: T[], barang: Map<string, Barang>) {
  const kelompok = new Map<string, T[]>();
  for (const item of baris) {
    const id = kunciOpname(item.row.id, barang);
    const anggota = kelompok.get(id);
    if (anggota) anggota.push(item);
    else kelompok.set(id, [item]);
  }
  return [...kelompok].map(([id, anggota]) => ({
    id, barang: barang.get(id), anggota: [...anggota].sort((a, b) =>
      Number(b.row.id === id) - Number(a.row.id === id)),
  }));
}
