"use client";

import { useMuatDaftar } from "../_bersama/muat";
import type { Barang } from "./nota";
import { daftarKatalog } from "./data";

const katalogKosong: Barang[] = [];
export function useKatalogPenjualan() {
  const katalog = useMuatDaftar(daftarKatalog, "penjualan:katalog");
  return { ...katalog, data: katalog.data ?? katalogKosong };
}
