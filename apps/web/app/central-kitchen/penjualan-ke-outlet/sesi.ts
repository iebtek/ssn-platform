"use client";

import { useMuatDaftar } from "../_bersama/muat";
import type { Barang } from "./nota";
import { daftarKatalog } from "./data";

const katalogKosong: Barang[] = [];
export const kunciKatalogPenjualan = "penjualan:katalog";
export function useKatalogPenjualan() {
  const katalog = useMuatDaftar(daftarKatalog, kunciKatalogPenjualan);
  return { ...katalog, data: katalog.data ?? katalogKosong };
}
