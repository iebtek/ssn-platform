"use client";
import { useState, type ReactNode } from "react";
import { Badge } from "@ssn/ui/components/badge";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@ssn/ui/components/table";
import { formatTanggal, kelasPilih } from "./isian";

export function Status({ nilai }: { nilai: string }) {
  const warna: Record<string, string> = {
    Menunggu: "bg-warning text-warning-foreground",
    Diproses: "bg-warning text-warning-foreground",
    Diterima: "bg-success text-success-foreground",
    Tersimpan: "bg-success text-success-foreground",
    Void: "border-destructive text-destructive",
  };
  return (
    <Badge variant="outline" className={warna[nilai] ?? "bg-muted text-muted-foreground"}>
      {nilai}
    </Badge>
  );
}
export type BarisDaftar = { id: string; nomor: string; tanggal: string; status: string; sel?: ReactNode[] };
export function DaftarDokumen({
  judul,
  buat,
  daftar,
  status,
  kolom = [],
  memuat,
  galat,
}: {
  judul: string;
  buat: () => void;
  daftar: BarisDaftar[];
  status: string[];
  kolom?: string[];
  memuat?: boolean;
  galat?: string;
}) {
  const [mulai, dari] = useState("");
  const [akhir, sampai] = useState("");
  const [pilihan, pilih] = useState("");
  const rows = daftar.filter(
    (d) =>
      (!mulai || d.tanggal >= mulai) && (!akhir || d.tanggal <= akhir) && (!pilihan || d.status === pilihan),
  );
  const error = galat || (akhir && mulai > akhir && "Periksa urutan tanggal.");
  return (
    <section className="grid min-w-0 gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{judul}</h1>
        <Button onClick={buat}>Buat dokumen</Button>
      </header>
      <div className="flex flex-wrap items-end gap-3">
        <label>
          Dari tanggal
          <Input type="date" value={mulai} onChange={(e) => dari(e.target.value)} />
        </label>
        <label>
          Sampai tanggal
          <Input type="date" value={akhir} onChange={(e) => sampai(e.target.value)} />
        </label>
        <label className="grid">
          Status
          <select className={kelasPilih} value={pilihan} onChange={(e) => pilih(e.target.value)}>
            <option value="">Semua status</option>
            {status.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : memuat ? (
        <p role="status">Memuat dokumen…</p>
      ) : !rows.length ? (
        <p role="status">Belum ada dokumen untuk pilihan ini.</p>
      ) : (
        <Table aria-label={judul}>
          <TableHeader>
            <TableRow>
              {["Nomor", "Tanggal", "Status", ...kolom].map((k) => (
                <TableHead key={k}>{k}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((d) => (
              <TableRow key={d.id}>
                <TableCell>{d.nomor}</TableCell>
                <TableCell>{formatTanggal(d.tanggal)}</TableCell>
                <TableCell>
                  <Status nilai={d.status} />
                </TableCell>
                {d.sel?.map((x, i) => (
                  <TableCell key={kolom[i]}>{x}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}

export function FormDokumen({
  judul,
  tanggal,
  ubahTanggal,
  nomor,
  status,
  kepala,
  children,
  ringkasan,
  peringatan = [],
  simpan,
  batalkan,
  sibuk,
}: {
  judul: string;
  tanggal: string;
  ubahTanggal: (s: string) => void;
  nomor?: string;
  status: string;
  kepala?: ReactNode;
  children: ReactNode;
  ringkasan: ReactNode;
  peringatan?: string[];
  simpan?: (draf: boolean) => void;
  batalkan?: (alasan: string) => void;
  sibuk?: boolean;
}) {
  const [alasan, isi] = useState("");
  return (
    <section className="grid min-w-0 gap-4">
      <h1 className="text-2xl font-semibold">{judul}</h1>
      <fieldset disabled={sibuk || !simpan} className="grid min-w-0 gap-3 rounded-lg border bg-sidebar p-4">
        <legend className="font-medium">Informasi dokumen</legend>
        <div className="flex flex-wrap items-center gap-4">
          <label>
            Tanggal
            <Input type="date" value={tanggal} onChange={(e) => ubahTanggal(e.target.value)} />
          </label>
          <span>Nomor · {nomor || "Otomatis saat disimpan"}</span>
          <Status nilai={status} />
        </div>
        {kepala}
      </fieldset>
      <fieldset disabled={sibuk || !simpan} className="grid min-w-0 gap-3 rounded-lg border p-4">
        <legend className="font-medium">Baris barang</legend>
        {children}
      </fieldset>
      {peringatan.map((p, i) => (
        <p key={i} role="status" className="rounded-md bg-warning p-3 text-warning-foreground">
          {p}
        </p>
      ))}
      {batalkan && (
        <div className="grid gap-2">
          <label>
            Alasan Void
            <Input value={alasan} onChange={(e) => isi(e.target.value)} />
          </label>
          <Button
            variant="outline"
            className="justify-self-start"
            disabled={sibuk || !alasan.trim()}
            onClick={() => batalkan(alasan.trim())}
          >
            Void dokumen
          </Button>
        </div>
      )}
      <section
        aria-label="Ringkasan"
        className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3"
      >
        {ringkasan}
        {simpan && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={sibuk} onClick={() => simpan(true)}>
              Simpan Draf
            </Button>
            <Button disabled={sibuk} onClick={() => simpan(false)}>
              Simpan Final
            </Button>
          </div>
        )}
      </section>
    </section>
  );
}
