"use client";

import { bolehWakilAbsen } from "../../gaya/workspaces";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useAkses } from "../../masuk/sesi";
import { periksaKantorPusat } from "../akses-absensi";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { Card } from "../../gaya/b/_ui/card";
import { formHalaman, IsiTabelKosong, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { LayarAbsen } from "../../_hrd/absensi/depan";

function AbsenLama() {
  const langsungTeman = useSearchParams().get("pilih") === "teman";
  const akses = useAkses();
  if (akses.status !== "aktif") return null;
  if (!akses.teamOutlet || !["crew", "owner", "manager", "hrd"].includes(akses.peran)) return <section className={formHalaman}>
    <h1 className={judulHalaman}>Absen</h1>
    {!akses.teamOutlet
      ? <Card className="@container flex-1 items-center justify-center"><IsiTabelKosong judul="Akun ini belum tertaut ke data karyawan" /></Card>
      : <PesanInduk gagal>Absen tersedia untuk akun Crew.</PesanInduk>}
  </section>;
  return <LayarAbsen langsungTeman={langsungTeman} periksaHO={periksaKantorPusat(akses)} bolehWakil={bolehWakilAbsen(akses.peran)} />;
}

export default function Absen() {
  return <Suspense><AbsenLama /></Suspense>;
}
