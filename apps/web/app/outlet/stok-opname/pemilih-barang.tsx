import { useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { Input } from "../../gaya/b/_ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { CentangTabel } from "../../central-kitchen/_bersama/tabel-pilihan";
import { CentangHP, TabelGeser } from "../../central-kitchen/_bersama/tabel-geser";
import type { OpsiOpname } from "./data";

export function PemilihBarang({ katalog, nilai, tutup, terapkan }: {
  katalog: OpsiOpname[]; nilai: string[]; tutup: () => void; terapkan: (ids: string[]) => void;
}) {
  const [cari,setCari] = useState("");
  const [ids,setIds] = useState(nilai);
  const kata = cari.trim().toLocaleLowerCase("id");
  const hasil = katalog.filter((b) => [b.nama,b.sku].some((s) => s.toLocaleLowerCase("id").includes(kata)));

  return <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Atur Barang</DialogTitle>
        <DialogDescription>Pilih barang yang akan dihitung di outlet ini.</DialogDescription>
      </DialogHeader>
      <Input type="search" aria-label="Cari barang" placeholder="Cari nama atau SKU…" value={cari}
        onChange={(e) => setCari(e.target.value)} />
      <TabelGeser pemilih>
        <Table aria-label="Pilihan barang" className="w-full">
          <TableHeader><TableRow><TableHead>Barang</TableHead><TableHead>Pilih</TableHead></TableRow></TableHeader>
          <TableBody>
            {hasil.map((b) => <TableRow key={b.id}>
              <TableCell><TeksSel bukaSaatDiketuk>{b.nama}</TeksSel></TableCell>
              <TableCell><CentangHP><CentangTabel label={"Pilih " + b.nama} terpilih={ids.includes(b.id)}
                ubah={(pilih) => setIds((lama) => pilih ? [...lama,b.id] : lama.filter((id) => id !== b.id))} /></CentangHP></TableCell>
            </TableRow>)}
            {!hasil.length && <TableRow><TableCell colSpan={2}>Barang tidak ditemukan.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </TabelGeser>
      <DialogFooter>
        <Button variant="outline" onClick={tutup}>Batal</Button>
        <Button onClick={() => terapkan(ids)}>Terapkan</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
