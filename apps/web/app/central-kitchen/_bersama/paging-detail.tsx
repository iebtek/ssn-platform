"use client";
import { useState } from "react";
import { Pagination } from "./pagination";

export const ukuranAwalDetail = 10;

export function usePagingDetail<T>(baris: T[]) {
  const [halaman, aturHalaman] = useState(1);
  const [ukuran, aturUkuran] = useState(ukuranAwalDetail);
  const jumlah = Math.max(1, Math.ceil(baris.length / ukuran));
  const aktif = Math.min(halaman, jumlah);
  return {
    baris: baris.slice((aktif - 1) * ukuran, aktif * ukuran),
    paging: <Pagination totalBaris={baris.length} halaman={aktif} jumlah={jumlah} ukuran={ukuran}
      pilihanUkuran={[ukuranAwalDetail, 25, 50, 100]} setHalaman={aturHalaman} setUkuran={aturUkuran} />,
  };
}
