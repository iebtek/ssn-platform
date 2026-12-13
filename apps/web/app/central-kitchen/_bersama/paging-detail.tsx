"use client";
import { useState } from "react";
import { Pagination } from "./pagination";

export function usePagingDetail<T>(baris: T[]) {
  const [halaman, aturHalaman] = useState(1);
  const [ukuran, aturUkuran] = useState(10);
  const jumlah = Math.max(1, Math.ceil(baris.length / ukuran));
  const aktif = Math.min(halaman, jumlah);
  return {
    baris: baris.slice((aktif - 1) * ukuran, aktif * ukuran),
    paging: <Pagination totalBaris={baris.length} halaman={aktif} jumlah={jumlah} ukuran={ukuran}
      pilihanUkuran={[10, 25, 50, 100]} setHalaman={aturHalaman} setUkuran={aturUkuran} />,
  };
}
