"use client";

import { useSyncExternalStore } from "react";
import { packingContoh } from "./contoh";
import type { Packing } from "./resep";

let daftar = packingContoh;
const pelanggan = new Set<() => void>();
function langganan(ubah: () => void) {
  pelanggan.add(ubah);
  return () => { pelanggan.delete(ubah); };
}
export function useDaftarPacking() {
  return useSyncExternalStore(langganan, () => daftar, () => packingContoh);
}
export function simpanPacking(packing: Packing) {
  daftar = daftar.some(({ id }) => id === packing.id)
    ? daftar.map((item) => item.id === packing.id ? packing : item)
    : [...daftar, packing];
  pelanggan.forEach((ubah) => ubah());
}
