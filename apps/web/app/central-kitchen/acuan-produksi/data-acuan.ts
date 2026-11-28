"use client";

import { useSyncExternalStore } from "react";
import { kategoriProdukContoh, packingContoh, produkContoh } from "./contoh";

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
  return { useDaftar, simpan, hapus, baca: () => daftar };
}

export const { useDaftar: useDaftarPacking, simpan: simpanPacking } = simpanDiTab(packingContoh);
const produk = simpanDiTab(produkContoh);
const kategori = simpanDiTab(kategoriProdukContoh);
export const { useDaftar: useDaftarProduk, simpan: simpanProduk } = produk;
export const useKategoriProduk = kategori.useDaftar;

export function simpanKategoriProduk(teks: string, id?: string) {
  const nama = teks.trim().replace(/\s+/g, " ");
  if (!nama || nama.length > 30) throw new Error("Isi nama kategori maksimal 30 karakter.");
  if (kategori.baca().some((item) => item.id !== id && item.nama.toLocaleLowerCase("id") === nama.toLocaleLowerCase("id"))) {
    throw new Error("Nama kategori sudah ada.");
  }
  kategori.simpan({ id: id ?? crypto.randomUUID(), nama });
}

export function hapusKategoriProduk(id: string) {
  const dipakai = produk.baca().filter((item) => item.kategoriId === id).length;
  if (dipakai) throw new Error("Dipakai " + dipakai + " produk. Pindahkan dulu produknya ke kategori lain.");
  kategori.hapus(id);
}
