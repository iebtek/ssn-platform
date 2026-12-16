"use client";

import { useAkses } from "../../masuk/sesi";
import { periksaKantorPusat } from "../akses-absensi";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { Card } from "../../gaya/b/_ui/card";
import { formHalaman, IsiTabelKosong, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { LayarAbsen } from "../../_hrd/absensi/depan";

export default function Absen() {
  const akses = useAkses();
  if (akses.status !== "aktif") return null;
  if (!akses.teamOutlet || !["crew", "owner", "manager", "hrd"].includes(akses.peran)) return <section className={formHalaman}>
    <h1 className={judulHalaman}>Absen</h1>
    {!akses.teamOutlet
      ? <Card className="@container flex-1 items-center justify-center"><IsiTabelKosong judul="Akun ini belum tertaut ke data karyawan" /></Card>
      : <PesanInduk gagal>Absen tersedia untuk akun Crew.</PesanInduk>}
  </section>;
  return <LayarAbsen periksaHO={periksaKantorPusat(akses)} bolehWakil={akses.peran === "crew"} />;
}
