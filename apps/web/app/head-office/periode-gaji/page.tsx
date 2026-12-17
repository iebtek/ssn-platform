"use client";

import { Suspense, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { muatPeriode } from "../../_hrd/gaji/data";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { hariIni } from "../../central-kitchen/_bersama/tanggal-ck";
import { bulanValid } from "../rekap-absen/data";
import { Periode } from "./periode";
import { Rekap } from "./rekap";
import { Rincian } from "./rincian";

function LayarGaji() {
  const query = useSearchParams();
  const sekarang = hariIni().slice(0, 7);
  const pilih = query.get("bulan");
  const bulan = (bulanValid(pilih) && pilih >= "1900-01" && pilih <= sekarang ? pilih : sekarang) + "-01";
  const ambil = useCallback(() => muatPeriode(bulan, undefined, true), [bulan]);
  const hasil = useMuatDaftar(ambil);
  const karyawan = query.get("karyawan");
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />}
    {hasil.menyegarkan && !hasil.data && <GarisMemuat />}
    {karyawan ? <Rincian key={bulan + karyawan} bulan={bulan} data={hasil.data} karyawan={karyawan} />
      : query.get("layar") === "rekap" ? <Rekap key={bulan} bulan={bulan} data={hasil.data} memuat={hasil.menyegarkan} />
      : <Periode key={bulan} bulan={bulan} data={hasil.data} segarkan={hasil.segarkan} />}
  </section>;
}

export default function Page() {
  return <AksesKomunikasi peran={["owner", "manager", "hrd", "finance"]}><Suspense><LayarGaji /></Suspense></AksesKomunikasi>;
}
