"use client";
import { createContext, useContext } from "react";
import { db, type Peran } from "@ssn/db";

export type Akses =
  | { status: "aktif"; nama: string; peran: Peran; teamOutlet: boolean; bolehKompensasi?: boolean;
      lokasiKaryawan?: string | null }
  | { status: "memeriksa" | "masuk" | "pendaftar" | "sesi-berakhir" | "dicabut" | "belum" | "gagal" | "konfigurasi" };
export const AksesContext = createContext<Akses>({ status: "memeriksa" });
export const useAkses = () => useContext(AksesContext);
export const tujuan = "ssn-kembali";
export const tujuanDaftar = "ssn-daftar-karyawan";

export async function keluar() {
  const { error } = await db().auth.signOut({ scope: "local" });
  if (error) throw error;
  sessionStorage.removeItem(tujuan);
  location.replace("/masuk/");
}
