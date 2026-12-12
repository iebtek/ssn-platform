"use client";

import { useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@ssn/ui/components/dialog";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../central-kitchen/_bersama/tabel-dasar";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import type { AnggotaJadwal } from "../../../../../packages/domain/src/hrd/jadwal";
import { HARI_JADWAL } from "../../../../../packages/domain/src/hrd/kebutuhan-jadwal";
import { CONTOH_POLA, pakaiPolaJadwal } from "../../../../../packages/domain/src/hrd/pola-jadwal";
import { TandaHari } from "./tabel-pola";

export function DialogPolaJadwal({ anggota, pakai, sibuk }: {
  anggota: AnggotaJadwal[];
  pakai: (baru: AnggotaJadwal[]) => void;
  sibuk: boolean;
}) {
  const [buka, aturBuka] = useState(false);
  const [ukuran, aturUkuran] = useState("7");
  const contoh = CONTOH_POLA[Number(ukuran)];
  const hasil = pakaiPolaJadwal(anggota, contoh);
  return <Dialog open={buka} onOpenChange={aturBuka}>
    <DialogTrigger asChild>
      <Button type="button" variant="outline" disabled={sibuk || !anggota.length}>Pakai pola contoh</Button>
    </DialogTrigger>
    <DialogContent className="max-h-[85dvh] min-w-0 overflow-y-auto sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle>Pakai pola contoh</DialogTitle>
        <DialogDescription>Pilih jumlah orang. Pola disalin sesuai jabatan. Urutan nama dipakai untuk memilih pola Crew.</DialogDescription>
      </DialogHeader>
      <ToggleGroup type="single" variant="outline" value={ukuran} onValueChange={(nilai) => { if (nilai) aturUkuran(nilai); }}
        aria-label="Jumlah orang pada pola">
        {Object.keys(CONTOH_POLA).map((n) => <ToggleGroupItem key={n} value={n} aria-label={n + " orang"}>{n}</ToggleGroupItem>)}
      </ToggleGroup>
      <div className="min-w-0 overflow-hidden rounded-lg border">
        <Table aria-label="Pratinjau pola contoh">
          <TableHeader className="bg-muted"><TableRow>
            <TableHead scope="col" className="sticky left-0 bg-muted">Jabatan</TableHead>
            {HARI_JADWAL.map((hari) => <TableHead key={hari} scope="col" className="text-center">{hari}</TableHead>)}
          </TableRow></TableHeader>
          <TableBody>{contoh.map(([peran, pola], i) => <TableRow key={i}>
            <TableCell className="sticky left-0 bg-background">{peran}</TableCell>
            {[...pola].map((hari, indeks) => <TableCell key={indeks} className="text-center"><TandaHari nilai={hari} /></TableCell>)}
          </TableRow>)}</TableBody>
        </Table>
      </div>
      <PesanInduk menunggu>Periksa kotak yang berubah dan isi Berlaku mulai serta Alasan sebelum menyimpan versi.</PesanInduk>
      <DialogFooter>
        <Button variant="outline" onClick={() => aturBuka(false)}>Batal</Button>
        <TombolAksi aksi="simpan" utama onClick={() => { pakai(hasil); aturBuka(false); }}>Pakai pola {ukuran} orang</TombolAksi>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
