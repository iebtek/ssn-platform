"use client";

import { useSyncExternalStore } from "react";
import { db, pesanGalatCK } from "@ssn/db";
import { useMuatDaftar } from "../_bersama/muat";
import { kategoriCK } from "../_bersama/master-ck";
import { katalogJual, notaContoh, siapkanBahanNota, type BahanOutlet, type IdBarang, type Nota } from "./contoh";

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
    siapkanBahanNota(isi.nota);
  }
  return isi;
}
function langganan(ubah: () => void) {
  pelanggan.add(ubah);
  return () => { pelanggan.delete(ubah); };
}
function simpan(patch: Partial<typeof awal>) {
  isi = { ...baca(), ...patch };
  if (patch.nota) siapkanBahanNota(patch.nota);
  try { sessionStorage.setItem(kunci, JSON.stringify(isi)); } catch { /* Memori cukup untuk navigasi dalam tab. */ }
  pelanggan.forEach((ubah) => ubah());
}

export const usePenjualanContoh = () => useSyncExternalStore(langganan, baca, () => awal);
export const simpanHarga = (harga: Harga) => simpan({ harga: { ...baca().harga, ...harga } });
export const simpanDaftarNota = (nota: Nota[]) => simpan({ nota });
export const hargaJual = (id: IdBarang, harga: Harga) =>
  Object.hasOwn(harga, id) ? harga[id] ?? null : katalogJual.find((p) => p.id === id)?.harga ?? null;

async function muatBahanOutlet(): Promise<BahanOutlet[]> {
  const bahan: BahanOutlet[] = [];
  for (let awal = 0; ; awal += 100) {
    const hasil = await db().from("ck_bahan").select("id,nama,kategori_id")
      .eq("status", "aktif").eq("bisa_dijual", true).order("nama").order("id").range(awal, awal + 99);
    if (hasil.error) throw Error(pesanGalatCK(hasil.error));
    if (!hasil.data.length) return bahan;
    const ids = hasil.data.map((b) => b.id);
    const [satuan, saldo, kategori] = await Promise.all([
      db().from("ck_bahan_satuan").select("bahan_id,satuan").eq("urutan", 1).in("bahan_id", ids),
      db().from("ck_stok_saldo").select("item_id,saldo,harga_modal").eq("jenis_item", "bahan").in("item_id", ids),
      kategoriCK(),
    ]);
    if (satuan.error || saldo.error) throw Error(pesanGalatCK(satuan.error ?? saldo.error!));
    const unit = new Map(satuan.data?.map((u) => [u.bahan_id, u.satuan]));
    const stok = new Map(saldo.data?.map((r) => [r.item_id, r]));
    const namaKategori = new Map(kategori.map((k) => [k.id, k.nama]));
    for (const b of hasil.data) {
      const dasar = unit.get(b.id);
      if (!dasar) continue;
      bahan.push({
        id: b.id, nama: b.nama, jenis: "Bahan Baku", bisaDijual: true,
        kategori: namaKategori.get(b.kategori_id ?? "") ?? "Tanpa kategori",
        satuan: dasar, masuk: stok.get(b.id)?.saldo ?? 0, modal: stok.get(b.id)?.harga_modal ?? null, harga: null,
      });
    }
    if (hasil.data.length < 100) return bahan;
  }
}

const bahanKosong: BahanOutlet[] = [];
export function useBahanOutlet() {
  const bahan = useMuatDaftar(muatBahanOutlet, "penjualan:bahan-outlet");
  return { ...bahan, data: bahan.galat ? bahanKosong : (bahan.data ?? bahanKosong) };
}
