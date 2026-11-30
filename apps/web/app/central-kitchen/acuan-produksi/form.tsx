"use client";

import { KartuBarangHP, LabelBarangHP } from "../_bersama/kartu-barang-hp";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber, formatRupiah, parseNonNegativeNumber, skalaHargaAcuan } from "@ssn/domain";
import { Card } from "../../gaya/b/_ui/card";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { Input } from "../../gaya/b/_ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { ProductFilter } from "../_bersama/filter";
import { PesanInduk, Sakelar } from "../_bersama/induk";
import { kartuIsian, latarIsian } from "../_bersama/kartu-catatan";
import { InputAngka } from "../_bersama/input-angka";
import { Pilihan } from "../_bersama/pilihan";
import { Status } from "../_bersama/status";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "../_bersama/tabel-dasar";
import { tombolUtamaHP } from "../_bersama/tabel";
import { angkaModal, skalaModal } from "./resep";

export const tandaPrototipe = (
  <p className="w-fit rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
    Prototipe
  </p>
);
export const selBeku = "sticky left-0 z-[1] w-36 min-w-36 max-w-36 bg-background sm:w-52 sm:min-w-52 sm:max-w-52";

export const cariNama = (teks: string) => teks.trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");
export const namaBersih = (teks: string) => cariNama(teks.replace(/^\s*\[Contoh\]\s*/i, ""));
export function rupiah(angka: number | undefined) {
  return angka !== undefined && Number.isFinite(angka) ? formatRupiah(Math.round(angka)) : "—";
}
export function hargaDalamSatuan(harga: Parameters<typeof skalaHargaAcuan>[0] | undefined, satuan: string, skala = skalaModal(satuan)) {
  return Number.isFinite(angkaModal(harga))
    ? rupiah(angkaModal(skalaHargaAcuan(harga ?? null, skala))) + "/" + (skala === 100 ? "100 " : "") + satuan
    : "Harga belum ada";
}

export function Kembali({ href, tujuan, aksi }: { href: string; tujuan: string; aksi: () => void }) {
  return <Link href={href} className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
    onClick={(e) => { e.preventDefault(); aksi(); }}><ArrowLeft className="size-4" /> Kembali ke {tujuan}</Link>;
}

export function Kartu({ judul, keterangan, aksi, children }: {
  judul: string; keterangan?: string; aksi?: ReactNode; children: ReactNode;
}) {
  return <Card className={kartuIsian}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-base font-semibold">{judul}{keterangan && <small className="font-normal text-muted-foreground"> · {keterangan}</small>}</h2>
      {aksi}
    </div>
    {children}
  </Card>;
}
export function UmpanAcuan({ galat, pesan }: { galat: string; pesan: string }) {
  const kotak = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (pesan) kotak.current?.scrollIntoView({ block: "nearest" });
  }, [pesan]);
  return galat || pesan ? <div ref={kotak}><PesanInduk gagal={!!galat}>{galat || pesan}</PesanInduk></div> : null;
}

export function RincianModal({ judul, baris, keterangan }: {
  judul: string;
  baris: { label: string; nilai: string; garis?: boolean; tebal?: boolean }[];
  keterangan?: string;
}) {
  return <Kartu judul={judul}>
    <dl data-kotak-ringkasan className="grid min-w-0 gap-1.5 rounded-lg border bg-card p-3 text-sm leading-5">{baris.map(({ label, nilai, garis, tebal }) =>
      <div key={label} className={"flex min-w-0 items-baseline gap-3 " + (garis ? "border-t pt-1.5" : "")}>
        <dt title={label} className="min-w-0 flex-1 truncate text-muted-foreground">{label}</dt>
        <dd className={"min-w-0 max-w-[55%] shrink-0 wrap-anywhere text-right tabular-nums " + (tebal ? "text-base font-semibold" : "")}>{nilai}</dd>
      </div>)}</dl>
    {keterangan && <p className="text-xs text-muted-foreground">{keterangan}</p>}
  </Kartu>;
}

export function Angka({ label, nilai, ubah, satuan, ringkas }: {
  label: string; nilai: number; ubah: (n: number) => void; satuan?: string; ringkas?: boolean;
}) {
  const [teks, setTeks] = useState(() => Number.isFinite(nilai) ? formatNumber(nilai) : "");
  const galat = Number.isFinite(nilai) ? undefined : teks ? "Periksa nilai angka." : "Isi angka.";
  return <div className={"flex min-w-0 items-center gap-1.5 " + (ringkas ? "ml-auto max-w-28" : "")}>
    <InputAngka className="min-w-0 bg-background text-right tabular-nums" aria-label={label}
      value={teks} desimal={3}
      aria-invalid={!!galat} aria-description={galat} title={galat} placeholder="Isi angka" required
      ref={(el) => el?.setCustomValidity(galat ?? "")}
      ubah={(teks) => {
        setTeks(teks);
        ubah(parseNonNegativeNumber(teks.replace(/,$/, "")) ?? Number.NaN);
      }} />
    {satuan && <span aria-hidden className="whitespace-nowrap text-sm text-muted-foreground">{satuan}</span>}
  </div>;
}
export function NamaIsian({ id, label, nilai, batas, ubah }: {
  id: string; label: string; nilai: string; batas: number; ubah?: (nilai: string) => void;
}) {
  return <Field>
    <FieldLabel htmlFor={ubah ? id : undefined}>{label}</FieldLabel>
    {ubah ? <>
      <Input id={id} className={latarIsian} value={nilai} maxLength={batas} onChange={(e) => ubah(e.target.value)} />
      <span className="text-xs text-muted-foreground">{nilai.length}/{batas}</span>
    </> : <p className="text-sm">{nilai}</p>}
  </Field>;
}

export function PilihIsian({ id, label, nilai, opsi, ubah }: {
  id: string; label: string; nilai: string; opsi: readonly string[]; ubah?: (nilai: string) => void;
}) {
  return <Field>
    <FieldLabel htmlFor={ubah ? id : undefined}>{label}</FieldLabel>
    {ubah ? <Pilihan id={id} value={nilai} opsi={opsi.map((value) => ({ value, label: value }))} ubah={ubah} placeholder={"Pilih " + label.toLowerCase()} />
      : <p className="text-sm">{nilai || "—"}</p>}
  </Field>;
}
export function StatusIsian({ aktif, ubah }: { aktif: boolean; ubah?: (nilai: boolean) => void }) {
  return <Field>
    <FieldLabel>Status</FieldLabel>
    <div className="flex min-h-8 items-center gap-2">
      {ubah && <Sakelar aktif={aktif} ubah={ubah} label="Produk atau packing aktif" />}
      <Status nilai={aktif ? "Aktif" : "Nonaktif"} />
    </div>
  </Field>;
}

export function NamaBaris({ nama, keterangan }: { nama: string; keterangan: string }) {
  return <>
    <TeksSel className="block max-w-full font-medium">{nama}</TeksSel>
    <TeksSel className="block max-w-full text-xs text-muted-foreground">{keterangan}</TeksSel>
  </>;
}
export function TabelIsian({ judul, kolom, children }: {
  judul: string; kolom: { nama: string; angka?: boolean; ikon?: boolean }[]; children: ReactNode;
}) {
  return <KartuBarangHP><div className="min-w-0 overflow-hidden rounded-lg border bg-background">
    <Table aria-label={judul} tabIndex={0}>
      <TableHeader className="bg-muted"><TableRow>{kolom.map(({ nama, angka, ikon }, i) =>
        <TableHead key={nama} scope="col" angka={angka} className={i === 0 ? selBeku + " bg-muted" : undefined}>
          {ikon ? <span className="sr-only">{nama}</span> : nama}
        </TableHead>)}</TableRow></TableHeader>
      <TableBody>{children}</TableBody>
    </Table>
  </div></KartuBarangHP>;
}
export function HapusBaris({ nama, hapus }: { nama: string; hapus: () => void }) {
  return <Button variant="ghost" size="icon-sm" className="text-destructive hover:text-destructive"
    aria-label={"Hapus " + nama} onClick={hapus}><Trash2 /></Button>;
}
export function TombolAtur({ anak, aksi }: { anak: string; aksi: () => void }) {
  return <Button variant="outline" className={tombolUtamaHP} onClick={aksi}><Plus />{anak}</Button>;
}

type OpsiAtur = { id: string; nama: string; satuan: string; kategori?: string; jenis?: string };
export function DialogAtur({ judul, opsi, tabel, terpilih, tutup, simpan }: {
  judul: string; opsi: OpsiAtur[]; tabel?: "bahan" | "sumber"; terpilih: string[]; tutup: () => void; simpan: (id: string[]) => void;
}) {
  const [pilih, setPilih] = useState(terpilih);
  const [cari, setCari] = useState("");
  const [kategori, setKategori] = useState<string[]>([]);
  const tampil = opsi.filter((b) => cariNama(b.nama).includes(cariNama(cari)) && (!kategori.length || kategori.includes(b.kategori ?? "")));
  const semua = tampil.length > 0 && tampil.every((b) => pilih.includes(b.id));
  const opsiKategori = Array.from(new Set(opsi.flatMap((b) => b.kategori || []))).sort((a, b) => a.localeCompare(b, "id"));
  const bekuCentang = "sticky left-0 z-[1] w-11 min-w-11 max-w-11";
  const bekuNama = "sticky left-11 z-[1] min-w-36";
  const labelCari = tabel ? "Cari barang" : "Cari pilihan";
  function pilihBaris(id: string, dicentang: boolean) {
    setPilih((lama) => dicentang ? [...lama, id] : lama.filter((item) => item !== id));
  }
  return <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
    <DialogContent showCloseButton={!!tabel} className={"max-h-[85dvh] min-w-0 overflow-y-auto " + (tabel ? "sm:max-w-3xl" : "")}>
      <DialogHeader><DialogTitle>{judul}</DialogTitle><DialogDescription>Centang barang yang akan ditambahkan.</DialogDescription></DialogHeader>
      <div className="flex flex-wrap items-center gap-2">
        <Input type="search" aria-label={labelCari} placeholder={tabel ? "Cari nama barang" : labelCari}
          className={tabel ? "w-44 sm:w-56" : "w-full"} value={cari} onChange={(e) => setCari(e.target.value)} />
        {tabel && <ProductFilter label="Kategori" values={opsiKategori} selected={kategori} onChange={setKategori} />}
      </div>
      {tabel ? <>
        <KartuBarangHP pemilih>
        <div className="min-w-0 overflow-hidden rounded-lg border [&>[data-slot=table-container]]:max-h-[40dvh]">
          <Table aria-label="Pilih barang" tabIndex={0}>
            <TableHeader className="sticky top-0 z-10 bg-muted"><TableRow>
              <TableHead className={bekuCentang + " bg-muted"}>
                <input type="checkbox" aria-label="Pilih semua hasil" checked={semua} disabled={!tampil.length}
                  className="size-4 accent-primary"
                  ref={(el) => { if (el) el.indeterminate = !semua && tampil.some(({ id }) => pilih.includes(id)); }}
                  onChange={(e) => {
                    const idHasil = new Set(tampil.map(({ id }) => id));
                    setPilih(e.target.checked ? [...new Set([...pilih, ...idHasil])] : pilih.filter((id) => !idHasil.has(id)));
                  }} />
              </TableHead>
              <TableHead scope="col" className={bekuNama + " bg-muted max-sm:sr-only"}>Nama</TableHead>
              {tabel === "sumber" && <TableHead scope="col" className="max-sm:sr-only">Jenis</TableHead>}
              <TableHead scope="col" className="max-sm:sr-only">Kategori</TableHead><TableHead scope="col" className="max-sm:sr-only">Satuan</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {!tampil.length && <TableRow><TableCell colSpan={tabel === "sumber" ? 5 : 4}>Pilihan tidak ditemukan.</TableCell></TableRow>}
              {tampil.map(({ id, nama, jenis, kategori, satuan }) => <TableRow key={id}>
                <TableCell className={bekuCentang + " bg-background"}>
                  <input type="checkbox" aria-label={nama} className="size-4 accent-primary"
                    checked={pilih.includes(id)} onChange={(e) => pilihBaris(id, e.target.checked)} />
                </TableCell>
                <TableCell className={bekuNama + " bg-background max-sm:font-medium"}><TeksSel className="max-sm:max-w-full">{nama}</TeksSel></TableCell>
                {tabel === "sumber" && <TableCell><LabelBarangHP>Jenis</LabelBarangHP><TeksSel>{jenis ?? "—"}</TeksSel></TableCell>}
                <TableCell><LabelBarangHP>Kategori</LabelBarangHP><TeksSel>{kategori || "—"}</TeksSel></TableCell>
                <TableCell><LabelBarangHP>Satuan</LabelBarangHP><TeksSel>{satuan}</TeksSel></TableCell>
              </TableRow>)}
            </TableBody>
          </Table>
        </div>
        </KartuBarangHP>
        <p>{pilih.length} dipilih</p>
      </> : <fieldset className="max-h-[42dvh] divide-y overflow-y-auto rounded-md border px-3">
        <legend className="sr-only">Pilihan barang</legend>
        {!tampil.length && <p className="py-3 text-sm text-muted-foreground">Pilihan tidak ditemukan.</p>}
        {tampil.map(({ id, nama, satuan }) => <label key={id} className="flex min-h-11 items-center gap-2 py-2">
          <input type="checkbox" className="size-4 accent-primary" checked={pilih.includes(id)}
            onChange={(e) => pilihBaris(id, e.target.checked)} />
          <span className="min-w-0 flex-1">{nama}</span><span className="text-xs text-muted-foreground">{satuan}</span>
        </label>)}
      </fieldset>}
      <DialogFooter>
        <Button variant="outline" onClick={tutup}>Batal</Button>
        <Button className={tombolUtamaHP} onClick={() => simpan(pilih)}>Terapkan</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
