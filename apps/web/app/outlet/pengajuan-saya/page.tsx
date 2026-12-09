"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@ssn/ui/components/dropdown-menu";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { DaftarM2 } from "./bersama";
import { bolehKompensasi, konteksPengajuan, labelJenisPengajuan, rutePengajuan, type JenisPengajuan } from "./data";

function Saya() {
  const konteks = useMuatDaftar(konteksPengajuan);
  const terkirim = useSearchParams().get("terkirim");
  const jenis: JenisPengajuan[] = ["izin","banding"];
  if (konteks.data && bolehKompensasi(konteks.data.jabatan)) jenis.push("kompensasi");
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
  return <AksesKomunikasi peran={["crew"]}><Suspense><Saya /></Suspense></AksesKomunikasi>;
}
