"use client";

import { db, pesanGalatCK } from "@ssn/db";
import { kodeDijualOutlet, type HargaSaluran, type ResepData } from "./produk-logika";

export type OutletLayak = { id: string; nama: string; status: "Buka" | "Belum lengkap" };

export type MasterItem = { id: string; nama: string; dipakai: number };

export type BahanSatuanProduk = {
  id: string;
  urutan: number;
  satuan: string;
  konversi_ke_dasar: number;
  status: "aktif" | "nonaktif";
};

export type BahanProduk = {
  id: string;
  sku: string;
  nama: string;
  status: "aktif" | "nonaktif";
  satuan: BahanSatuanProduk[];
  outlet_ids: string[];
  harga_modal: Record<string, number | null>;
};

export type JadwalItem<V> = { waktu: string; gagal: string | null; versi: V };

export type RiwayatItem = {
  id: number;
  waktu: string;
  pelaku: string;
  pelaku_peran: string | null;
  aksi: string;
  perubahan: { perubahan: string; lama: string; baru: string }[];
};

export type VersiMasterResep = {
  kode: string;
  nama: string;
  hasil_jumlah: number;
  satuan_id: string | null;
  satuan_nama: string;
  resep: ResepData;
};

export type MasterResepItem = {
  id: string;
  status: "aktif" | "nonaktif";
  berlaku: VersiMasterResep;
  draf: VersiMasterResep | null;
  jadwal: JadwalItem<VersiMasterResep> | null;
  riwayat: RiwayatItem[];
};

export type PilihanEkstra = {
  id: string;
  nama: string;
  tipe: "baru" | "inventori";
  harga: HargaSaluran;
  harga_saluran_aktif?: boolean;
  resep: ResepData;
};

export type VersiEkstra = {
  nama: string;
  wajib: boolean;
  beberapa: boolean;
  jual_semua: boolean;
  outlet_ids: string[];
  pilihan: PilihanEkstra[];
  harga_saluran_aktif?: boolean;
};

export type EkstraItem = {
  id: string;
  status: "aktif" | "nonaktif";
  berlaku: VersiEkstra;
  draf: VersiEkstra | null;
  jadwal: JadwalItem<VersiEkstra> | null;
  riwayat: RiwayatItem[];
};

export type VersiUtama = {
  sku: string;
  nama: string;
  deskripsi: string;
  foto_path: string | null;
  kategori_id: string | null;
  kategori_nama: string;
  satuan_id: string | null;
  satuan_nama: string;
  harga: HargaSaluran;
  harga_saluran_aktif?: boolean;
  favorit: boolean;
  jual_semua: boolean;
  outlet_ids: string[];
  ekstra_ids: string[];
  resep: ResepData;
};

export type UtamaItem = {
  id: string;
  tampil: boolean;
  terjual: boolean;
  berlaku: VersiUtama;
  draf: VersiUtama | null;
  jadwal: JadwalItem<VersiUtama> | null;
  riwayat: RiwayatItem[];
};

export type IsiPaketBaris = { produk_utama_id: string; jumlah: number };

export type VersiPaket = {
  sku: string;
  nama: string;
  deskripsi: string;
  foto_path: string | null;
  kategori_id: string | null;
  kategori_nama: string;
  harga: HargaSaluran;
  harga_saluran_aktif?: boolean;
  favorit: boolean;
  jual_semua: boolean;
  outlet_ids: string[];
  isi: IsiPaketBaris[];
};

export type PaketItem = {
  id: string;
  tampil: boolean;
  terjual: boolean;
  berlaku: VersiPaket;
  draf: VersiPaket | null;
  jadwal: JadwalItem<VersiPaket> | null;
  riwayat: RiwayatItem[];
};

export type DataProdukMuat = {
  terhubung_bahan: boolean;
  sekarang_wib: string;
  outlets: OutletLayak[];
  bahan: BahanProduk[];
  kategori: MasterItem[];
  satuan: MasterItem[];
  master_resep: MasterResepItem[];
  ekstra: EkstraItem[];
  utama: UtamaItem[];
  paket: PaketItem[];
};

export type TipeEntitasProduk = "master_resep" | "ekstra" | "utama" | "paket";
export type ModeSimpanProduk = "sekarang" | "simpan" | "jadwal" | "tetap" | "mati";
export type CaraSimpan =
  | { mode: "sekarang" }
  | { mode: "simpan" }
  | { mode: "jadwal"; waktu: string }
  | { mode: "tetap" }
  | { mode: "mati" };

type KontrakProduk = {
  outlet_produk_muat: [undefined, DataProdukMuat];
  outlet_kategori_simpan: [{ id?: string; nama: string }, { id: string; nama: string }];
  outlet_kategori_hapus: [{ id: string }, void];
  outlet_satuan_simpan: [{ id?: string; nama: string }, { id: string; nama: string }];
  outlet_satuan_hapus: [{ id: string }, void];
  outlet_produk_simpan: [
    { tipe: TipeEntitasProduk; mode: ModeSimpanProduk; id?: string; waktu?: string; versi: Record<string, unknown> },
    { id: string; sku?: string; kode?: string },
  ];
  outlet_produk_ekstra_salin: [{ id: string }, { id: string; nama: string }];
  outlet_produk_jadwal_batal: [{ tipe: TipeEntitasProduk; id: string }, void];
  outlet_produk_jadwal_ubah: [{ tipe: TipeEntitasProduk; id: string; waktu: string }, void];
  outlet_produk_hapus: [{ tipe: TipeEntitasProduk; id: string }, void];
};

export async function rpcProduk<N extends keyof KontrakProduk>(
  nama: N,
  ...[data]: KontrakProduk[N][0] extends undefined ? [] : [KontrakProduk[N][0]]
) {
  const panggil = db().rpc as unknown as (
    fungsi: N,
    arg?: { data: KontrakProduk[N][0] },
  ) => PromiseLike<{
    data: KontrakProduk[N][1];
    error: { message: string; code?: string; details?: string } | null;
  }>;
  const hasil = await panggil.call(db(), nama, data === undefined ? undefined : { data });
  if (hasil.error) {
    const { code, message } = hasil.error;
    const pesan = code === "P0001" && message !== "AKSES_DITOLAK" ? message : pesanGalatCK(hasil.error);
    throw new Error(pesan);
  }
  return hasil.data;
}

export const bucketFotoProduk = "outlet-produk";

export function storageFotoProduk() {
  return db().storage.from(bucketFotoProduk);
}

export function terjadwalMenunggu(jadwal: JadwalItem<unknown> | null | undefined): boolean {
  return !!jadwal && !jadwal.gagal;
}

export function versiFormulir<V>(item: { berlaku: V; draf: V | null; jadwal: JadwalItem<V> | null }): V {
  return (item.jadwal?.gagal ? undefined : item.jadwal?.versi) ?? item.draf ?? item.berlaku;
}

export function versiFormulirOutlet<V extends { jual_semua: boolean; outlet_ids: string[] }>(
  item: { berlaku: V; draf: V | null; jadwal: JadwalItem<V> | null },
  outlets: OutletLayak[],
): V {
  const versi = structuredClone(versiFormulir(item));
  versi.outlet_ids = versi.jual_semua ? [] : kodeDijualOutlet(false, versi.outlet_ids, outlets);
  return versi;
}

export function jualDiOutlet(jualSemua: boolean, outletIds: string[], aktif: string): boolean {
  return aktif === "semua" || jualSemua || outletIds.includes(aktif);
}

export function semuaVersiItem<V>(item: { berlaku: V; draf: V | null; jadwal: JadwalItem<V> | null }): V[] {
  return [item.berlaku, ...(item.draf ? [item.draf] : []), ...(item.jadwal ? [item.jadwal.versi] : [])];
}

