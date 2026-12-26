"use client";

import { useRef, useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { Status } from "../../central-kitchen/_bersama/status";
import { labelStatusFoto, type FotoAbsen } from "./data";
import { isiKeputusan, kakiKeputusan, kepalaKeputusan, wadahKeputusan } from "../../central-kitchen/_bersama/dialog-keputusan";

export function DialogTolakAbsen({ judul, deskripsi, status, panjangAwal = "", tutup, simpan }: {
  judul: string; deskripsi: string; status?: FotoAbsen["status"]; panjangAwal?: string; tutup: () => void; simpan: (alasan: string) => Promise<void>;
}) {
  const [alasan, setAlasan] = useState(panjangAwal);
  const [sibuk, setSibuk] = useState(false);
  const proses = useRef(false);
  const [galat, setGalat] = useState("");
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={!sibuk} className={wadahKeputusan}>
      <DialogHeader className={status ? kepalaKeputusan : "border-b pb-4 text-left"}>
        <DialogTitle>{judul}</DialogTitle>
        {status && <Status nilai={labelStatusFoto[status]} />}
        <DialogDescription className={status ? "basis-full" : undefined}>{deskripsi}</DialogDescription>
      </DialogHeader>
      <div className={isiKeputusan}>
        <label className="grid gap-2 text-sm font-medium">Alasan (wajib)
          <Textarea placeholder="Contoh: Jelaskan alasan penolakan foto…" required maxLength={320} value={alasan} disabled={sibuk} onChange={(e) => setAlasan(e.target.value)} />
          <span className="text-xs text-muted-foreground">Minimal 3 karakter.</span>
        </label>
        {galat && <PesanInduk gagal>{galat}</PesanInduk>}
      </div>
      <DialogFooter className={kakiKeputusan}>
        <Button type="button" variant="outline" disabled={sibuk} onClick={tutup}>Batal</Button>
        <TombolAksi aksi="batal" utama disabled={sibuk || alasan.trim().length < 3} onClick={async () => {
          if (proses.current || alasan.trim().length < 3) return;
          proses.current = true;
          setSibuk(true);
          setGalat("");
          try { await simpan(alasan.trim()); }
          catch (e) { setGalat(e instanceof Error ? e.message : "Putusan belum bisa disimpan."); }
          finally { proses.current = false; setSibuk(false); }
        }}>Tolak absen</TombolAksi>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
