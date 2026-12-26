"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@ssn/ui/utils";
import { Card } from "../../gaya/b/_ui/card";
import { kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { Pagination } from "../../central-kitchen/_bersama/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TeksSel,
} from "../../central-kitchen/_bersama/tabel-dasar";
import type { RiwayatItem } from "../_bersama/data-produk";
import { formatWaktuWIB } from "../_bersama/produk-logika";

const ukuranPilihan = [10, 25, 50] as const;

export function RiwayatPerubahan({ data = [] }: { data?: RiwayatItem[] }) {
  const [buka, setBuka] = useState(false);
  const [halaman, setHalaman] = useState(1);
  const [ukuran, setUkuran] = useState<number>(10);
  const id = useId();
  const jumlah = Math.max(1, Math.ceil(data.length / ukuran));
  const kini = Math.min(halaman, jumlah);
  const awal = (kini - 1) * ukuran;

  return (
    <Card className={cn(kartuIsian, "min-w-0 gap-3")}>
      <h2>
        <button
          type="button"
          aria-expanded={buka}
          aria-controls={id}
          onClick={() => setBuka((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between gap-2 text-left text-base font-semibold"
        >
          <span>Riwayat perubahan ({data.length})</span>
          <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 transition-transform", buka && "rotate-180")} />
        </button>
      </h2>
      <div id={id} hidden={!buka} className="min-w-0 space-y-3">
        {data.length ? (
          <>
            <div className="min-w-0 overflow-hidden rounded-lg border bg-background">
              <Table aria-label="Riwayat perubahan" className="min-w-[40rem] table-fixed">
                <TableHeader className="[&_th]:bg-muted">
                  <TableRow>
                    <TableHead scope="col" className="w-32">Waktu</TableHead>
                    <TableHead scope="col" className="w-32">Oleh</TableHead>
                    <TableHead scope="col" className="w-36">Perubahan</TableHead>
                    <TableHead scope="col">Nilai lama</TableHead>
                    <TableHead scope="col">Nilai baru</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.slice(awal, awal + ukuran).map((r) => {
                    const [tanggal, jam] = formatWaktuWIB(r.waktu).split(", ");
                    const isi = r.perubahan.length
                      ? r.perubahan
                      : [{ perubahan: r.aksi, lama: "—", baru: "—" }];
                    return (
                      <TableRow key={r.id}>
                        <TableCell className="align-top">
                          <span>{tanggal}</span>
                          {jam && <span className="block text-xs text-muted-foreground">{jam}</span>}
                        </TableCell>
                        <TableCell className="align-top">
                          <span>{r.pelaku}</span>
                          {r.pelaku_peran && (
                            <span className="block text-xs text-muted-foreground">{r.pelaku_peran}</span>
                          )}
                        </TableCell>
                        {(["perubahan", "lama", "baru"] as const).map((kolom) => (
                          <TableCell key={kolom} className="align-top">
                            {isi.map((p, i) => (
                              <TeksSel key={i} bukaSaatDiketuk className="block max-w-full">
                                {p[kolom]}
                              </TeksSel>
                            ))}
                          </TableCell>
                        ))}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            <Pagination
              totalBaris={data.length}
              halaman={kini}
              jumlah={jumlah}
              ukuran={ukuran}
              pilihanUkuran={ukuranPilihan}
              setHalaman={setHalaman}
              setUkuran={(n) => {
                setUkuran(n);
                setHalaman(1);
              }}
            />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Belum ada perubahan yang tercatat.</p>
        )}
      </div>
    </Card>
  );
}

