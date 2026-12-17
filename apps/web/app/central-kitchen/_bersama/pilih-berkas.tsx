"use client";

import { useId, useRef, useState } from "react";
import { Paperclip, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { TeksKetuk } from "./tabel-dasar";

export function PilihBerkas({
  value,
  ubah,
  accept,
  label,
  petunjuk,
  validasi,
  disabled = false,
}: {
  value?: File;
  ubah: (file?: File) => void;
  accept: string;
  label: string;
  petunjuk: string;
  validasi: (file: File) => Promise<void>;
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

  async function pilihBerkas(file?: File) {
    if (!file || sibuk) return;
    ubah(undefined);
    aturGalat("");
    aturMemeriksa(true);
    try {
      await validasi(file);
      ubah(file);
    } catch (error) {
      aturGalat(error instanceof Error ? error.message : "Berkas belum bisa diperiksa.");
    } finally {
      aturMemeriksa(false);
    }
  }

  function hapusBerkas() {
    ubah(undefined);
    aturGalat("");
    pilih.current?.focus();
  }

  return <div className="grid min-w-0 gap-1.5" aria-busy={memeriksa || undefined}>
    <span id={id + "-label"} className="text-sm font-medium">{label}</span>
    <div className="flex min-w-0 items-center gap-2">
      <input ref={input} hidden type="file" accept={accept} aria-labelledby={id + "-label"}
        disabled={sibuk} onChange={(event) => {
          const file = event.target.files?.[0];
          event.currentTarget.value = "";
          void pilihBerkas(file);
        }} />
      <Button ref={pilih} type="button" variant="outline" className="rounded-lg text-[13px]"
        aria-describedby={id + "-label " + helpId + (galat ? " " + errorId : "")} aria-invalid={galat ? true : undefined}
        disabled={sibuk} onClick={() => input.current?.click()}>
        <Paperclip aria-hidden className="size-3.5" />Pilih berkas
      </Button>
      {memeriksa ? <span role="status" className="min-w-0 truncate text-sm text-muted-foreground">Memeriksa berkas…</span>
        : value ? <TeksKetuk teks={value.name} className="min-w-0 truncate text-sm underline underline-offset-2 focus-visible:outline-2"
            disabled={sibuk} />
        : <span aria-live="polite" className="min-w-0 truncate text-sm text-muted-foreground">Belum ada berkas</span>}
      {value && <Button type="button" variant="ghost" size="icon" className="text-destructive hover:text-destructive"
        aria-label="Hapus berkas" title="Hapus berkas" disabled={sibuk} onClick={hapusBerkas}>
        <Trash2 aria-hidden />
      </Button>}
    </div>
    <p id={helpId} className="text-xs text-muted-foreground">{petunjuk}</p>
    {galat && <p id={errorId} role="alert" className="text-sm text-destructive">{galat}</p>}
  </div>;
}
