"use client";

import { useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";

export function DialogTolakAbsen({ judul, deskripsi, panjangAwal = "", tutup, simpan }: {
  judul: string; deskripsi: string; panjangAwal?: string; tutup: () => void; simpan: (alasan: string) => Promise<void>;
}) {
  const [alasan, setAlasan] = useState(panjangAwal);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={false}>
      <DialogHeader className="border-b pb-4 text-left">
        <DialogTitle>{judul}</DialogTitle>
        <DialogDescription>{deskripsi}</DialogDescription>
      </DialogHeader>
      <label className="grid gap-2 text-sm font-medium">Alasan (wajib)
        <Textarea required maxLength={320} value={alasan} disabled={sibuk} onChange={(e) => setAlasan(e.target.value)} />
        <span className="text-xs text-muted-foreground">Minimal 3 karakter.</span>
      </label>
      {galat && <PesanInduk gagal>{galat}</PesanInduk>}
      <DialogFooter className="border-t pt-4 max-sm:grid max-sm:grid-cols-2">
        <Button type="button" variant="outline" disabled={sibuk} onClick={tutup}>Batal</Button>
        <TombolAksi aksi="batal" utama disabled={sibuk || alasan.trim().length < 3} onClick={async () => {
          setSibuk(true);
          setGalat("");
          try { await simpan(alasan.trim()); }
          catch (e) { setGalat(e instanceof Error ? e.message : "Putusan belum bisa disimpan."); }
          finally { setSibuk(false); }
        }}>Tolak absen</TombolAksi>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
