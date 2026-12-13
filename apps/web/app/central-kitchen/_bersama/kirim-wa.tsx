"use client";

import { lazy, Suspense } from "react";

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
} & (
  { tanpaLampiran?: false; berkas: string; tampilanCetak: string;
    pilihanLampiran?: { utama: string; label: string; alternatif: LampiranWA } } |
  { tanpaLampiran: true; berkas?: never; tampilanCetak?: never; pilihanLampiran?: never }
);

export function LampiranWhatsApp({ dokumen, tutup }: { dokumen: DokumenWA; tutup: () => void }) {
  return <Suspense fallback={null}>
    <DialogWA dokumen={dokumen} tutup={tutup} />
  </Suspense>;
}

export function tanggalPesanWA(iso: string) {
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    .format(new Date(iso + "T00:00:00Z"));
}
