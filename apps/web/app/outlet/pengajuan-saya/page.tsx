"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@ssn/ui/components/dropdown-menu";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { AksesKaryawanCrew } from "../akses-karyawan";
import { useAkses } from "../../masuk/sesi";
import { DaftarM2 } from "./bersama";
import { labelJenisPengajuan, rutePengajuan, type JenisPengajuan } from "./data";

function Saya() {
  const akses = useAkses();
  const terkirim = useSearchParams().get("terkirim");
  const jenis: JenisPengajuan[] = ["izin","banding"];
  if (akses.status === "aktif" && akses.bolehKompensasi) jenis.push("kompensasi");
  return <>
    {terkirim && /^(?:(?:IZ|BD|KP)-\d{8}-\d{3,}(?:, )?)+$/.test(terkirim) && <PesanInduk>Pengajuan terkirim · {terkirim}</PesanInduk>}
    <DaftarM2 judul="Pengajuan saya" mode="crew" kepala={<DropdownMenu>
      <DropdownMenuTrigger asChild><TombolAksi aksi="tambah" utama>Buat pengajuan</TombolAksi></DropdownMenuTrigger>
      <DropdownMenuContent align="end">{jenis.map((j) => <DropdownMenuItem key={j} asChild>
        <a href={rutePengajuan[j]}>{labelJenisPengajuan[j]}</a>
      </DropdownMenuItem>)}</DropdownMenuContent>
    </DropdownMenu>} />
  </>;
}

export default function Page() {
  return <AksesKaryawanCrew judul="Pengajuan saya"><Suspense><Saya /></Suspense></AksesKaryawanCrew>;
}
