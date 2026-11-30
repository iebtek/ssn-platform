"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "@ssn/ui/components/button";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@ssn/ui/components/alert-dialog";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { Textarea } from "../../gaya/b/_ui/textarea";

type Konfirmasi = {
  open: boolean;
  nama: string;
  deskripsi: string;
  sibuk?: boolean;
  tutup: () => void;
  konfirmasi: () => void | Promise<void>;
  labelAksi?: string;
};

export function DialogVoid({ open, nama, deskripsi, sibuk, tutup, konfirmasi, labelAksi = "Void", alasan, isiAlasan }: Konfirmasi & {
  alasan: string;
  isiAlasan: (nilai: string) => void;
}) {
  const id = useId();
  return (
    <AlertDialog open={open} onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Void {nama}?</AlertDialogTitle>
          <AlertDialogDescription>{deskripsi}</AlertDialogDescription>
        </AlertDialogHeader>
        <Field>
          <FieldLabel htmlFor={id}>Alasan Void</FieldLabel>
          <Textarea id={id} rows={3} required className="field-sizing-fixed min-h-0 bg-background dark:bg-background"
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

export function DialogHapus({ open, nama, deskripsi, sibuk, tutup, konfirmasi, labelAksi = "Ya, hapus", tertolak, children }: Konfirmasi & {
  tertolak?: boolean;
  children?: ReactNode;
}) {
  const batal = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open && tertolak && !sibuk) batal.current?.focus();
  }, [open, tertolak, sibuk]);

  return (
    <AlertDialog open={open} onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
      <AlertDialogContent className="max-h-[85dvh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus {nama}?</AlertDialogTitle>
          <AlertDialogDescription aria-live="polite">{deskripsi}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel ref={batal} disabled={sibuk}>Batal</AlertDialogCancel>
          {!tertolak && <Button variant="destructive" disabled={sibuk} onClick={() => void konfirmasi()}>{labelAksi}</Button>}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
