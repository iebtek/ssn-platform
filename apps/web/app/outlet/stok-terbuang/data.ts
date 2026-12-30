"use client";

import { db, pesanGalatCK } from "@ssn/db";

export const alamatTerbuang = "/outlet/stok-terbuang/";
export const statusTerbuang = ["Draf", "Menunggu persetujuan", "Disetujui", "Ditolak", "Void"] as const;
export type StatusTerbuang = (typeof statusTerbuang)[number];
export type AksiTerbuang = "lihat" | "ubah" | "ajukan" | "hapus" | "setujui" | "tolak" | "void" | "cetak";

export type RingkasTerbuang = {
  id: string; nomor: string; tanggal: string; outlet_id: string; outlet_nama: string;
  status: StatusTerbuang; revisi: number; catatan: string | null; diubah_pada: string | null;
  pernah_ditolak: boolean; barang: string[]; total_barang: number;
};
export type OpsiTerbuang = {
  id: string; nama: string; sku: string; satuan_dasar: string;
  satuan: { id: string; nama: string; faktor: number }[];
};
export type BarisTerbuang = {
  id: string; bahan_id: string; nama: string; satuan_id: string; satuan_dasar: string; satuan: string; konversi: number;
  qty: number; qty_dasar: number; alasan: string | null; catatan: string | null;
};
export type DetailTerbuang = RingkasTerbuang & {
  baris: BarisTerbuang[];
  riwayat: { status: string; peran: string; waktu: string; alasan: string | null }[];
};

type Kontrak = {
  outlet_opsi_terbuang: [{ outlet_id: string }, OpsiTerbuang[]];
  outlet_daftar_terbuang: [{ outlet_id?: string; mulai?: string; akhir?: string; status?: string }, RingkasTerbuang[]];
  outlet_detail_terbuang: [{ id: string; cetak?: boolean }, DetailTerbuang];
  outlet_simpan_terbuang: [Record<string, unknown>, { id: string; nomor: string; status: StatusTerbuang; revisi: number }];
  outlet_aksi_terbuang: [Record<string, unknown>, { id: string; nomor: string; status: StatusTerbuang; revisi: number }];
};

export async function rpcTerbuang<K extends keyof Kontrak>(nama: K, data: Kontrak[K][0]): Promise<Kontrak[K][1]> {
  const panggil = db().rpc as unknown as (fungsi: K, arg: { data: Kontrak[K][0] }) => PromiseLike<{
    data: Kontrak[K][1]; error: { message: string; code?: string; details?: string } | null;
  }>;
  const hasil = await panggil.call(db(), nama, { data });
  if (hasil.error) {
    const { message, code, details } = hasil.error;
    const pesan = code === "P0001" && message !== "AKSES_DITOLAK" && message !== "TIDAK_DITEMUKAN" && message !== "MASIH_DIPAKAI"
      ? message : pesanGalatCK(hasil.error);
    throw new Error(pesan, { cause: { message, details } });
  }
  return hasil.data;
}

export function tindakanTerbuang(dok: Pick<RingkasTerbuang, "status" | "pernah_ditolak">, bolehUbah: boolean, bolehPutuskan: boolean): AksiTerbuang[] {
  if (dok.status === "Draf" && bolehUbah) return ["lihat", "ubah", "ajukan", "hapus"];
  if (dok.status === "Menunggu persetujuan") return bolehPutuskan ? ["lihat", "setujui", "tolak"] : ["lihat"];
  if (dok.status === "Ditolak") return bolehUbah ? ["lihat", "ubah"] : ["lihat"];
  if (dok.status === "Disetujui") return bolehUbah ? ["lihat", "cetak", "void"] : ["lihat", "cetak"];
  if (dok.status === "Void") return ["lihat"];
  return ["lihat"];
}

export function parseQty(nilai: string) {
  const angka = Number(nilai.replaceAll(".", "").replace(",", "."));
  return Number.isFinite(angka) ? angka : null;
}
