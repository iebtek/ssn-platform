"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./tabel-dasar";
import { KotakCari } from "./kotak-cari";

export type BarisPopupPilih<T> = { id: string; teksCari: string; isi: T };

export function PopupPilihBarang<T>({
  buka,
  ubahBuka,
  judul = "Atur Barang",
  deskripsi = "Pilih barang yang akan ditambahkan.",
  baris,
  terpilih,
  ubahTerpilih,
  kolom,
  render,
}: {
  buka: boolean;
  ubahBuka: (buka: boolean) => void;
  judul?: string;
  deskripsi?: string;
  baris: BarisPopupPilih<T>[];
  terpilih: string[];
  ubahTerpilih: (ids: string[]) => void;
  kolom: ReactNode[];
  render: (baris: BarisPopupPilih<T>, pilih: boolean, ubah: (pilih: boolean) => void) => ReactNode;
}) {
  const [cari, setCari] = useState("");
  const hasil = baris.filter((baris) => baris.teksCari.toLocaleLowerCase().includes(cari.toLocaleLowerCase()));
  return (
    <Dialog open={buka} onOpenChange={ubahBuka}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] min-w-0 grid-rows-[auto_auto_minmax(0,1fr)_auto] sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{judul}</DialogTitle>
          <DialogDescription>{deskripsi}</DialogDescription>
        </DialogHeader>
        <KotakCari aria-label={`Cari ${judul.toLowerCase()}`} placeholder="Cari nama atau SKU" value={cari} onChange={(e) => setCari(e.target.value)} />
        <div className="min-h-0 overflow-auto rounded-lg border">
          <Table aria-label={judul}>
            <TableHeader className="bg-muted"><TableRow>{kolom.map((kolom, i) => <TableHead key={i}>{kolom}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {hasil.map((baris) => render(baris, terpilih.includes(baris.id), (pilih) =>
                ubahTerpilih(pilih ? [...terpilih, baris.id] : terpilih.filter((id) => id !== baris.id))))}
              {!hasil.length && <TableRow><TableCell colSpan={kolom.length}>Tidak ada hasil</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
        <DialogFooter className="flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => ubahBuka(false)}>Batal</Button>
          <Button type="button" onClick={() => ubahBuka(false)}>Terapkan ({terpilih.length})</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
