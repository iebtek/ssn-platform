"use client";

import { db, pesanGalatCK } from "@ssn/db";
import type { JadwalOpname } from "@ssn/domain";

export type StatusBahan = "aktif" | "nonaktif";
export type SumberBahan = "Supplier luar" | "CK";
export type StatusStokOutlet = "Normal" | "Di bawah Min" | "Minus";

export type SatuanBahanOutlet = {
  id?: string;
  urutan?: number;
  satuan: string;
  konversi_ke_dasar: number;
  sku: string | null;
  harga_beli: number | null;
  status: StatusBahan;
};

export type OutletBahan = {
  outlet_id: string;
  outlet_nama: string;
  berlaku: boolean;
  min_stok: number | null;
  harga_modal_awal: number | null;
  saldo: number;
  harga_modal: number | null;
  modal_awal_terkunci: boolean;
};

export type TautanCkInfo = {
  jenis_item: "bahan" | "produk";
  item_id: string;
  sku: string | null;
  nama: string | null;
  nama_varian: string | null;
  satuan: string | null;
  harga_jual: number | null;
};

export type PilihanCkItem = TautanCkInfo & {
  dipakai_oleh_id: string | null;
  dipakai_oleh_nama: string | null;
  dipakai_oleh_status: StatusBahan | null;
};

export type DataBahanOutlet = {
  id: string;
  sku: string;
  nama: string;
  status: StatusBahan;
  monitor: boolean;
  min_stok: number;
  frekuensi_opname: JadwalOpname | null;
  sumber: SumberBahan;
  tautan_ck_jenis: "bahan" | "produk" | null;
  tautan_ck_item_id: string | null;
  tautan_ck: TautanCkInfo | null;
  satuan: SatuanBahanOutlet[];
  outlet: OutletBahan[];
};

export type MuatanSimpanBahan = {
  id?: string;
  sku: string;
  nama: string;
  status: StatusBahan;
  monitor: boolean;
  min_stok: number;
  frekuensi_opname: JadwalOpname | null;
  sumber: SumberBahan;
  tautan_ck_jenis?: "bahan" | "produk" | null;
  tautan_ck_item_id?: string | null;
  satuan: {
    id?: string;
    satuan: string;
    konversi_ke_dasar: number;
    sku?: string | null;
    harga_beli?: number | null;
    status?: StatusBahan;
  }[];
  outlet: {
    outlet_id: string;
    berlaku: boolean;
    min_stok?: number | null;
    harga_modal_awal?: number | null;
  }[];
};

export type BarisRekapStokOutlet = {
  id: string;
  outlet_id: string;
  outlet_nama: string;
  bahan_id: string;
  sku: string;
  nama: string;
  satuan_dasar: string;
  sumber: SumberBahan;
  monitor: boolean;
  min_stok: number | null;
  awal: number;
  faktur: number;
  terima_mutasi: number;
  masuk: number;
  terbuang: number;
  kirim_mutasi: number;
  keluar: number;
  selisih_hitung: number;
  telat_input: number;
  selisih_opname: number;
  saldo_akhir: number;
  status_stok: StatusStokOutlet;
};

export type KartuStokOutlet = {
  urutan_simpan: number;
  tanggal: string;
  jenis_mutasi: string;
  kolom_daftar: string;
  perubahan: number;
  stok_setelah: number;
  jenis_dokumen: string;
  dokumen_id: string;
  nomor_dokumen?: string | null;
  catatan: string | null;
  dibuat_pada: string;
};

export type RiwayatHargaOutlet = {
  id: string | number;
  tanggal: string;
  harga_faktur: number;
  modal_sesudah: number;
  nomor_dokumen: string;
  status: string;
};

export type DetailStokOutlet = {
  outlet_id: string;
  outlet_nama: string;
  bahan_id: string;
  sku: string;
  nama: string;
  satuan_dasar: string;
  sumber: SumberBahan;
  monitor: boolean;
  min_stok: number | null;
  saldo: number;
  harga_modal: number | null;
  status_stok: StatusStokOutlet;
  terakhir_opname: string | null;
  satuan: { satuan: string; konversi_ke_dasar: number; urutan: number }[];
  kartu_stok: KartuStokOutlet[];
  riwayat_harga: RiwayatHargaOutlet[];
};

type KontrakBahan = {
  outlet_daftar_bahan: [undefined, DataBahanOutlet[]];
  outlet_pilihan_ck: [undefined, PilihanCkItem[]];
  outlet_simpan_bahan: [MuatanSimpanBahan, DataBahanOutlet];
  outlet_hapus_bahan: [{ id: string }, void];
  outlet_rekap_stok: [{ outlet_id?: string | null; mulai?: string; akhir?: string }, BarisRekapStokOutlet[]];
  outlet_detail_stok: [{ outlet_id: string; bahan_id: string }, DetailStokOutlet];
};

export async function rpcBahan<N extends keyof KontrakBahan>(
  nama: N,
  ...[data]: KontrakBahan[N][0] extends undefined ? [] : [KontrakBahan[N][0]]
) {
  const panggil = db().rpc as unknown as (
    fungsi: N,
    arg?: { data: KontrakBahan[N][0] },
  ) => PromiseLike<{
    data: KontrakBahan[N][1];
    status: number;
    error: { message: string; code?: string; details?: string } | null;
  }>;
  const hasil = await panggil.call(db(), nama, data === undefined ? undefined : { data });
  if (hasil.error) {
    const { code, message, details } = hasil.error;
    const pesan = code === "P0001" && message !== "AKSES_DITOLAK" && message !== "MASIH_DIPAKAI" && message !== "TIDAK_DITEMUKAN"
      ? message
      : pesanGalatCK(hasil.error);
    throw new Error(pesan, { cause: { message, details } });
  }
  return hasil.data;
}

export function cariSatuanCocok<T extends { satuan: string }>(satuan: T[], nama: string | null | undefined): T | undefined {
  const dicari = nama?.trim().toLowerCase() ?? "";
  if (!dicari) return undefined;
  return satuan.find((item) => item.satuan.trim().toLowerCase() === dicari);
}

export function tanggalHariIniWIB() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
}

export function periodeBulanIni() {
  const hari = tanggalHariIniWIB();
  const [tahun, bulan] = hari.split("-").map(Number);
  const awal = `${tahun}-${String(bulan).padStart(2, "0")}-01`;
  const akhirDate = new Date(Date.UTC(tahun, bulan, 0));
  const akhir = akhirDate.toISOString().slice(0, 10);
  return [awal, akhir] as const;
}

export function formatRupiahOutlet(angka: number | null | undefined) {
  if (angka == null) return "—";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(angka);
}
