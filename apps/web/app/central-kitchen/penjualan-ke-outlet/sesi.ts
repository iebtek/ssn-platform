"use client";

import { useMuatDaftar } from "../_bersama/muat";
import { notaContoh, type Barang } from "./contoh";
import { daftarKatalog } from "./data";

// Beranda masih menampilkan data contoh hingga integrasi P11f.
const contohBeranda = { nota: notaContoh };
export const usePenjualanContoh = () => contohBeranda;

const katalogKosong: Barang[] = [];
export function useKatalogPenjualan() {
  const katalog = useMuatDaftar(daftarKatalog, "penjualan:katalog");
  return { ...katalog, data: katalog.data ?? katalogKosong };
}
