"use client";
import { BarisKerangka, GarisMemuat } from "./muat";
import { useState, type ReactNode } from "react";
import { ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./tabel-dasar";
import { BilahFilter } from "./bilah-filter";
import { Pilihan } from "./pilihan";
import { ProductFilter } from "./filter";

export const judulHalaman = "text-2xl font-bold tracking-tight";
export const formHalaman = "-mb-4 flex w-full max-w-invoice flex-1 flex-col gap-4";
export const ringkasanKelas =
  "sticky bottom-0 z-10 -mx-4 mt-auto grid gap-2 border-t bg-card px-4 pt-3 pb-[calc(--spacing(3)+env(safe-area-inset-bottom))] md:mx-0 md:grid-cols-[1fr_auto] md:items-center md:px-6";
export function Status({ nilai }: { nilai: string }) {
  const warna = ["Aktif", "Normal", "Diterima", "Tersimpan", "Final"].includes(nilai)
    ? "bg-success text-success-foreground"
    : nilai === "Draf"
      ? "bg-muted text-muted-foreground"
      : ["Void", "Minus"].includes(nilai)
        ? "bg-destructive/10 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]"
        : nilai === "Diproses"
          ? "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200"
          : "bg-warning text-warning-foreground";
  return <span className={"rounded-full px-2 py-0.5 text-xs font-medium " + warna}>{nilai}</span>;
}
export function TabelCK({
  judul,
  kolom,
  rows,
  toolbar,
  cari,
  pesan,
  memuat,
  aksi,
  page,
  setPage,
}: {
  judul: string;
  kolom: string[];
  rows: { id: string; sel: ReactNode[]; aksi?: ReactNode }[];
  toolbar: ReactNode;
  cari?: ReactNode;
  pesan?: ReactNode;
  memuat?: boolean;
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
  const pager = [
    { label: "Halaman pertama", target: 1, icon: ChevronsLeft, outside: true },
    { label: "Halaman sebelumnya", target: current - 1, icon: ChevronLeft },
    { label: "Halaman berikutnya", target: current + 1, icon: ChevronRight },
    { label: "Halaman terakhir", target: pages, icon: ChevronsRight, outside: true },
  ];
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
        className="relative min-h-0 flex-1 overflow-hidden rounded-lg border [&>[data-slot=table-container]]:max-h-[65dvh]"
      >
        {memuat && <GarisMemuat />}
        <Table aria-busy={memuat || undefined} aria-label={judul} className="w-full">
          <TableHeader className="sticky top-0 z-10 bg-muted">
            <TableRow>
              {tampil.map((k, i) => (
                <TableHead key={k} scope="col" className={i === 0 ? beku + " bg-muted" : undefined}>
                  {k}
                </TableHead>
              ))}
              {aksi && <TableHead className="sticky right-0 bg-muted">Aksi</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.slice((current - 1) * ukuran, current * ukuran).map((r) => (
              <TableRow key={r.id} className="group hover:bg-muted">
                {kolom.map((k, i) =>
                  disembunyikan.includes(k) ? null : (
                    <TableCell
                      key={k}
                      className={
                        (i === 0 ? beku + " bg-background group-hover:bg-muted " : "") +
                        (k === "Nama" || k === "Nomor" ? "font-medium" : "")
                      }
                    >
                      {k === "Nama" ? (
                        <span className="block w-max max-w-44 whitespace-normal wrap-anywhere">{r.sel[i]}</span>
                      ) : r.sel[i]}
                    </TableCell>
                  ),
                )}
                {aksi && <TableCell className="sticky right-0 bg-background">{r.aksi}</TableCell>}
              </TableRow>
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
      <div className="flex flex-wrap items-center justify-between gap-2 px-2 text-sm">
        <div className="flex items-center gap-2">
          <span className="whitespace-nowrap">Baris per halaman</span>
          <Pilihan
            label="Baris per halaman"
            value={String(ukuran)}
            ubah={(v) => {
              aturUkuran(Number(v));
              setPage(1);
            }}
            opsi={[25, 50, 75, 100].map((n) => ({ label: String(n), value: String(n) }))}
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="font-medium">
            {current.toLocaleString("id-ID")} dari {pages.toLocaleString("id-ID")}
          </span>
          {pager.map(({ label, target, icon: Icon, outside }) => (
            <Button
              key={label}
              variant="outline"
              size="icon"
              className={outside ? "hidden size-8 lg:flex" : "size-8"}
              aria-label={label}
              disabled={target < 1 || target > pages || target === current}
              onClick={() => setPage(target)}
            >
              <Icon />
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
