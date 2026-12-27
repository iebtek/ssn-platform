"use client";

import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { cn } from "@ssn/ui/utils";
import { TriangleAlert } from "lucide-react";
import { Sakelar } from "../../central-kitchen/_bersama/induk";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../central-kitchen/_bersama/tabel-dasar";
import type { OutletLayak } from "../_bersama/data-produk";
import { kodeDijualOutlet, menjualDiOutlet } from "../_bersama/produk-logika";

const tabelPutih = "bg-background [&_tbody_td]:bg-background [&_thead_th]:bg-muted";

export type CatatanOutlet = { teks: string; nada?: "tolak" | "awas" };
export type BelumTampil = { kode: string; nama: string; sebab: string };

export function PeringatanBelumTampil({ belum, awalan = "Belum bisa tampil di" }: { belum: BelumTampil[]; awalan?: string }) {
  if (!belum.length) return null;
  const satu = belum.length === 1;
  return (
    <div data-peringatan className="mt-2 flex gap-2 rounded-lg bg-warning px-3 py-2 text-warning-foreground">
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 space-y-1 text-sm">
        <p className="font-semibold">
          {awalan} {satu ? belum[0]!.kode + " " + belum[0]!.nama : belum.length + " outlet"}
        </p>
        <ul className="space-y-1 font-normal">
          {belum.map((b) => (
            <li key={b.kode}>
              {!satu && <span className="block font-medium">{b.kode} {b.nama}</span>}
              {b.sebab.charAt(0).toUpperCase() + b.sebab.slice(1)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function DijualOutlet({
  tersedia,
  jualSemua,
  outletIds,
  ubah,
  boleh,
  galat,
  catatan,
  terkunci,
  semuaTerkunci,
  bereskan,
}: {
  tersedia: OutletLayak[];
  jualSemua: boolean;
  outletIds: string[];
  ubah: (jualSemua: boolean, outletIds: string[]) => void;
  boleh: boolean;
  galat?: string;
  catatan?: (kode: string, dipilih: boolean) => CatatanOutlet[];
  terkunci?: (kode: string) => boolean;
  semuaTerkunci?: string;
  bereskan?: { judul: string; baris: string[] };
}) {
  const dipilih = kodeDijualOutlet(jualSemua, outletIds, tersedia);

  function ubahCara(cara: string) {
    if (cara === "semua") ubah(true, []);
    if (cara === "pilih") ubah(false, dipilih.filter((k) => !terkunci?.(k)));
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="min-w-0 space-y-2">
        <ToggleGroup
          type="single"
          variant="outline"
          aria-label="Cara memilih outlet"
          className="flex-wrap"
          value={jualSemua ? "semua" : "pilih"}
          disabled={!boleh}
          onValueChange={ubahCara}
        >
          <ToggleGroupItem value="semua" disabled={!!semuaTerkunci && !jualSemua}>
            Semua
          </ToggleGroupItem>
          <ToggleGroupItem value="pilih">Sebagian</ToggleGroupItem>
        </ToggleGroup>
        <p className="text-sm text-muted-foreground">
          {jualSemua
            ? "Outlet yang dibuka nanti otomatis ikut."
            : `${dipilih.length} dari ${tersedia.length} outlet dipilih. Outlet baru tidak otomatis ikut.`}
        </p>
        {semuaTerkunci && <p className="text-sm text-muted-foreground">{semuaTerkunci}</p>}
        {galat && <p role="alert" className="text-sm text-destructive">{galat}</p>}
      </div>
      {!!bereskan?.baris.length && (
        <div className="space-y-1 rounded-lg bg-muted p-3 text-sm">
          <p className="font-semibold">{bereskan.judul}</p>
          <ul className="list-disc space-y-1 pl-5">
            {bereskan.baris.map((b) => <li key={b}>{b}</li>)}
          </ul>
        </div>
      )}
      <div className="min-w-0 overflow-hidden rounded-lg border">
        <Table aria-label="Pilih Outlet" className={tabelPutih}>
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead className="w-full">Outlet</TableHead>
              <TableHead>Dijual</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tersedia.map(({ id, nama, status }) => {
              const aktif = menjualDiOutlet(jualSemua, outletIds, id, tersedia);
              const daftarCatatan = catatan?.(id, aktif) ?? [];
              return (
                <TableRow key={id} data-outlet={id}>
                  <TableCell className="w-full whitespace-normal">
                    <span className="block font-medium">
                      {id} {nama}
                      {status === "Belum lengkap" && (
                        <span className="ml-2 text-xs font-normal text-muted-foreground">(Belum lengkap)</span>
                      )}
                    </span>
                    {daftarCatatan.map((c) => (
                      <span
                        key={c.teks}
                        className={cn(
                          "mt-1 flex gap-1.5 text-xs wrap-anywhere",
                          c.nada === "tolak"
                            ? "text-destructive"
                            : c.nada === "awas"
                              ? "text-action-primary"
                              : "text-muted-foreground",
                        )}
                      >
                        {c.nada && <TriangleAlert aria-hidden="true" className="mt-0.5 size-3 shrink-0" />}
                        <span className="min-w-0">{c.teks}</span>
                      </span>
                    ))}
                  </TableCell>
                  <TableCell>
                    <fieldset
                      disabled={!boleh || jualSemua || (!aktif && !!terkunci?.(id))}
                      className="disabled:opacity-50"
                    >
                      <Sakelar
                        label={`Dijual di ${nama}`}
                        aktif={aktif}
                        ubah={(ya) => {
                          if (!boleh || jualSemua || (!aktif && !!terkunci?.(id))) return;
                          const berikut = tersedia
                            .map((o) => o.id)
                            .filter((k) => (k === id ? ya : dipilih.includes(k)));
                          ubah(false, berikut);
                        }}
                      />
                    </fieldset>
                  </TableCell>
                </TableRow>
              );
            })}
            {!tersedia.length && (
              <TableRow>
                <TableCell colSpan={2}>Belum ada outlet yang bisa dipilih.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

