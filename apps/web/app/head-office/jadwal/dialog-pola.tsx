"use client";

import { useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@ssn/ui/components/dialog";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { TabelCK } from "../../central-kitchen/_bersama/tabel";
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
  const [halaman, aturHalaman] = useState(1);
  const contoh = CONTOH_POLA[Number(ukuran)];
  const hasil = pakaiPolaJadwal(anggota, contoh);
  return <Dialog open={buka} onOpenChange={aturBuka}>
    <DialogTrigger asChild>
      <Button type="button" variant="outline" disabled={sibuk || !anggota.length}>Pakai pola contoh</Button>
    </DialogTrigger>
    <DialogContent className="max-h-[85dvh] min-w-0 grid-cols-1 overflow-y-auto sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle>Pakai pola contoh</DialogTitle>
        <DialogDescription>Pilih jumlah orang. Pola disalin sesuai jabatan. Urutan nama dipakai untuk memilih pola Crew.</DialogDescription>
      </DialogHeader>
      <ToggleGroup type="single" variant="outline" value={ukuran} onValueChange={(nilai) => { if (nilai) aturUkuran(nilai); }}
        aria-label="Jumlah orang pada pola">
        {Object.keys(CONTOH_POLA).map((n) => <ToggleGroupItem key={n} value={n} aria-label={n + " orang"}>{n}</ToggleGroupItem>)}
      </ToggleGroup>
      <TabelCK judul="Pratinjau pola contoh" kolom={["Jabatan", ...HARI_JADWAL]}
        toolbar={null} page={halaman} setPage={aturHalaman}
        rows={contoh.map(([peran, pola], index) => ({ id: String(index), sel: [
          peran, ...[...pola].map((hari, indeks) => <TandaHari key={HARI_JADWAL[indeks]} nilai={hari} />),
        ] }))} />
      <PesanInduk menunggu>Pastikan Berlaku mulai sudah dipilih. Setelah menerapkan pola, periksa perubahan dan isi Alasan sebelum menyimpan versi.</PesanInduk>
      <DialogFooter>
        <Button variant="outline" onClick={() => aturBuka(false)}>Batal</Button>
        <TombolAksi aksi="simpan" utama onClick={() => { pakai(hasil); aturBuka(false); }}>Pakai pola {ukuran} orang</TombolAksi>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
