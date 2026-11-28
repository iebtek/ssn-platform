"use client";

import { useSyncExternalStore } from "react";
import { packingContoh, produkContoh } from "./contoh";

function simpanDiTab<T extends { id: string }>(awal: T[]) {
  let daftar = awal;
  const pelanggan = new Set<() => void>();
  function langganan(ubah: () => void) {
    pelanggan.add(ubah);
    return () => { pelanggan.delete(ubah); };
  }
  function useDaftar() {
    return useSyncExternalStore(langganan, () => daftar, () => awal);
  }
  function simpan(item: T) {
    daftar = daftar.some(({ id }) => id === item.id)
      ? daftar.map((asal) => asal.id === item.id ? item : asal)
      : [...daftar, item];
    pelanggan.forEach((ubah) => ubah());
  }
  function hapus(id: string) {
    daftar = daftar.filter((item) => item.id !== id);
    pelanggan.forEach((ubah) => ubah());
  }
  return { useDaftar, simpan, hapus };
}

export const { useDaftar: useDaftarPacking, simpan: simpanPacking } = simpanDiTab(packingContoh);
export const { useDaftar: useDaftarProduk, simpan: simpanProduk, hapus: hapusProduk } = simpanDiTab(produkContoh);
