"use client";

import { useEffect, useState } from "react";
import { db } from "@ssn/db";
import { Button } from "@ssn/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../gaya/b/_ui/dialog";

export const bucketFoto = "ck-terbuang-foto";
export const pathFoto = (dokumen: string, baris: string) => dokumen + "/" + baris + ".jpg";
const storage = () => db().storage.from(bucketFoto);

export async function kecilkanFoto(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const gambar = new Image();
    gambar.src = url;
    await gambar.decode();
    const skala = Math.min(1, 1280 / Math.max(gambar.naturalWidth, gambar.naturalHeight));
    const kanvas = document.createElement("canvas");
    kanvas.width = Math.max(1, Math.round(gambar.naturalWidth * skala));
    kanvas.height = Math.max(1, Math.round(gambar.naturalHeight * skala));
    const ctx = kanvas.getContext("2d");
    if (!ctx) throw Error("Foto tidak bisa diproses.");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, kanvas.width, kanvas.height);
    ctx.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
    const jpeg = await new Promise<Blob | null>((resolve) =>
      kanvas.toBlob(resolve, "image/jpeg", 0.7),
    );
    if (!jpeg || jpeg.size > 2 * 1024 * 1024) throw Error("Foto melebihi 2 MB.");
    return jpeg;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function unggahFoto(path: string, foto: Blob) {
  const { error } = await storage().upload(path, foto, {
    contentType: "image/jpeg",
    upsert: true,
    cacheControl: "0",
  });
  if (error) throw error;
}

export async function bersihkanFoto(dokumen: string, simpan: readonly string[] = []) {
  const hapus: string[] = [];
  const aktif = new Set(simpan);
  const limit = 100;
  for (let offset = 0; ; offset += limit) {
    const { data, error } = await storage().list(dokumen, {
      limit, offset, sortBy: { column: "name", order: "asc" },
    });
    if (error) throw error;
    for (const f of data) {
      const path = dokumen + "/" + f.name;
      if (f.id && !aktif.has(path)) hapus.push(path);
    }
    if (data.length < limit) break;
  }
  for (let i = 0; i < hapus.length; i += limit) {
    const { error } = await storage().remove(hapus.slice(i, i + limit));
    if (error) throw error;
  }
}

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
    void storage().createSignedUrl(sumber, 3600).then(({ data, error }) => {
      if (!aktif) return;
      if (error) setGagal(sumber);
      else setGambar({ sumber, url: data.signedUrl });
    });
    return () => { aktif = false; };
  }, [sumber]);

  return (
    <div className="flex min-w-32 flex-wrap items-center gap-2">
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
          <span>{sumber ? "Ganti foto" : "Ambil/Pilih foto"}</span>
          <input
            type="file"
            className="sr-only"
            aria-label={(sumber ? "Ganti foto " : "Ambil/Pilih foto ") + nama}
            accept="image/*"
            disabled={sibuk}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) pilih(file);
              e.target.value = "";
            }}
          />
        </label>
      ) : !sumber ? "—" : null}
    </div>
  );
}
