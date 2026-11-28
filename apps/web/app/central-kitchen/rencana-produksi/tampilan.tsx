"use client";

import { useId, useState, type ReactNode } from "react";
import { formatNumber } from "@ssn/domain";
import { ArrowLeft, CircleAlert, CircleCheck } from "lucide-react";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { Input } from "../../gaya/b/_ui/input";
import { usePagingDetail } from "../_bersama/paging-detail";
import { Pilihan } from "../_bersama/pilihan";
import { latarIsian } from "../_bersama/kartu-catatan";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../_bersama/tabel-dasar";
import { ketikJumlah } from "../log-produksi/sesi";

export function LencanaPrototipe() {
  return <p className="w-fit rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">Prototipe · data contoh, belum tersimpan</p>;
}

export function Pesan({ children, jenis = "sukses" }: { children: ReactNode; jenis?: "sukses" | "galat" | "peringatan" }) {
  const Ikon = jenis === "sukses" ? CircleCheck : CircleAlert;
  const warna = jenis === "sukses" ? "bg-success text-success-foreground"
    : jenis === "peringatan" ? "bg-warning text-warning-foreground"
    : "border border-destructive/35 bg-destructive/10 text-foreground";
  return <div role={jenis === "galat" ? "alert" : "status"} className={"flex min-w-0 items-start gap-2 rounded-lg p-3 text-sm " + warna}>
    <Ikon aria-hidden="true" className="size-4 shrink-0" />
    <div className="min-w-0">{children}</div>
  </div>;
}

export function Kembali({ href, judul, aksi }: { href: string; judul: string; aksi: () => void }) {
  return <a href={href} onClick={(e) => { e.preventDefault(); aksi(); }}
    className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:underline">
    <ArrowLeft aria-hidden="true" className="size-4" /> Kembali ke {judul}
  </a>;
}

export function Angka({ label, nilai, ubah, disabled, id }: {
  label: string; nilai: string; ubah: (nilai: string) => void; disabled?: boolean; id?: string;
}) {
  return <Input id={id} aria-label={label} inputMode="decimal" value={nilai} disabled={disabled}
    className={latarIsian + " text-right tabular-nums"}
    onChange={(e) => ubah(ketikJumlah(e.target.value))} />;
}

export function Isian({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return <Field className="min-w-0"><FieldLabel htmlFor={id}>{label}</FieldLabel>{children}</Field>;
}

export const opsi = (nilai: readonly string[]) => nilai.map((v) => ({ value: v, label: v }));
export function Pilih({ id, label, nilai, ubah, pilihan, disabled }: {
  id?: string; label: string; nilai: string; ubah: (nilai: string) => void;
  pilihan: { value: string; label: string }[]; disabled?: boolean;
}) {
  return <Pilihan id={id} label={label} value={nilai} ubah={ubah} opsi={pilihan} disabled={disabled} placeholder="Pilih" />;
}

export function TabelProduksi({ nama, kolom, angka = [], baris }: {
  nama: string; kolom: string[]; angka?: string[];
  baris: { id: string; nilai: ReactNode[] }[];
}) {
  const [acuan, ...lain] = kolom;
  const [tergeser, setTergeser] = useState(false);
  const paging = usePagingDetail(baris);
  const beku = "sticky left-0 z-[1] " + (tergeser
    ? "after:absolute after:inset-y-0 after:left-full after:w-1 after:bg-linear-to-r after:from-foreground/15 after:to-transparent "
    : "");
  return <div className="min-w-0 space-y-2" onScrollCapture={(e) => setTergeser((e.target as HTMLElement).scrollLeft > 0)}>
    <Table tabIndex={0} aria-label={nama} className="focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
    <TableHeader className="bg-muted">
      <TableRow>
        <TableHead className={beku + "bg-muted"}>{acuan}</TableHead>
        {lain.map((k) => <TableHead key={k} angka={angka.includes(k)}>{k}</TableHead>)}
      </TableRow>
    </TableHeader>
    <TableBody>
      {paging.baris.map((r) => <TableRow key={r.id}>
        {r.nilai.map((v, i) => <TableCell key={kolom[i]} className={i === 0 ? beku + "bg-card font-medium" : undefined}
          angka={angka.includes(kolom[i])}>{v}</TableCell>)}
      </TableRow>)}
    </TableBody>
    </Table>
    {paging.paging}
  </div>;
}

export const jumlahSatuan = (n: number, satuan?: string) => (formatNumber(n) + (satuan ? " " + satuan : ""));

export function PIC({ label = "PIC", nilai, ubah, disabled, id }: {
  label?: string; nilai: string; ubah: (nilai: string) => void; disabled?: boolean; id?: string;
}) {
  const deskripsi = useId();
  return <div className="relative min-w-0">
    <Input id={id} aria-label={label} aria-describedby={deskripsi} value={nilai}
      maxLength={40} disabled={disabled} placeholder="Nama PIC" className={latarIsian + " pr-12"}
      onChange={(e) => ubah(e.target.value)} />
    <span id={deskripsi} className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-xs text-muted-foreground tabular-nums">
      {nilai.length}/40
    </span>
  </div>;
}
