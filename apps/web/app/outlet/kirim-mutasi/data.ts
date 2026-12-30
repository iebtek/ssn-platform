import type { TutupMutasi } from "../terima-mutasi/data";
import { db, pesanGalatCK } from "@ssn/db";
import { formatNumber } from "../../central-kitchen/_bersama/isian";

export const alamatKirimMutasi = "/outlet/kirim-mutasi/";
export const statusKirim = ["Draf", "Final", "Void"] as const;
export type StatusKirim = typeof statusKirim[number];
export type AksiKirim = "lihat" | "ubah" | "final" | "hapus" | "void" | "cetak" | "tutup";
export type SatuanKirim = { id: string; nama: string; faktor: number };
export type BarangKirim = { id: string; nama: string; sku: string; saldo: number; harga_modal: number | null; satuan: SatuanKirim[] };
export type OutletKirim = { id: string; nama: string; status: string };
export type BarisKirim = { id: string; bahan_id: string; nama: string; sku: string; satuan_id: string; satuan: string; konversi: number; qty: number; qty_dasar: number; harga_modal: number | null; qty_diterima?: number; qty_sisa?: number; qty_ditutup?: number; harga_ditetapkan?: number | null; tanggal_penetapan?: string | null };
export type RingkasKirim = { id: string; nomor: string; asal_id: string; tujuan_id: string; tanggal: string; status: StatusKirim; catatan: string; revisi: number; asal_nama: string; tujuan_nama: string; total_barang: number; barang: string[]; status_tugas: string | null; sisa?: TutupMutasi | null; ada_sisa?: boolean; ada_draf_terima?: boolean; ada_terima_final?: boolean };
export type DetailKirim = RingkasKirim & { baris: BarisKirim[]; tugas: { id: string; status: string } | null; riwayat: { aksi: string; alasan: string | null; waktu: string; pelaku: string | null }[] };
export type OpsiKirim = { asal: OutletKirim[]; tujuan: OutletKirim[]; barang: BarangKirim[] };
export type IsianKirim = { asal_id: string; tujuan_id: string; tanggal: string; catatan: string; baris: { bahan_id: string; satuan_id: string; satuan: string; konversi: number; qty: string }[] };

type Kontrak = {
  outlet_opsi_kirim_mutasi: [{ asal_id: string; tujuan_id?: string }, OpsiKirim];
  outlet_daftar_kirim_mutasi: [{ outlet_id?: string; cari?: string; awal?: string; akhir?: string; status?: string[]; halaman?: number; ukuran?: number }, { total: number; daftar: RingkasKirim[] }];
  outlet_detail_kirim_mutasi: [{ id: string; cetak?: boolean }, DetailKirim];
  outlet_simpan_kirim_mutasi: [IsianKirim & { id?: string; revisi?: number; final: boolean; permintaan: string }, { id: string; nomor: string; status: StatusKirim; revisi: number }];
  outlet_aksi_kirim_mutasi: [{ id: string; revisi: number; aksi: "hapus" | "void"; alasan?: string; permintaan: string }, { id: string; status: StatusKirim; revisi: number }];
  outlet_tetapkan_harga_mutasi: [{ kirim_id: string; kirim_baris_id: string; harga: string }, { harga: number; tanggal: string }];
  outlet_cetak_kirim_mutasi: [{ id: string }, DetailKirim];
};

export async function rpcKirim<K extends keyof Kontrak>(nama: K, data: Kontrak[K][0]): Promise<Kontrak[K][1]> {
  const client = db() as unknown as { rpc: (fungsi: string, arg: { data: unknown }) => Promise<{ data: unknown; error: { code?: string; message: string; details?: string } | null }> };
  const hasil = await client.rpc(nama, { data });
  if (hasil.error) throw new Error(hasil.error.code === "P0001" ? hasil.error.message : pesanGalatCK(hasil.error), { cause: hasil.error.details });
  return hasil.data as unknown as Kontrak[K][1];
}
export const angka = (nilai: number | null | undefined) => nilai == null ? "" : formatNumber(nilai);
export const normalisasiAngka = (nilai: string) => nilai.trim().replaceAll(".", "").replace(",", ".");
export function tindakanKirim(d: Pick<RingkasKirim,"status" | "sisa" | "ada_sisa" | "ada_draf_terima" | "ada_terima_final">, bolehUbah: boolean): AksiKirim[] {
  if (d.status === "Draf") return bolehUbah ? ["lihat", "ubah", "final", "hapus"] : ["lihat"];
  if (d.status === "Final") {
    const aksi: AksiKirim[] = ["lihat", "cetak"];
    if (bolehUbah && !d.sisa && !d.ada_draf_terima) {
      if (!d.ada_terima_final) aksi.push("void");
      if (d.ada_sisa) aksi.push("tutup");
    }
    return aksi;
  }
  return ["lihat"];
}

export function rincianGalatBaris(error: unknown): Record<string, string> {
  if (!(error instanceof Error) || typeof error.cause !== "string") return {};
  try {
    const daftar: unknown = JSON.parse(error.cause);
    if (!Array.isArray(daftar)) return {};
    return Object.fromEntries(daftar.flatMap((baris) =>
      typeof baris?.bahan_id === "string" && typeof baris.pesan === "string" ? [[baris.bahan_id, baris.pesan]] : [],
    ));
  } catch {
    return {};
  }
}
