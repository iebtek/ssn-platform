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
  qty: number; qty_dasar: number; alasan: string | null; catatan: string | null; foto_path: string | null;
};
export type DetailTerbuang = RingkasTerbuang & {
  baris: BarisTerbuang[];
  riwayat: { status: string; peran: string; waktu: string; alasan: string | null }[];
};

type Kontrak = {
  outlet_opsi_terbuang: [{ outlet_id: string }, OpsiTerbuang[]];
  outlet_daftar_terbuang: [{ outlet_id?: string; mulai?: string; akhir?: string; status?: string }, RingkasTerbuang[]];
  outlet_detail_terbuang: [{ id: string; cetak?: boolean }, DetailTerbuang];
  outlet_simpan_terbuang: [Record<string, unknown>, { id: string; nomor: string; status: StatusTerbuang; revisi: number; baris?: { id: string; bahan_id: string; foto_path: string | null }[] }];
  outlet_aksi_terbuang: [Record<string, unknown>, { id: string; nomor: string; status: StatusTerbuang; revisi: number }];
};

const pesanKhusus: Record<string, string> = {
  DOKUMEN_TERKUNCI: "Dokumen sudah terkunci dan tidak bisa diubah atau dihapus.",
  VOID_HANYA_FINAL: "Void hanya tersedia untuk dokumen berstatus Disetujui.",
  CETAK_TIDAK_TERSEDIA: "Cetak hanya tersedia untuk dokumen berstatus Disetujui.",
};

export function pesanGalatTerbuang(error: { message: string; code?: string; details?: string }): string {
  if (error.message === "FOTO_TERBUANG_WAJIB") {
    return error.details ? `Foto wajib untuk ${error.details}.` : "Foto wajib untuk setiap barang.";
  }
  if (Object.hasOwn(pesanKhusus, error.message)) return pesanKhusus[error.message];
  if (error.code === "P0001" && error.message.includes(" ")) return error.message;
  return pesanGalatCK(error);
}

export async function rpcTerbuang<K extends keyof Kontrak>(nama: K, data: Kontrak[K][0]): Promise<Kontrak[K][1]> {
  const panggil = db().rpc as unknown as (fungsi: K, arg: { data: Kontrak[K][0] }) => PromiseLike<{
    data: Kontrak[K][1]; error: { message: string; code?: string; details?: string } | null;
  }>;
  const hasil = await panggil.call(db(), nama, { data });
  if (hasil.error) {
    const { message, details } = hasil.error;
    throw new Error(pesanGalatTerbuang(hasil.error), { cause: { message, details } });
  }
  return hasil.data;
}

export function tindakanTerbuang(dok: Pick<RingkasTerbuang, "status" | "pernah_ditolak">, bolehUbah: boolean, bolehPutuskan: boolean): AksiTerbuang[] {
  if (dok.status === "Draf" && bolehUbah) return ["lihat", "ubah", "ajukan", "hapus"];
  if (dok.status === "Menunggu persetujuan") return bolehPutuskan ? ["lihat", "setujui", "tolak"] : ["lihat"];
  if (dok.status === "Ditolak") return bolehUbah ? ["lihat", "ubah"] : ["lihat"];
  if (dok.status === "Disetujui") return bolehPutuskan ? ["lihat", "cetak", "void"] : ["lihat", "cetak"];
  if (dok.status === "Void") return ["lihat"];
  return ["lihat"];
}

export function rincianGalatBaris(error: unknown): Record<string, string> {
  if (!(error instanceof Error) || !error.cause || typeof error.cause !== "object" || !("details" in error.cause) || typeof error.cause.details !== "string") return {};
  try {
    const daftar: unknown = JSON.parse(error.cause.details);
    if (!Array.isArray(daftar)) return {};
    return Object.fromEntries(daftar.flatMap((item) => {
      if (!item || typeof item !== "object" || !("bahan_id" in item) || typeof item.bahan_id !== "string" || !("pesan" in item) || typeof item.pesan !== "string") return [];
      return [[item.bahan_id, item.pesan]];
    }));
  } catch {
    return {};
  }
}

export function parseQty(nilai: string) {
  const angka = Number(nilai.replaceAll(".", "").replace(",", "."));
  return Number.isFinite(angka) ? angka : null;
}
