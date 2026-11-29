"use client";
import { BarisKerangka, GarisMemuat } from "./muat";
import { Fragment, useState, type ReactNode } from "react";
import { CornerDownRight } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "./tabel-dasar";
import { BilahFilter } from "./bilah-filter";
import { Pagination } from "./pagination";
import { ProductFilter } from "./filter";
import { JudulKelompok, type KelompokTabel } from "./kelompok-tabel";
import { potongKelompok } from "./paging-kelompok";

export const tombolUtamaHP = "min-h-11 md:min-h-0";
export const judulHalaman = "text-2xl font-bold tracking-tight";
export const formHalaman = "-mb-4 flex w-full max-w-invoice flex-1 flex-col gap-4";
export const ringkasanKelas =
  "sticky bottom-0 z-10 -mx-4 mt-auto grid gap-2 border-t bg-card px-4 pt-3 pb-[calc(--spacing(3)+env(safe-area-inset-bottom))] md:mx-0 md:grid-cols-[1fr_auto] md:items-center md:px-6";
export { Status } from "./status";
export function TabelCK({
  judul,
  kolom,
  kolomAngka = [],
  sembunyiHP = [],
  ringkas,
  rows,
  toolbar,
  cari,
  pesan,
  memuat,
  menyegarkan,
  aksi,
  page,
  setPage,
}: {
  judul: string;
  kolom: string[];
  kolomAngka?: string[];
  sembunyiHP?: string[];
  ringkas?: boolean;
  rows: { id: string; sel: ReactNode[]; aksi?: ReactNode; berubah?: boolean; kelompok?: KelompokTabel }[];
  toolbar: ReactNode;
  cari?: ReactNode;
  pesan?: ReactNode;
  memuat?: boolean;
  menyegarkan?: boolean;
  aksi?: boolean;
  page: number;
  setPage: (n: number) => void;
}) {
  const [disembunyikan, sembunyikan] = useState<string[]>([]),
    [ukuran, aturUkuran] = useState(25);
  const [tergulir, setTergulir] = useState(false);
  const beku =
    "sticky left-0 z-[1] " +
    (tergulir
      ? "after:absolute after:inset-y-0 after:left-full after:w-1 after:bg-linear-to-r after:from-foreground/15 after:to-transparent"
      : "");
  const tampil = kolom.filter((k) => !disembunyikan.includes(k));
  const pages = Math.max(1, Math.ceil(rows.length / ukuran)),
    current = Math.min(page, pages);
  const awal = (current - 1) * ukuran;
  const pilihKolom = (
    <ProductFilter
      columns
      label="Kolom"
      values={kolom.slice(1)}
      selected={tampil.slice(1)}
      onChange={(v) => sembunyikan(kolom.slice(1).filter((k) => !v.includes(k)))}
    />
  );
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {cari ? (
        <BilahFilter label={"Pencarian dan filter " + judul} cari={cari} filter={toolbar} kolom={pilihKolom} />
      ) : (
        <div
          role="toolbar"
          aria-label={"Pencarian dan filter " + judul}
          className="flex flex-wrap items-start justify-between gap-2"
        >
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{toolbar}</div>
          <div className="flex items-center gap-2">
            {pilihKolom}
          </div>
        </div>
      )}
      <div
        onScrollCapture={(e) => setTergulir((e.target as HTMLElement).scrollLeft > 0)}
        className={"relative min-h-0 overflow-hidden rounded-lg border [&>[data-slot=table-container]]:max-h-[65dvh]" + (ringkas ? "" : " flex-1")}
      >
        {(memuat || menyegarkan) && <GarisMemuat />}
        <Table aria-busy={memuat || menyegarkan || undefined} aria-label={judul} className="w-full">
          <TableHeader className="sticky top-0 z-10 bg-muted">
            <TableRow>
              {tampil.map((k, i) => (
                <TableHead key={k} scope="col" angka={kolomAngka.includes(k)}
                  className={(i === 0 ? beku + " bg-muted " : "") + (sembunyiHP.includes(k) ? "hidden md:table-cell" : "")}>
                  {k}
                </TableHead>
              ))}
              {aksi && <TableHead className="sticky right-0 bg-muted">Aksi</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {potongKelompok(rows, awal, ukuran).map(({ baris: r, judul, lanjutan }) => (
              <Fragment key={r.id}>
                {r.kelompok && judul && (
                  <JudulKelompok kelompok={r.kelompok} kolom={tampil.length + Number(!!aksi)}
                    lanjutan={lanjutan} />
                )}
                <TableRow className={r.berubah ? "group bg-warning/30 hover:bg-warning/40" : "group hover:bg-muted"}>
                  {kolom.map((k, i) =>
                    disembunyikan.includes(k) ? null : (
                      <TableCell
                        key={k}
                        angka={kolomAngka.includes(k)}
                        className={
                          (i === 0 ? beku + (r.berubah ? " bg-transparent " : " bg-background group-hover:bg-muted ") : "") +
                          (k === "Nama" || k === "Nomor" ? "font-medium " : "") +
                          (sembunyiHP.includes(k) ? "hidden md:table-cell" : "")
                        }
                      >
                      {i === 0 && r.kelompok ? <div className="flex items-start gap-1.5">
                        <CornerDownRight aria-hidden className="mt-0.5 size-3 shrink-0 text-border" />
                        {r.sel[i]}
                      </div> : k === "Nama" && typeof r.sel[i] === "string"
                        ? <TeksSel>{String(r.sel[i])}</TeksSel> : r.sel[i]}
                      </TableCell>
                    ),
                  )}
                  {aksi && <TableCell className="sticky right-0 bg-background">{r.aksi}</TableCell>}
                </TableRow>
              </Fragment>
            ))}
            {memuat ? <BarisKerangka kolom={[...tampil, ...(aksi ? ["Aksi"] : [])]} /> : !rows.length && (
              <TableRow>
                <TableCell className="h-24 text-center" colSpan={tampil.length + Number(!!aksi)}>
                  {pesan || <span role="status">Belum ada data yang sesuai.</span>}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Pagination halaman={current} jumlah={pages} ukuran={ukuran} setHalaman={setPage} setUkuran={aturUkuran} />
    </div>
  );
}
