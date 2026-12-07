"use client";

import { useCallback } from "react";
import { Button } from "../gaya/b/_ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "../gaya/b/_ui/dialog";

export function PratinjauFoto({ foto, label, nama, ganti, hapus, sibuk }: {
  foto: File | string;
  label: string;
  nama?: string;
  ganti?: () => void;
  hapus?: () => void;
  sibuk?: boolean;
}) {
  const pasangFoto = useCallback((gambar: HTMLImageElement | null) => {
    if (!gambar) return;
    if (typeof foto === "string") {
      gambar.src = foto;
      return;
    }
    const url = URL.createObjectURL(foto);
    gambar.src = url;
    return () => URL.revokeObjectURL(url);
  }, [foto]);
  const judul = nama || (typeof foto === "string" ? label : foto.name);

  return <Dialog>
    <div className="grid min-w-0 gap-2">
      <DialogTrigger aria-label={"Perbesar " + label.toLowerCase()}
        render={<Button type="button" variant="outline" className="grid h-auto w-full gap-2 whitespace-normal bg-muted p-3" />}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Foto lokal atau URL privat yang sudah disiapkan pemanggil. */}
        <img ref={pasangFoto} alt="" className="h-32 w-full rounded-md object-contain" />
        <span className="min-w-0 truncate text-xs">{judul}</span>
      </DialogTrigger>
      {(ganti || hapus) && <div className="flex flex-wrap gap-2">
        {ganti && <Button type="button" variant="outline" size="sm" disabled={sibuk} onClick={ganti}>Ganti</Button>}
        {hapus && <Button type="button" variant="ghost" size="sm" disabled={sibuk} onClick={hapus}>Hapus</Button>}
      </div>}
    </div>
    <DialogContent showCloseButton={false} className="sm:max-w-xl">
      <DialogTitle className="wrap-anywhere">{judul}</DialogTitle>
      <DialogDescription className="sr-only">Pratinjau {label.toLowerCase()}</DialogDescription>
      {/* eslint-disable-next-line @next/next/no-img-element -- Foto lokal atau URL privat yang sudah disiapkan pemanggil. */}
      <img ref={pasangFoto} alt={label} className="max-h-[65dvh] w-full rounded-md bg-muted object-contain" />
      <DialogFooter>
        {ganti && <DialogClose disabled={sibuk} onClick={ganti} render={<Button type="button" variant="outline" />}>Ganti foto</DialogClose>}
        <DialogClose render={<Button type="button" />}>Tutup</DialogClose>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
