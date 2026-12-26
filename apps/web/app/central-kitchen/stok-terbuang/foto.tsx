"use client";

import { useEffect, useState } from "react";
import { Button } from "@ssn/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../gaya/b/_ui/dialog";

import { siapkanFoto, storageFotoTerbuang } from "./berkas";

export function FotoTerbuang({
  nama, file, path, pilih, sibuk,
}: {
  nama: string;
  file?: File;
  path?: string;
  pilih?: (file: File) => void;
  sibuk?: boolean;
}) {
  const [gambar, setGambar] = useState<{ sumber: File | string; url: string }>();
  const [gagal, setGagal] = useState<File | string>();
  const [besar, setBesar] = useState(false);
  const sumber = file || path;
  const url = gambar?.sumber === sumber ? gambar?.url : undefined;
  useEffect(() => {
    if (!sumber) return;
    if (typeof sumber !== "string") {
      const url = URL.createObjectURL(sumber);
      let aktif = true;
      const pratinjau = new Image();
      pratinjau.src = url;
      void pratinjau.decode().then(
        () => { if (aktif) setGambar({ sumber, url }); },
        () => { if (aktif) setGagal(sumber); },
      );
      return () => {
        aktif = false;
        URL.revokeObjectURL(url);
      };
    }
    let aktif = true;
    void storageFotoTerbuang().createSignedUrl(sumber, 3600).then(({ data, error }) => {
      if (!aktif) return;
      if (error) setGagal(sumber);
      else setGambar({ sumber, url: data.signedUrl });
    });
    return () => { aktif = false; };
  }, [sumber]);

  return (
    <div className="flex min-w-32 flex-wrap items-center gap-2 max-sm:min-w-0 max-sm:whitespace-normal">
      {url && (
        <>
          <Button
            type="button"
            variant="ghost"
            className="size-10 overflow-hidden p-0"
            aria-label={"Perbesar foto " + nama}
            onClick={() => setBesar(true)}
          >
            {/* Foto privat atau lokal memakai URL langsung. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="size-full object-cover" />
          </Button>
          <Dialog open={besar} onOpenChange={setBesar}>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Foto {nama}</DialogTitle>
                <DialogDescription>Foto barang terbuang</DialogDescription>
              </DialogHeader>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={"Foto " + nama} className="max-h-[65dvh] w-full object-contain" />
            </DialogContent>
          </Dialog>
        </>
      )}
      {gagal && gagal === sumber && !url && <span>Foto tidak bisa dibuka.</span>}
      {pilih ? (
        <label className="inline-flex cursor-pointer items-center rounded-md border bg-background px-2 py-1 focus-within:ring-2 focus-within:ring-ring">
          <span className="text-[13.5px] max-sm:text-base">{sumber ? "Ganti foto" : "Pilih foto"}</span>
          <input
            type="file"
            className="sr-only"
            aria-label={(sumber ? "Ganti foto " : "Ambil/Pilih foto ") + nama}
            accept="image/*"
            disabled={sibuk}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void siapkanFoto(file);
                pilih(file);
              }
              e.target.value = "";
            }}
          />
        </label>
      ) : !sumber ? "—" : null}
    </div>
  );
}
