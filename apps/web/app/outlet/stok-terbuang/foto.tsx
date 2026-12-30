"use client";

import { useEffect, useState } from "react";
import { siapkanFoto, storageFotoTerbuang } from "./berkas";

export function FotoTerbuangOutlet({ nama, file, path, pilih, sibuk }: {
  nama: string; file?: File; path?: string | null; pilih?: (file: File) => void; sibuk?: boolean;
}) {
  const [gambar, setGambar] = useState<{ sumber: File | string; url: string }>();
  const [gagal, setGagal] = useState<File | string>();
  const sumber = file || path || undefined;
  const url = sumber && gambar?.sumber === sumber ? gambar.url : undefined;
  useEffect(() => {
    if (!sumber) return;
    if (typeof sumber !== "string") {
      const objectUrl = URL.createObjectURL(sumber);
      let aktif = true;
      const pratinjau = new Image();
      pratinjau.src = objectUrl;
      void pratinjau.decode().then(
        () => { if (aktif) setGambar({ sumber, url: objectUrl }); },
        () => { if (aktif) setGagal(sumber); },
      );
      return () => {
        aktif = false;
        URL.revokeObjectURL(objectUrl);
      };
    }
    let aktif = true;
    void storageFotoTerbuang().createSignedUrl(sumber, 3600).then(({ data, error }) => {
      if (!aktif) return;
      if (error || !data?.signedUrl) setGagal(sumber);
      else setGambar({ sumber, url: data.signedUrl });
    });
    return () => { aktif = false; };
  }, [sumber]);

  return <div className="flex min-w-32 flex-wrap items-center gap-2 max-sm:min-w-0">
    {url && <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={"Foto " + nama} className="size-10 rounded object-cover" />
    </>}
    {gagal && gagal === sumber && !url && <span className="text-xs text-muted-foreground">Foto tidak bisa dibuka.</span>}
    {pilih ? <label className="inline-flex cursor-pointer items-center rounded-md border bg-background px-2 py-1 focus-within:ring-2 focus-within:ring-ring">
      <span>{sumber ? "Ganti foto" : "Ambil/Pilih foto"}</span>
      <input type="file" className="sr-only" aria-label={(sumber ? "Ganti foto " : "Ambil/Pilih foto ") + nama} accept="image/*" disabled={sibuk}
        onChange={(e) => { const berkas = e.target.files?.[0]; if (berkas) { void siapkanFoto(berkas); pilih(berkas); } e.target.value = ""; }} />
    </label> : !sumber ? "—" : null}
  </div>;
}
