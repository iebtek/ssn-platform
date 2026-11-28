"use client";

import { useCallback } from "react";
import { db, pesanGalatCK } from "@ssn/db";
import { formatNumber } from "@ssn/domain";
import { GalatMuat, useMuatDaftar } from "./muat";

export function useInfoTelatInput(tanggal: string, barang: string[]) {
  const daftar = [...new Set(barang)].sort().join(",");
  return useMuatDaftar(useCallback(async () => {
    if (!tanggal || !daftar) return null;
    const { data, error } = await db().rpc("ck_pratinjau_telat_input", {
      data: { tanggal_dokumen: tanggal, barang: daftar.split(",") },
    });
    if (error) throw new Error(pesanGalatCK(error));
    return data?.[0] ?? null;
  }, [tanggal, daftar]));
}

export function InfoTelatInput({ hasil }: { hasil: ReturnType<typeof useInfoTelatInput> }) {
  if (hasil.galat) return <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />;
  if (hasil.menyegarkan) return <p role="status" className="text-sm">Memeriksa patokan opname…</p>;
  const info = hasil.data;
  if (!info?.tanggal_opname || !info.jumlah_barang) return null;
  const tanggal = info.tanggal_opname.split("-").reverse().join("/");
  return (
    <p className="rounded-md bg-muted px-3 py-2 text-sm">
      Tanggal dokumen sama dengan atau sebelum opname {tanggal} untuk {formatNumber(info.jumlah_barang)} barang.
      {" "}Stok sesudah opname tidak berubah. Selisihnya dicatat sebagai Telat Input.
    </p>
  );
}
