"use client";

import { formatRupiah } from "../_bersama/format-rupiah";
import { CentangHP, TabelGeser } from "../_bersama/tabel-geser";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { TombolAksi } from "../_bersama/tombol-aksi";
import { formatNumber, parseNonNegativeNumber, skalaHargaAcuan } from "@ssn/domain";
import { Card } from "../../gaya/b/_ui/card";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { Input } from "../../gaya/b/_ui/input";
import { ProductFilter } from "../_bersama/filter";
import { PopupPilihBarang } from "../_bersama/popup-pilih-barang";
import { CentangTabel } from "../_bersama/tabel-pilihan";
import { PesanInduk, Sakelar } from "../_bersama/induk";
import { kartuIsian, latarIsian } from "../_bersama/kartu-catatan";
import { InputAngka } from "../_bersama/input-angka";
import { Pilihan } from "../_bersama/pilihan";
import { Status } from "../_bersama/status";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "../_bersama/tabel-dasar";
import { angkaModal, skalaModal } from "./resep";

export const selBeku = "sticky left-0 z-[1] w-36 min-w-36 max-w-36 bg-background sm:w-52 sm:min-w-52 sm:max-w-52";

export const cariNama = (teks: string) => teks.trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");
export function rupiah(angka: number | undefined, dasar = false) {
  return angka !== undefined && Number.isFinite(angka) ? formatRupiah(angka, dasar) : "—";
}
export function hargaDalamSatuan(harga: Parameters<typeof skalaHargaAcuan>[0] | undefined, satuan: string, skala = skalaModal(satuan)) {
  return Number.isFinite(angkaModal(harga))
    ? rupiah(angkaModal(skalaHargaAcuan(harga ?? null, skala)), skala === 1) + "/" + (skala === 100 ? "100 " : "") + satuan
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
  const galatId = useId();
  const galat = Number.isFinite(nilai) ? undefined : teks ? "Periksa nilai angka." : "Isi angka.";
  return <div className={"grid min-w-0 gap-1 " + (ringkas ? "ml-auto max-w-28" : "")}>
    <div className="flex min-w-0 items-center gap-1.5">
      <InputAngka className="min-w-0 bg-background text-right tabular-nums" aria-label={label}
        value={teks} desimal={3}
        aria-invalid={!!galat} aria-describedby={galat ? galatId : undefined} title={galat} placeholder="Isi angka" required
        ref={(el) => el?.setCustomValidity(galat ?? "")}
        ubah={(teks) => {
          setTeks(teks);
          ubah(parseNonNegativeNumber(teks.replace(/,$/, "")) ?? Number.NaN);
        }} />
      {satuan && <span aria-hidden className="whitespace-nowrap text-sm text-muted-foreground">{satuan}</span>}
    </div>
    {galat && <p id={galatId} role="alert" className="text-xs text-destructive">{galat}</p>}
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
  return <TabelGeser hapus={kolom.some((k) => k.ikon)}><div className="min-w-0 overflow-hidden rounded-lg border bg-background">
    <Table aria-label={judul} tabIndex={0}>
      <TableHeader className="bg-muted"><TableRow>{kolom.map(({ nama, angka, ikon }, i) =>
        <TableHead key={nama} scope="col" angka={angka} className={i === 0 ? selBeku + " bg-muted" : undefined}>
          {ikon ? <span className="sr-only">{nama}</span> : nama}
        </TableHead>)}</TableRow></TableHeader>
      <TableBody>{children}</TableBody>
    </Table>
  </div></TabelGeser>;
}
export function HapusBaris({ nama, hapus }: { nama: string; hapus: () => void }) {
  return <Button variant="ghost" size="icon-sm" className="text-action-bahaya hover:text-action-bahaya"
    aria-label={"Hapus " + nama} onClick={hapus}><Trash2 /></Button>;
}
export function TombolAtur({ anak, aksi }: { anak: string; aksi: () => void }) {
  return <TombolAksi aksi="tambah" onClick={aksi}>{anak}</TombolAksi>;
}

type OpsiAtur = { id: string; nama: string; satuan: string; sku?: string; kategori?: string; jenis?: string };
export function DialogAtur({ judul, opsi, tabel, terpilih, tutup, simpan }: {
  judul: string; opsi: OpsiAtur[]; tabel?: "bahan" | "sumber"; terpilih: string[]; tutup: () => void; simpan: (id: string[]) => void;
}) {
  const [kategoriDipilih, setKategoriDipilih] = useState<string[]>([]);
  const kategori = Array.from(new Set(opsi.map((b) => b.kategori).filter((v): v is string => !!v))).sort((a, b) => a.localeCompare(b, "id"));
  const baris = opsi.filter((b) => !kategoriDipilih.length || kategoriDipilih.includes(b.kategori ?? ""))
    .map((b) => ({ id: b.id, isi: b, teksCari: b.nama + "\n" + (b.sku ?? "") }));
  const kolom = tabel === "sumber" ? ["Pilih", "Nama", "Jenis", "Kategori", "Satuan"] : tabel === "bahan" ? ["Pilih", "Nama", "Kategori", "Satuan"] : ["Pilih", "Nama", "Satuan"];
  return <PopupPilihBarang
    buka
    ubahBuka={(buka) => { if (!buka) tutup(); }}
    judul={judul}
    deskripsi="Pilih barang yang akan ditambahkan."
    labelCari={tabel ? "Cari barang" : "Cari pilihan"}
    placeholderCari={tabel ? "Cari nama atau SKU" : "Cari pilihan"}
    labelTabel={tabel ? "Pilih barang" : "Pilih " + judul.toLowerCase()}
    baris={baris}
    terpilih={terpilih}
    ubahTerpilih={simpan}
    kolom={kolom}
    saringanKategori={tabel && <ProductFilter label="Kategori" values={kategori} selected={kategoriDipilih} onChange={setKategoriDipilih} />}
    pakaiPagination
    tampilkanJumlah
    bekukanKolom={!!tabel}
    resetPaginationKey={kategoriDipilih.join("|")}
    pesanKosong="Pilihan tidak ditemukan."
    render={({ id, isi: b }, pilih, ubah) => <TableRow key={id}>
      <TableCell><CentangHP><CentangTabel label={"Pilih " + b.nama} terpilih={pilih} ubah={ubah} /></CentangHP></TableCell>
      <TableCell><TeksSel className={tabel ? "block w-full" : "block"} bukaSaatDiketuk={!!tabel}>{b.nama}</TeksSel>{b.sku && <TeksSel className="block text-xs text-muted-foreground">{b.sku}</TeksSel>}</TableCell>
      {tabel === "sumber" && <TableCell>{b.jenis ?? "—"}</TableCell>}
      {tabel && <TableCell>{b.kategori || "—"}</TableCell>}
      <TableCell>{b.satuan}</TableCell>
    </TableRow>}
  />;
}
