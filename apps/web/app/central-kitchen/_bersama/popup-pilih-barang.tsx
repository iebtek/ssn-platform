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
  saringanKategori,
  pagination,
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
  saringanKategori?: ReactNode;
  pagination?: ReactNode;
}) {
  const [cari, setCari] = useState("");
  const [draf, setDraf] = useState(terpilih);
  const [bukaLalu, setBukaLalu] = useState(buka);
  if (buka !== bukaLalu) {
    setBukaLalu(buka);
    if (buka) {
      setCari("");
      setDraf(terpilih);
    }
  }
  function tutup(next: boolean) {
    if (next) setDraf(terpilih);
    if (!next) {
      setCari("");
      setDraf(terpilih);
    }
    ubahBuka(next);
  }
  const hasil = baris.filter((baris) => baris.teksCari.toLocaleLowerCase().includes(cari.toLocaleLowerCase()));
  return (
    <Dialog open={buka} onOpenChange={tutup}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] min-w-0 flex-col sm:max-w-3xl">
        <DialogHeader className="shrink-0">
          <DialogTitle>{judul}</DialogTitle>
          <DialogDescription>{deskripsi}</DialogDescription>
        </DialogHeader>
        <div className="shrink-0">
          <KotakCari aria-label={`Cari ${judul.toLowerCase()}`} placeholder="Cari nama atau SKU" value={cari} onChange={(e) => setCari(e.target.value)} />
        </div>
        {saringanKategori && <div className="shrink-0">{saringanKategori}</div>}
        <div className="min-h-0 flex-1 overflow-auto rounded-lg border">
          <Table aria-label={judul}>
            <TableHeader className="bg-muted"><TableRow>{kolom.map((kolom, i) => <TableHead key={i}>{kolom}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {hasil.map((baris) => render(baris, draf.includes(baris.id), (pilih) =>
                setDraf((lama) => pilih ? (lama.includes(baris.id) ? lama : [...lama, baris.id]) : lama.filter((id) => id !== baris.id))))}
              {!hasil.length && <TableRow><TableCell colSpan={kolom.length}>Tidak ada hasil</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
        {pagination && <div className="shrink-0">{pagination}</div>}
        <DialogFooter className="shrink-0 flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => tutup(false)}>Batal</Button>
          <Button type="button" onClick={() => { ubahTerpilih(draf); tutup(false); }}>Terapkan ({draf.length})</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
