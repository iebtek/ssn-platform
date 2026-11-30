"use client";

import { KartuBarangHP, LabelBarangHP } from "../_bersama/kartu-barang-hp";

import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { formatNumber } from "@ssn/domain";
import { ArrowLeft, Check, TriangleAlert } from "lucide-react";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { Input } from "../../gaya/b/_ui/input";
import { usePagingDetail } from "../_bersama/paging-detail";
import { Pilihan } from "../_bersama/pilihan";
import { latarIsian } from "../_bersama/kartu-catatan";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "../_bersama/tabel-dasar";
import { InputAngka } from "../_bersama/input-angka";

export function LencanaPrototipe() {
  return <p className="w-fit rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">Prototipe · data contoh, belum tersimpan</p>;
}

export function UmpanProduksi({ pesan, galat, peringatan }: { pesan: string; galat: string; peringatan?: string }) {
  const info = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (galat || pesan) info.current?.scrollIntoView({ block: "nearest" });
  }, [galat, pesan]);

  if (galat) return <p ref={info} role="alert"
    className="rounded-lg border border-destructive bg-destructive/10 p-3 text-foreground">{galat}</p>;
  if (pesan) return <p ref={info} role="status"
    className="flex items-center gap-2 rounded-lg bg-success p-3 text-success-foreground">
    <Check aria-hidden="true" className="size-4 shrink-0" />
    {pesan}{peringatan && " " + peringatan}
  </p>;
  return peringatan ? <p role="status" className="flex items-center gap-2 rounded-lg bg-warning p-3 text-warning-foreground">
    <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
    {peringatan}
  </p> : null;
}

export function Kembali({ href, judul, aksi }: { href: string; judul: string; aksi: () => void }) {
  return <a href={href} onClick={(e) => { e.preventDefault(); aksi(); }}
    className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:underline">
    <ArrowLeft aria-hidden="true" className="size-4" /> Kembali ke {judul}
  </a>;
}

export function Angka({ label, nilai, ubah, disabled, id, desimal = 3 }: {
  desimal?: number; label: string; nilai: string; ubah: (nilai: string) => void; disabled?: boolean; id?: string;
}) {
  return <InputAngka id={id} aria-label={label} value={nilai} disabled={disabled} desimal={desimal}
    className={latarIsian + " text-right tabular-nums"}
    ubah={ubah} />;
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

export const tabelLatar = "[&_[data-slot=table-container]]:bg-background " +
  "[&_tbody_tr:hover_td]:bg-[color-mix(in_srgb,var(--muted)_50%,var(--background))]";

type BarisTabel = { id: string; nilai: ReactNode[]; turunan?: BarisTabel[]; kelompok?: boolean; rentang?: number; rentangAkhir?: number; labelKartu?: string[] };

export function TabelProduksi({ nama, kolom, angka = [], judulKolom, baris, kartuHP = false }: {
  nama: string; kolom: string[]; angka?: string[];
  judulKolom?: Record<string, ReactNode>;
  baris: BarisTabel[];
  kartuHP?: boolean;
}) {
  const [acuan, ...lain] = kolom;
  const [tergeser, setTergeser] = useState(false);
  const paging = usePagingDetail(baris);
  const beku = "sticky left-0 z-[1] " + (tergeser
    ? "after:absolute after:inset-y-0 after:left-full after:w-1 after:bg-linear-to-r after:from-foreground/15 after:to-transparent "
    : "");
  const tabel = <div className={"min-w-0 space-y-2 [&>[data-slot=table-container]]:rounded-lg [&>[data-slot=table-container]]:border " + tabelLatar} onScrollCapture={(e) => setTergeser((e.target as HTMLElement).scrollLeft > 0)}>
    <Table tabIndex={0} aria-label={nama} className="focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
    <TableHeader className="bg-muted">
      <TableRow>
        <TableHead className={beku + "bg-muted"}>{acuan}</TableHead>
        {lain.map((k) => <TableHead key={k} angka={angka.includes(k)}>{judulKolom?.[k] ?? k}</TableHead>)}
      </TableRow>
    </TableHeader>
    <TableBody className="bg-background">
      {paging.baris.map((r) => <Fragment key={r.id}>
        {[r, ...(r.turunan ?? [])].map((baris) => <TableRow key={baris.id} className={baris.kelompok ? "bg-muted font-semibold" : undefined}>
          {baris.nilai.map((v, i) => <TableCell key={kolom[i]} colSpan={i === 0 ? baris.rentang : i === baris.nilai.length - 1 ? baris.rentangAkhir : undefined}
            className={i === 0 && !baris.rentang ? beku + (baris.kelompok ? "bg-muted" : "bg-background font-medium") : undefined}
            angka={angka.includes(kolom[i])}>{kartuHP && !baris.rentang ? <>
              <LabelBarangHP>{baris.labelKartu?.[i] ?? kolom[i]}</LabelBarangHP>
              {typeof v === "string" ? <TeksSel className="max-sm:max-w-full">{v}</TeksSel> : v}
            </> : v}</TableCell>)}
        </TableRow>)}
      </Fragment>)}
    </TableBody>
    </Table>
    {paging.paging}
  </div>;
  return kartuHP ? <KartuBarangHP>{tabel}</KartuBarangHP> : tabel;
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
