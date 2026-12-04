"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { TombolAksi } from "../_bersama/tombol-aksi";
import { labelPeran } from "@ssn/domain/peran";
import { useAkses } from "../../masuk/sesi";
import { LembarCetak } from "../_bersama/kop-cetak";
import { Kembali } from "./form";

export function LembarCetakAcuan({ judul, tujuan, href, kembali, children }: {
  judul: string; tujuan: string; href: string;
  kembali: () => void; children: ReactNode;
}) {
  const akses = useAkses();
  const awal = useRef<HTMLElement>(null);
  useEffect(() => {
    awal.current?.scrollIntoView({ block: "start" });
  }, []);
  const peran = akses.status === "aktif" ? labelPeran[akses.peran] : "Central Kitchen";
  return <section ref={awal} className="grid min-w-0 gap-4">
    <div className="flex items-center justify-between">
      <Kembali href={href} tujuan={tujuan} aksi={kembali} />
      <TombolAksi aksi="cetak" utama onClick={() => window.print()}>Cetak</TombolAksi>
    </div>
    <LembarCetak judul={judul} kelas="kartu-resep" pratinjau tandaTangan={[peran, "Disetujui · Management / Manager"]}>{children}</LembarCetak>
    <LembarCetak judul={judul} kelas="kartu-resep kartu-resep-cetak" tandaTangan={[peran, "Disetujui · Management / Manager"]}>{children}</LembarCetak>
  </section>;
}
