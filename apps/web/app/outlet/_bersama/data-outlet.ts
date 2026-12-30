"use client";

import { db, pesanGalatCK, type Peran } from "@ssn/db";
import type { StatusOutlet } from "@ssn/domain";

export type PilihanOutletItem = {
  id: string;
  nama: string;
  aktif: boolean;
  status: StatusOutlet;
};

export type HasilPilihanOutlet = {
  mode: "semua" | "terkunci";
  outlet_id: string | null;
  pilihan: PilihanOutletItem[];
};

export type RiwayatOutlet = {
  id: number;
  waktu: string;
  pelaku: string | null;
  pelaku_peran: Peran | null;
  aksi: "tambah" | "ubah" | "hapus";
  sebelum: Record<string, unknown> | null;
  sesudah: Record<string, unknown> | null;
};

export type DataOutlet = {
  kode: string;
  nama: string;
  aktif: boolean;
  status: StatusOutlet;
  telepon: string;
  whatsapp: string;
  email: string;
  provinsi: string;
  kota: string;
  alamat: string;
  lintang: number | null;
  bujur: number | null;
  radius_meter: number;
  lokasi_terisi: boolean;
  jam_terisi: boolean;
  wallet_terisi: boolean;
  karyawan_aktif: number;
  dipakai: boolean;
  riwayat: RiwayatOutlet[];
};

export type MuatanSimpanOutlet = {
  id_lama?: string;
  kode: string;
  nama: string;
  status?: "Buka" | "Tutup";
  telepon?: string;
  whatsapp?: string;
  email?: string;
  provinsi?: string;
  kota?: string;
  alamat?: string;
  titik?: { lintang: number; bujur: number };
  radius_meter?: number;
};

type KontrakOutlet = {
  outlet_pilihan: [undefined, HasilPilihanOutlet];
  outlet_daftar: [undefined, DataOutlet[]];
  outlet_simpan: [MuatanSimpanOutlet, Omit<DataOutlet, "riwayat">];
  outlet_hapus: [{ kode: string }, void];
};

export async function rpcOutlet<N extends keyof KontrakOutlet>(
  nama: N,
  ...[data]: KontrakOutlet[N][0] extends undefined ? [] : [KontrakOutlet[N][0]]
) {
  const panggil = db().rpc as unknown as (
    fungsi: N,
    arg?: { data: KontrakOutlet[N][0] },
  ) => PromiseLike<{
    data: KontrakOutlet[N][1];
    status: number;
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

export const kunciOutletAktif = "ssn-outlet-aktif";
let outletNavbarTerkunci = false;
const acaraKunciOutlet = "ssn-outlet-navbar-terkunci";

export function aturKunciOutletNavbar(terkunci: boolean) {
  outletNavbarTerkunci = terkunci;
  window.dispatchEvent(new Event(acaraKunciOutlet));
}

export function bacaKunciOutletNavbar() {
  return outletNavbarTerkunci;
}

export function pantauKunciOutletNavbar(ubah: () => void) {
  window.addEventListener(acaraKunciOutlet, ubah);
  return () => window.removeEventListener(acaraKunciOutlet, ubah);
}

export function bacaOutletAktif() {
  try {
    return localStorage.getItem(kunciOutletAktif) || "semua";
  } catch {
    return "semua";
  }
}

export function simpanOutletAktif(kode: string) {
  try {
    localStorage.setItem(kunciOutletAktif, kode || "semua");
  } catch {
    // Penyimpanan browser opsional; state tetap aman saat halaman aktif.
  }
  window.dispatchEvent(new Event(kunciOutletAktif));
}

export function pantauOutletAktif(ubah: () => void) {
  window.addEventListener(kunciOutletAktif, ubah);
  window.addEventListener("storage", ubah);
  return () => {
    window.removeEventListener(kunciOutletAktif, ubah);
    window.removeEventListener("storage", ubah);
  };
}
