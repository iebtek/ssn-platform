"use client";

import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { Status } from "../central-kitchen/_bersama/status";
import type { HasilSinkronDokumen } from "./komunikasi-data";

export function DialogHasilSinkronDokumen({ hasil, sibuk, tutup, alamatKategori }: {
  hasil: readonly HasilSinkronDokumen[]; sibuk: boolean; tutup: () => void; alamatKategori: string;
}) {
  const gagal = hasil.filter((item) => item.galat);
  const berhasil = hasil.filter((item) => !item.galat && item.jumlah !== undefined).length;
  const kosong = hasil.length - gagal.length - berhasil;
  const dokumen = hasil.reduce((n, item) => n + (item.jumlah ?? 0), 0);
  const dilewati = hasil.reduce((n, item) => n + (item.dilewati ?? 0), 0);
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={false}>
      <DialogHeader className="border-b pb-4 text-left">
        <DialogTitle>Hasil sinkron</DialogTitle>
        {!sibuk && <div className="flex flex-wrap gap-2">
          {berhasil > 0 && <Status nilai={berhasil + " berhasil"} varian="Selesai" />}
          {gagal.length > 0 && <Status nilai={gagal.length + " gagal"} varian="Gagal" />}
          {kosong > 0 && <Status nilai={kosong + " belum diisi"} varian="Belum diisi" />}
        </div>}
      </DialogHeader>
      <DialogDescription className={!sibuk && !berhasil && !dokumen ? "sr-only" : undefined}>
        {sibuk ? "Menyinkronkan kategori…" : berhasil || dokumen
          ? <><strong>{dokumen} dokumen</strong> tersinkron · {dilewati} dilewati</>
          : "Lihat status per kategori untuk rincian."}
      </DialogDescription>
      {!sibuk && gagal.length > 0 && <div className="max-h-[45dvh] space-y-1 overflow-y-auto rounded-lg bg-warning p-3 text-sm text-warning-foreground">
        <p className="flex items-center gap-2 font-semibold"><TriangleAlert aria-hidden className="size-4 shrink-0" />{gagal.length} kategori gagal</p>
        <ul className="list-disc ps-6">{gagal.map((item) => <li key={item.id}>{item.nama}</li>)}</ul>
      </div>}
      {!sibuk && <Link className="w-fit text-sm font-medium text-primary underline underline-offset-4"
        href={alamatKategori} onClick={tutup}>Lihat status per kategori</Link>}
      <DialogFooter className="border-t pt-4"><Button disabled={sibuk} onClick={tutup}>Tutup</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
