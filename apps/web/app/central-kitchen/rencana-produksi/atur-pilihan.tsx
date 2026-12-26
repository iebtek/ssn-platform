import Link from "next/link";
import { useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { KotakCari } from "../_bersama/kotak-cari";
import { tabelLatar } from "./tampilan";
import { CentangHP, TabelGeser } from "../_bersama/tabel-geser";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../_bersama/tabel-dasar";

type Opsi<Id extends string> = { id: Id; nama: string; rincian: string; terkunci?: boolean };

export function AturPilihan<Id extends string>({
  judul, deskripsi, namaPilihan, kolomRincian, opsi, dipilih, ubah, batal, terapkan,
}: {
  judul: string; deskripsi: string; namaPilihan: string; kolomRincian: string;
  opsi: Opsi<Id>[]; dipilih: Id[] | undefined;
  ubah: (nilai: Id[]) => void; batal: () => void; terapkan: (nilai: Id[]) => void;
}) {
  const [cari, setCari] = useState("");
  const pilihan = dipilih ?? [];
  const hasil = opsi.filter((o) => o.nama.toLowerCase().includes(cari.trim().toLowerCase()))
    .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  const tersedia = hasil.filter((o) => !o.terkunci).map((o) => o.id);
  const semua = tersedia.length > 0 && tersedia.every((id) => pilihan.includes(id));

  function tutup() {
    setCari("");
    batal();
  }

  return <Dialog open={dipilih !== undefined} onOpenChange={(open) => { if (!open) tutup(); }}>
    <DialogContent className="min-w-0 sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle>{judul}</DialogTitle>
        <DialogDescription>{deskripsi}</DialogDescription>
      </DialogHeader>
      <div className="flex flex-wrap items-center gap-2">
        <KotakCari aria-label={"Cari " + namaPilihan} placeholder="Cari nama" className="w-44 sm:w-56"
          value={cari} onChange={(e) => setCari(e.target.value)} />
      </div>
      <TabelGeser pemilih><div className={"min-w-0 overflow-hidden rounded-lg border [&>[data-slot=table-container]]:max-h-[40dvh] " + tabelLatar}>
        <Table aria-label={"Pilih " + namaPilihan}>
          <TableHeader className="sticky top-0 z-10 bg-muted">
            <TableRow>
              <TableHead className="w-12">
                <CentangHP><input aria-label="Pilih semua hasil" type="checkbox" checked={semua} disabled={!tersedia.length}
                  ref={(el) => { if (el) el.indeterminate = !semua && tersedia.some((id) => pilihan.includes(id)); }}
                  onChange={(e) => ubah(e.target.checked
                    ? [...new Set([...pilihan, ...tersedia])]
                    : pilihan.filter((id) => !tersedia.includes(id)))} /></CentangHP>
              </TableHead>
              <TableHead>Nama</TableHead>
              <TableHead>{kolomRincian}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="bg-background">
            {hasil.map((o) => <TableRow key={o.id}>
              <TableCell>
                <CentangHP><input aria-label={o.nama} type="checkbox" checked={pilihan.includes(o.id)} disabled={o.terkunci}
                  onChange={(e) => ubah(e.target.checked ? [...pilihan, o.id] : pilihan.filter((id) => id !== o.id))} /></CentangHP>
              </TableCell>
              <TableCell>{o.nama}</TableCell>
              <TableCell>{o.rincian}</TableCell>
            </TableRow>)}
            {!hasil.length && <TableRow><TableCell colSpan={3} className="whitespace-normal">{namaPilihan === "produk" ? <div className="space-y-1 py-2">
              <p>Hanya produk dengan resep Aktif yang bisa direncanakan.</p>
              <Link href="/central-kitchen/acuan-produksi/" className="font-medium text-primary underline underline-offset-4">Buka Acuan Produksi</Link>
            </div> : "Tidak ada hasil."}</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div></TabelGeser>
      <p>{pilihan.length} dipilih</p>
      <DialogFooter>
        <Button variant="outline" onClick={tutup}>Batal</Button>
        <Button onClick={() => { setCari(""); terapkan(pilihan); }}>Terapkan</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
