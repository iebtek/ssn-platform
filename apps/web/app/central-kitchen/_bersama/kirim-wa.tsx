"use client";

import { lazy, Suspense, useState } from "react";
import { MessageCircle, MoreHorizontal, Printer } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@ssn/ui/components/dropdown-menu";

const DialogWA = lazy(() => import("./dialog-kirim-wa"));

export type LampiranWA = { pesan: string; berkas: string } & (
  { tampilanCetak: string; buatPdf?: never; format?: never } |
  { tampilanCetak?: never; buatPdf: () => Promise<{ berkas: File; halaman: number }>; format: string }
);

export type DokumenWA = {
  judul: string;
  namaPenerima: string;
  telepon?: string | null;
  pesan: string;
  berkas: string;
  tampilanCetak: string;
  pilihanLampiran?: { utama: string; label: string; alternatif: LampiranWA };
};

export function TindakanCetak({ cetak, voidDokumen, dokumen }: { cetak: () => void; voidDokumen?: () => void; dokumen: DokumenWA }) {
  const [buka, setBuka] = useState(false);
  return <>
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="outline"><MoreHorizontal />Tindakan</Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {voidDokumen && <><DropdownMenuItem onSelect={voidDokumen}>Void</DropdownMenuItem><DropdownMenuSeparator /></>}
        <DropdownMenuItem onSelect={cetak}><Printer />Cetak</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setBuka(true)}><MessageCircle />Kirim ke WA</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    {buka && <Suspense fallback={<span role="status">Menyiapkan dialog WhatsApp…</span>}>
      <DialogWA dokumen={dokumen} tutup={() => setBuka(false)} />
    </Suspense>}
  </>;
}

export function tanggalPesanWA(iso: string) {
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    .format(new Date(iso + "T00:00:00Z"));
}
