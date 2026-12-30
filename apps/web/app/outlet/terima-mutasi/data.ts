"use client";

import { db, pesanGalatCK } from "@ssn/db";
import { formatNumber } from "../../central-kitchen/_bersama/isian";

export const alamatTerimaMutasi = "/outlet/terima-mutasi/";
export const statusTerima = ["Draf", "Final", "Void"] as const;
export type StatusTerima = (typeof statusTerima)[number];
export type AksiTerima = "lihat" | "ubah" | "final" | "hapus" | "void" | "cetak";
export type TutupMutasi = { cara: "Kembali" | "Hilang" | "Rusak"; alasan: string; tanggal: string };
export type BarisTerima = {
  id: string; kirim_baris_id: string; bahan_id: string; nama: string; sku: string; satuan_id: string; satuan: string;
  konversi: number; qty: number | null; qty_dasar: number | null; harga_modal: number | null; qty_kirim: number; qty_diterima: number; qty_sisa: number; qty_ditutup: number;
  harga_ditetapkan: number | null; tanggal_penetapan: string | null;
};
export type RingkasTerima = {
  id: string; nomor: string; kirim_id: string; kirim_nomor: string; asal_id: string; tujuan_id: string; tanggal: string;
  status: StatusTerima; catatan: string; revisi: number; asal_nama: string; tujuan_nama: string; barang: string[]; total_barang: number;
};
export type DetailTerima = RingkasTerima & {
  tanggal_kirim: string; alasan_void: string | null; dibuat_peran: string | null; tugas: { id: string; status: string } | null;
  sisa: TutupMutasi | null;
  baris: BarisTerima[]; riwayat: { aksi: string; alasan: string | null; waktu: string; pelaku: string | null }[];
};
export type KirimanTerima = {
  id: string; nomor: string; asal_id: string; asal_nama: string; tujuan_id: string; tujuan_nama: string; tanggal: string;
  baris: BarisTerima[];
};
export type OpsiTerima = { tujuan_terkunci: string | null; tujuan: { id: string; nama: string; status: string }[]; kiriman: KirimanTerima[] };
export type IsianTerima = {
  id?: string; revisi?: number; tujuan_id: string; kirim_id: string; tanggal: string; catatan: string;
  baris: { kirim_baris_id: string; bahan_id: string; qty: string }[]; final: boolean; permintaan: string;
};

type Kontrak = {
  outlet_opsi_terima_mutasi: [{ tujuan_id?: string }, OpsiTerima];
  outlet_daftar_terima_mutasi: [{ outlet_id?: string; cari?: string; awal?: string; akhir?: string; status?: string[]; halaman?: number; ukuran?: number }, { total: number; daftar: RingkasTerima[] }];
  outlet_detail_terima_mutasi: [{ id: string; cetak?: boolean }, DetailTerima];
  outlet_simpan_terima_mutasi: [IsianTerima, { id: string; nomor: string; status: StatusTerima; revisi: number }];
  outlet_aksi_terima_mutasi: [{ id: string; revisi: number; aksi: "hapus" | "void"; alasan?: string; permintaan: string }, { id: string; status: StatusTerima; revisi: number }];
  outlet_cetak_terima_mutasi: [{ id: string }, DetailTerima];
  outlet_tutup_sisa_mutasi: [{ kirim_id: string; cara: "Kembali" | "Hilang" | "Rusak"; alasan: string; permintaan: string }, { id: string; kirim_id: string; cara: string }];
};

export async function rpcTerima<K extends keyof Kontrak>(nama: K, data: Kontrak[K][0]): Promise<Kontrak[K][1]> {
  const hasil = await (db().rpc as unknown as (fungsi: K, arg: { data: Kontrak[K][0] }) => PromiseLike<{
    data: Kontrak[K][1]; error: { message: string; code?: string; details?: string } | null;
  }>).call(db(), nama, { data });
  if (hasil.error) throw new Error(hasil.error.code === "P0001" ? hasil.error.message : pesanGalatCK(hasil.error), { cause: hasil.error.details });
  return hasil.data;
}

export const angka = (nilai: number | null | undefined) => nilai == null ? "" : formatNumber(nilai);
export const normalisasiAngka = (nilai: string) => nilai.trim().replaceAll(".", "").replace(",", ".");
export function tindakanTerima(dok: Pick<RingkasTerima, "status"> & { sisa?: TutupMutasi | null }, bolehUbah: boolean): AksiTerima[] {
  if (dok.status === "Draf") return bolehUbah ? ["lihat", "ubah", "final", "hapus"] : ["lihat"];
  if (dok.status === "Final") return bolehUbah && !dok.sisa ? ["lihat", "cetak", "void"] : ["lihat", "cetak"];
  return ["lihat"];
}
export function rincianGalatBaris(error: unknown): Record<string, string> {
  if (!(error instanceof Error) || typeof error.cause !== "string") return {};
  try {
    const daftar: unknown = JSON.parse(error.cause);
    if (!Array.isArray(daftar)) return {};
    return Object.fromEntries(daftar.flatMap((baris) => typeof baris?.bahan_id === "string" && typeof baris.pesan === "string" ? [[baris.bahan_id, baris.pesan]] : []));
  } catch { return {}; }
}
