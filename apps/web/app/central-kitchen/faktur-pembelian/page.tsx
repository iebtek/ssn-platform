"use client";

import { useSearchParams } from "next/navigation";
import { lazy, Suspense } from "react";
import { GarisMemuat } from "../_bersama/muat";
import { Pembelian } from "../purchase-order/pembelian";

const CekHarga = lazy(() => import("./layar-cek-harga"));

function LayarFaktur() {
  const cek = useSearchParams().get("cek");
  return cek === null ? <Pembelian jenis="faktur" /> : <CekHarga id={cek} />;
}

export default function Page() {
  return <Suspense fallback={<GarisMemuat />}><LayarFaktur /></Suspense>;
}
