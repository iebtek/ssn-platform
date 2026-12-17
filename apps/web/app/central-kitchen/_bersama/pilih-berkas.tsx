"use client";

import { useId, useRef, useState } from "react";
import { Paperclip, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";

export type ValidasiBerkas = (file: File) => string | undefined | Promise<string | undefined>;

export function PilihBerkas({
  value,
  ubah,
  accept,
  label = "Berkas bukti",
  validasi,
  galat: galatDariPemanggil,
  disabled = false,
}: {
  value?: File;
  ubah: (file?: File) => void;
  accept: string;
  label?: string;
  validasi?: ValidasiBerkas;
  galat?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const pilih = useRef<HTMLButtonElement>(null);
  const [galat, aturGalat] = useState("");
  const [memeriksa, aturMemeriksa] = useState(false);
  const helpId = id + "-help";
  const errorId = id + "-error";
  const sibuk = disabled || memeriksa;
  const pesanGalat = galatDariPemanggil || galat;

  async function pilihBerkas(file?: File) {
    if (!file) return;
    aturGalat("");
    aturMemeriksa(true);
    try {
      const pesan = await validasi?.(file);
      if (pesan) {
        ubah(undefined);
        aturGalat(pesan);
        return;
      }
      ubah(file);
    } catch (error) {
      ubah(undefined);
      aturGalat(error instanceof Error ? error.message : "Berkas belum bisa diperiksa.");
    } finally {
      aturMemeriksa(false);
    }
  }

  function hapusBerkas() {
    ubah(undefined);
    aturGalat("");
    requestAnimationFrame(() => pilih.current?.focus());
  }

  return <div className="grid min-w-0 gap-1.5" aria-busy={memeriksa || undefined}>
    <span id={id + "-label"} className="text-sm font-medium">{label}</span>
    <div className="flex min-w-0 items-center gap-2">
      <input ref={input} className="sr-only" id={id + "-input"} type="file" accept={accept}
        aria-labelledby={id + "-label"} aria-describedby={helpId + (pesanGalat ? " " + errorId : "")}
        disabled={sibuk} onChange={(event) => {
          const file = event.target.files?.[0];
          event.currentTarget.value = "";
          void pilihBerkas(file);
        }} />
      <Button ref={pilih} type="button" variant="outline" size="lg" className="rounded-lg text-[13px] shadow-xs"
        aria-describedby={helpId + (pesanGalat ? " " + errorId : "")} aria-invalid={pesanGalat ? true : undefined}
        disabled={sibuk} onClick={() => input.current?.click()}>
        <Paperclip aria-hidden className="size-3.5" />Pilih berkas
      </Button>
      {memeriksa ? <span role="status" className="min-w-0 truncate text-sm text-muted-foreground">Memeriksa berkas…</span>
        : value ? <button type="button" className="min-w-0 truncate text-left text-sm underline underline-offset-2 focus-visible:outline-2"
            title={value.name} aria-label={"Nama berkas: " + value.name} disabled={sibuk}>{value.name}</button>
        : <span aria-live="polite" className="min-w-0 truncate text-sm text-muted-foreground">Belum ada berkas</span>}
      {value && <Button type="button" variant="ghost" size="icon-sm" className="shrink-0 text-destructive hover:text-destructive"
        aria-label="Hapus berkas" title="Hapus berkas" disabled={sibuk} onClick={hapusBerkas}>
        <Trash2 aria-hidden />
      </Button>}
    </div>
    <p id={helpId} className="text-xs text-muted-foreground">JPG, PNG, WebP, atau PDF · Maksimal 4 MB</p>
    {pesanGalat && <p id={errorId} role="alert" className="text-sm text-destructive">{pesanGalat}</p>}
  </div>;
}
