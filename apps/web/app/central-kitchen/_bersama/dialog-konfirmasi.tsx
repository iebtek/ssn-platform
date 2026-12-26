"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@ssn/ui/components/button";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@ssn/ui/components/alert-dialog";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { cn } from "@ssn/ui/utils";
import { wadahKeputusan, kepalaKeputusan, isiKeputusan, kakiKeputusan } from "./dialog-keputusan";


export function useBatalUbah() {
  const [buang, isiBuang] = useState<(() => void) | null>(null);
  const batal = (berubah: boolean, selesai: () => void) => {
    if (berubah) isiBuang(() => selesai);
    else selesai();
  };
  const dialog = <AlertDialog open={!!buang} onOpenChange={(buka) => { if (!buka) isiBuang(null); }}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Buang perubahan?</AlertDialogTitle>
        <AlertDialogDescription>Angka dan isian yang belum disimpan akan hilang.</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Lanjut mengubah</AlertDialogCancel>
        <Button type="button" onClick={() => { isiBuang(null); buang?.(); }}>Buang</Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
  return { batal, dialog };
}

type Konfirmasi = {
  open: boolean;
  nama: string;
  deskripsi: string;
  sibuk?: boolean;
  tutup: () => void;
  konfirmasi: () => void | Promise<void>;
  labelAksi?: string;
};

export function DialogKonfirmasi({ open, judul, deskripsi, labelAksi, tutup, konfirmasi, fokusKembali, children }: {
  open: boolean;
  judul: string;
  deskripsi: string;
  labelAksi: string;
  tutup: () => void;
  konfirmasi: () => void;
  fokusKembali: () => void;
  children?: ReactNode;
}) {
  return (
    <AlertDialog open={open} onOpenChange={(buka) => { if (!buka) tutup(); }}>
      <AlertDialogContent className="max-h-[85dvh] overflow-y-auto"
        onCloseAutoFocus={(e) => { e.preventDefault(); fokusKembali(); }}>
        <AlertDialogHeader>
          <AlertDialogTitle>{judul}</AlertDialogTitle>
          <AlertDialogDescription>{deskripsi}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <Button type="button" variant="destructive" onClick={konfirmasi}>{labelAksi}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function DialogVoid({ open, nama, deskripsi, sibuk, tutup, konfirmasi, labelAksi = "Void", alasan, isiAlasan }: Konfirmasi & {
  alasan: string;
  isiAlasan: (nilai: string) => void;
}) {
  const id = useId();
  return (
    <AlertDialog open={open} onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
      <AlertDialogContent showCloseButton={!sibuk}>
        <AlertDialogHeader>
          <AlertDialogTitle>Void {nama}?</AlertDialogTitle>
          <AlertDialogDescription>{deskripsi}</AlertDialogDescription>
        </AlertDialogHeader>
        <Field>
          <FieldLabel htmlFor={id}>Alasan Void</FieldLabel>
          <Textarea id={id} rows={3} placeholder="Contoh: Jelaskan alasan Void…" required className="field-sizing-fixed min-h-0 bg-background dark:bg-background"
            value={alasan} disabled={sibuk} onChange={(e) => isiAlasan(e.target.value)} />
        </Field>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={sibuk}>Batal</AlertDialogCancel>
          <Button variant="destructive" disabled={sibuk || !alasan.trim()} onClick={() => void konfirmasi()}>{labelAksi}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

let pemicuTerakhir: HTMLElement | null = null;

function catatPemicu(event: Event) {
  if (event instanceof KeyboardEvent && event.key !== "Enter" && event.key !== " ") return;
  if (!(event.target instanceof HTMLElement || event.target instanceof SVGElement)) return;
  const menu = event.target.closest('[role="menu"]');
  const id = menu?.getAttribute("aria-labelledby");
  const aksi = event.target.closest<HTMLElement>('button, a, [role="button"]');
  pemicuTerakhir = (id ? document.getElementById(id) : null) ?? aksi;
}

// Tangkap pemicu sebelum menu ditutup atau WebKit memindahkan fokus setelah klik.
if (typeof document !== "undefined") {
  document.addEventListener("click", catatPemicu, true);
  document.addEventListener("keydown", catatPemicu, true);
}

export function DialogHapus({ open, nama, deskripsi, sibuk, tutup, konfirmasi, labelAksi = "Ya, hapus", tertolak, tindakanTertolak, identitas, pesanTertolak, jalanKeluar, children }: Konfirmasi & {
  tertolak?: boolean;
  tindakanTertolak?: ReactNode;
  identitas?: { label: string; value?: ReactNode }[];
  pesanTertolak?: ReactNode;
  jalanKeluar?: ReactNode;
  children?: ReactNode;
}) {
  const batal = useRef<HTMLButtonElement>(null);
  const pemicu = useRef<HTMLElement | null>(null);
  const berjalan = useRef(false);
  useEffect(() => {
    if (open && tertolak && !sibuk) batal.current?.focus();
  }, [open, tertolak, sibuk]);

  return (
    <AlertDialog open={open} onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
      <AlertDialogContent showCloseButton={!sibuk} className={wadahKeputusan}
        onOpenAutoFocus={() => {
          pemicu.current = pemicuTerakhir;
        }}
        onCloseAutoFocus={(e) => {
          const asal = pemicu.current;
          const tujuan = asal?.isConnected ? asal : asal?.id ? document.getElementById(asal.id) : null;
          if (!tujuan) return;
          e.preventDefault();
          tujuan.focus();
        }}>
        <AlertDialogHeader className={cn("flex", kepalaKeputusan)}>
          <AlertDialogTitle className="min-w-0 leading-tight text-left wrap-anywhere">{tertolak ? nama.charAt(0).toLocaleUpperCase("id") + nama.slice(1) + " tidak bisa dihapus" : "Hapus " + nama + "?"}</AlertDialogTitle>
        </AlertDialogHeader>
        <div className={isiKeputusan}>
          {!!identitas?.some((baris) => baris.value != null && String(baris.value) !== "") && <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
            {identitas.map((baris) => baris.value != null && String(baris.value) !== "" && <div key={baris.label} className="contents first:font-semibold">
              <dt className="text-muted-foreground">{baris.label}</dt><dd className="min-w-0 wrap-anywhere">{baris.value}</dd>
            </div>)}
          </dl>}
          <AlertDialogDescription asChild>
            <div className="space-y-3" aria-live="polite">
              {tertolak && pesanTertolak && <div className="rounded-lg bg-muted p-3 text-sm text-foreground">{pesanTertolak}</div>}
              {tertolak && jalanKeluar && <p className="text-sm text-muted-foreground">{jalanKeluar}</p>}
              {(!tertolak || (!pesanTertolak && !jalanKeluar)) && <p className="text-sm text-muted-foreground">{deskripsi}</p>}
            </div>
          </AlertDialogDescription>
          {children}
        </div>
        <AlertDialogFooter className={kakiKeputusan}>
          <AlertDialogCancel ref={batal} disabled={sibuk} className={cn(tertolak && !tindakanTertolak && "max-sm:col-span-2")}>{tertolak ? "Tutup" : "Batal"}</AlertDialogCancel>
          {tertolak ? tindakanTertolak : <Button variant="destructive" disabled={sibuk} onClick={async () => {
            if (berjalan.current) return;
            berjalan.current = true;
            try { await konfirmasi(); }
            finally { berjalan.current = false; }
          }}>{labelAksi}</Button>}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
