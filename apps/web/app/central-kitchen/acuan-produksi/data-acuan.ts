"use client";

import { alasanHapusAcuan } from "@ssn/domain";
import { useSyncExternalStore } from "react";
import { kategoriProdukContoh, packingContoh, produkContoh, produkPernahDipakaiContoh, satuanKemasanContoh } from "./contoh";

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

const packing = simpanDiTab(packingContoh);
const satuanKemasan = simpanDiTab(satuanKemasanContoh);
export const { useDaftar: useDaftarPacking, simpan: simpanPacking } = packing;
export const useSatuanKemasan = satuanKemasan.useDaftar;
const produk = simpanDiTab(produkContoh);
const kategori = simpanDiTab(kategoriProdukContoh);
export const { useDaftar: useDaftarProduk, simpan: simpanProduk } = produk;
export const useKategoriProduk = kategori.useDaftar;

export function resepPemakaiPacking(id: string, daftar = produk.baca()) {
  return daftar.filter((item) => !item.terhapus &&
    item.versi.some((versi) => versi.kemasan.some((kemasan) => kemasan.id === id))).length;
}

export function hapusPacking(id: string) {
  const alasan = alasanHapusAcuan("Packing", resepPemakaiPacking(id));
  if (alasan) throw new Error(alasan);
  packing.hapus(id);
}

export function produkPernahDipakai(id: string, daftar = produk.baca()) {
  return Number(produkPernahDipakaiContoh.has(id)) + daftar.filter((item) => item.id !== id &&
    item.versi.some((versi) => versi.baris.some((baris) => baris.id === id))).length;
}

export function hapusProduk(id: string) {
  const item = produk.baca().find((p) => p.id === id && !p.terhapus);
  if (!item || alasanHapusAcuan("Produk", produkPernahDipakai(id))) return false;
  produk.simpan({ ...item, terhapus: true });
  return true;
}

export function simpanSatuanKemasan(teks: string, id?: string) {
  const nama = teks.trim().replace(/\s+/g, " ");
  if (!nama || nama.length > 30) throw new Error("Isi nama satuan maksimal 30 karakter.");
  if (satuanKemasan.baca().some((item) => item.id !== id && item.nama.toLocaleLowerCase("id") === nama.toLocaleLowerCase("id"))) {
    throw new Error("Nama satuan sudah ada.");
  }
  satuanKemasan.simpan({ id: id ?? crypto.randomUUID(), nama });
}

export function hapusSatuanKemasan(id: string) {
  if (packing.baca().some((item) => item.satuanId === id)) throw new Error("Satuan masih dipakai di Acuan Packing.");
  satuanKemasan.hapus(id);
}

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
