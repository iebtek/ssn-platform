"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { FormPengajuanM2 } from "../pengajuan-saya/formulir";
import { tanggalPengajuan, type RincianBanding } from "../../../../../packages/domain/src/hrd/pengajuan";

function Banding() {
  const query = useSearchParams();
  const tanggal = query.get("tanggal") ?? "";
  const pilihan = query.get("rincian");
  const rincian: RincianBanding | undefined = pilihan === "lupa_absen" || pilihan === "telat" || pilihan === "penolakan_absen" ? pilihan : undefined;
  const rujukan = query.get("dari") === "riwayat" && tanggalPengajuan(tanggal).length ? { tanggal, rincian } : undefined;
  return <FormPengajuanM2 jenis="banding" rujukan={rujukan} />;
}

export default function Page() {
  return <Suspense><Banding /></Suspense>;
}
