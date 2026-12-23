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

export function DialogHapus({ open, nama, deskripsi, sibuk, tutup, konfirmasi, labelAksi = "Ya, hapus", tertolak, tindakanTertolak, identitas, pesanTertolak, jalanKeluar, children }: Konfirmasi & {
  tertolak?: boolean;
  tindakanTertolak?: ReactNode;
  identitas?: { label: string; value?: ReactNode }[];
  pesanTertolak?: ReactNode;
  jalanKeluar?: ReactNode;
  children?: ReactNode;
}) {
  const batal = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open && tertolak && !sibuk) batal.current?.focus();
  }, [open, tertolak, sibuk]);

  return (
    <AlertDialog open={open} onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
      <AlertDialogContent showCloseButton={!sibuk} className={wadahKeputusan}>
        <AlertDialogHeader className={cn(kepalaKeputusan, "border-b-0 pb-0") }>
          <AlertDialogTitle>{tertolak ? nama + " tidak bisa dihapus" : "Hapus " + nama + "?"}</AlertDialogTitle>
        </AlertDialogHeader>
        <div className={isiKeputusan}>
          {!!identitas?.some((baris) => baris.value != null && String(baris.value) !== "") && <dl className="grid gap-2 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-4">
            {identitas.map((baris) => baris.value != null && String(baris.value) !== "" && <div key={baris.label} className="contents">
              <dt className="text-muted-foreground">{baris.label}</dt><dd className="min-w-0 font-medium">{baris.value}</dd>
            </div>)}
          </dl>}
          {tertolak ? <>
            {pesanTertolak && <div className="rounded-lg bg-muted p-3 text-sm">{pesanTertolak}</div>}
            {jalanKeluar && <AlertDialogDescription>{jalanKeluar}</AlertDialogDescription>}
          </> : <AlertDialogDescription aria-live="polite">{deskripsi}</AlertDialogDescription>}
          {children}
        </div>
        <AlertDialogFooter className={kakiKeputusan}>
          <AlertDialogCancel ref={batal} disabled={sibuk}>{tertolak ? "Tutup" : "Batal"}</AlertDialogCancel>
          {tertolak ? tindakanTertolak : <Button variant="destructive" disabled={sibuk} onClick={() => void konfirmasi()}>{labelAksi}</Button>}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
