"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "@ssn/ui/components/button";
import { labelPeran } from "@ssn/domain/peran";
import { useAkses } from "../../masuk/sesi";
import { formatTanggal } from "../_bersama/isian";
import { KopCetak } from "../_bersama/kop-cetak";
import { hariIni } from "../_bersama/tanggal-ck";
import { tombolUtamaHP } from "../_bersama/tabel";
import { Kembali, tandaPrototipe } from "./form";
import "./cetak.css";

export function LembarCetakAcuan({ judul, identitas, tujuan, href, kembali, children }: {
  judul: string; identitas?: ReactNode; tujuan: string; href: string;
  kembali: () => void; children: ReactNode;
}) {
  const akses = useAkses();
  const awal = useRef<HTMLElement>(null);
  useEffect(() => {
    awal.current?.scrollIntoView({ block: "start" });
  }, []);
  const peran = akses.status === "aktif" ? labelPeran[akses.peran] : "Central Kitchen";
  const isi = <article className="kartu-resep mx-auto grid w-full max-w-3xl min-w-0 gap-5 rounded-lg border bg-card p-4 md:p-6">
    <div className="grid min-w-0 gap-2 [&_h1]:wrap-anywhere [&_h1]:text-xl [&_h1]:font-bold [&_h1]:tracking-tight">
      <KopCetak judul={judul} />
      {identitas}
    </div>
    {children}
    <footer className="grid grid-cols-2 gap-4 pt-8 text-sm">
      <p className="border-t pt-2">Dicetak {formatTanggal(hariIni())} · {peran}</p>
      <p className="border-t pt-2 text-right">Disetujui · Owner / Manager</p>
    </footer>
  </article>;
  return <section ref={awal} className="grid min-w-0 gap-4">
    {tandaPrototipe}
    <div className="flex items-center justify-between">
      <Kembali href={href} tujuan={tujuan} aksi={kembali} />
      <Button className={tombolUtamaHP} onClick={() => window.print()}>Cetak</Button>
    </div>
    {isi}
    {createPortal(<div className="kartu-resep-cetak">{isi}</div>, document.body)}
  </section>;
}
