"use client";

import type { ReactNode } from "react";
import { judulHalaman } from "../central-kitchen/_bersama/kelas-tabel";
import { PesanInduk } from "../central-kitchen/_bersama/induk";
import { useAkses } from "../masuk/sesi";

export function AksesKaryawanCrew({ judul, children, kompensasi = false, pribadi = false, khususOwner = false }: {
  judul: string; children: ReactNode; kompensasi?: boolean; pribadi?: boolean; khususOwner?: boolean;
}) {
  const akses = useAkses();
  if (akses.status !== "aktif") return null;
  if (akses.peran === "owner" && !akses.teamOutlet) return <section className="space-y-3">
    <h1 className={judulHalaman}>{judul}</h1>
    <PesanInduk gagal>Akun ini belum tertaut ke data karyawan</PesanInduk>
  </section>;
  if (khususOwner) return children;
  if (kompensasi ? akses.bolehKompensasi === true
    : (pribadi && akses.bolehKompensasi) || String(akses.peran) === "crew" ||
      (akses.teamOutlet && ["owner", "manager", "hrd"].includes(akses.peran))) return children;
  return <p role="alert">Halaman ini bukan untuk peranmu.</p>;
}
