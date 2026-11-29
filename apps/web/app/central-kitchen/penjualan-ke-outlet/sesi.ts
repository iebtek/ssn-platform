"use client";

import { useSyncExternalStore } from "react";
import { katalogJual, notaContoh, type IdBarang, type Nota } from "./contoh";

type Harga = Partial<Record<IdBarang, number | null>>;
const awal = { harga: {} as Harga, nota: notaContoh };
let isi = awal;
let dipulihkan = false;
const pelanggan = new Set<() => void>();
const kunci = "ssn:penjualan-contoh-p8f";

function baca() {
  if (!dipulihkan) {
    dipulihkan = true;
    try {
      const tersimpan = sessionStorage.getItem(kunci);
      if (tersimpan) isi = JSON.parse(tersimpan) as typeof awal;
    } catch {
      // Data contoh tetap tersedia dalam memori saat penyimpanan browser dibatasi.
    }
  }
  return isi;
}
function langganan(ubah: () => void) {
  pelanggan.add(ubah);
  return () => { pelanggan.delete(ubah); };
}
function simpan(patch: Partial<typeof awal>) {
  isi = { ...baca(), ...patch };
  try { sessionStorage.setItem(kunci, JSON.stringify(isi)); } catch { /* Memori cukup untuk navigasi dalam tab. */ }
  pelanggan.forEach((ubah) => ubah());
}

export const usePenjualanContoh = () => useSyncExternalStore(langganan, baca, () => awal);
export const simpanHarga = (harga: Harga) => simpan({ harga: { ...baca().harga, ...harga } });
export const simpanDaftarNota = (nota: Nota[]) => simpan({ nota });
export const hargaJual = (id: IdBarang, harga: Harga) =>
  Object.hasOwn(harga, id) ? harga[id] ?? null : katalogJual.find((p) => p.id === id)!.harga;
