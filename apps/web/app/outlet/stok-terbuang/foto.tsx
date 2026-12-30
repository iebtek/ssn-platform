"use client";

import { useEffect, useState } from "react";
import { siapkanFoto, storageFotoTerbuang } from "./berkas";

export function FotoTerbuangOutlet({ nama, file, path, pilih, sibuk }: {
  nama: string; file?: File; path?: string | null; pilih?: (file: File) => void; sibuk?: boolean;
}) {
  const [lokal] = useState(() => file ? URL.createObjectURL(file) : "");
  const [url, setUrl] = useState("");
  const sumber = file || path || "";
  useEffect(() => {
    if (!sumber || typeof sumber !== "string") return;
    let aktif = true;
    void storageFotoTerbuang().createSignedUrl(sumber, 3600).then(({ data }) => { if (aktif) setUrl(data?.signedUrl ?? ""); });
    return () => { aktif = false; };
  }, [sumber]);
  useEffect(() => () => { if (lokal) URL.revokeObjectURL(lokal); }, [lokal]);
  const gambar = file ? lokal : url;
  return <div className="flex min-w-32 flex-wrap items-center gap-2 max-sm:min-w-0">
    {gambar && <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={gambar} alt={"Foto " + nama} className="size-10 rounded object-cover" />
    </>}
    {pilih && <label className="inline-flex cursor-pointer items-center rounded-md border bg-background px-2 py-1 focus-within:ring-2 focus-within:ring-ring">
      <span>{sumber ? "Ganti foto" : "Ambil/Pilih foto"}</span>
      <input type="file" className="sr-only" aria-label={(sumber ? "Ganti foto " : "Ambil/Pilih foto ") + nama} accept="image/*" disabled={sibuk}
        onChange={(e) => { const file = e.target.files?.[0]; if (file) { void siapkanFoto(file); pilih(file); } e.target.value = ""; }} />
    </label>}
  </div>;
}
