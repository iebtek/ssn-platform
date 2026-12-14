"use client";

import { useEffect, useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Status } from "../../central-kitchen/_bersama/status";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { bukaFotoMaintenance, type FotoMaintenance } from "./data";
import type { StatusMaintenance } from "@ssn/domain";

const varian = {
  "Perlu validasi": "Menunggu", "Belum dikerjakan": "Belum dicatat", Ditangani: "Diproses",
  "Perlu verifikasi": "Menunggu", "Belum sesuai": "Lewat 5 hari", Terverifikasi: "Selesai",
  Selesai: "Selesai", "Belum selesai": "Menunggu", Dikecualikan: "Void",
} as const;

export function StatusLaporan({ status }: { status: StatusMaintenance }) {
  return <Status nilai={status} varian={varian[status]} />;
}

function PratinjauFoto({ file }: { file: File }) {
  const [sumber, setSumber] = useState("");
  useEffect(() => {
    const url = URL.createObjectURL(file);
    let aktif = true;
    const pratinjau = new Image();
    pratinjau.src = url;
    void pratinjau.decode().then(() => { if (aktif) setSumber(url); }, () => {});
    return () => {
      aktif = false;
      URL.revokeObjectURL(url);
    };
  }, [file]);
  // eslint-disable-next-line @next/next/no-img-element
  return sumber ? <img src={sumber} alt="" className="size-10 shrink-0 rounded-md object-cover" /> : null;
}

export function PilihFotoMaintenance({ files, ubah, maks, disabled }: {
  files: File[]; ubah: (f: File[]) => void; maks: number; disabled?: boolean;
}) {
  const [galat, setGalat] = useState("");
  return <div className="space-y-2">
    {maks > 0 && <label className="inline-flex cursor-pointer items-center rounded-md border bg-background px-2 py-1 focus-within:ring-2 focus-within:ring-ring">
      <span>Tambah foto</span>
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          const baru = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (baru.length + files.length > maks || baru.some((f) => !["image/jpeg", "image/png", "image/webp"].includes(f.type))) {
            setGalat("Pilih JPG, PNG, atau WebP sesuai batas jumlah foto.");
            return;
          }
          setGalat("");
          ubah([...files, ...baru]);
        }} />
    </label>}
    {galat && <PesanInduk gagal>{galat}</PesanInduk>}
    {files.map((file, i) => <div key={file.name + i} className="flex items-center gap-2">
      <PratinjauFoto file={file} />
      <span className="min-w-0 flex-1 truncate text-sm" title={file.name}>{file.name}</span>
      <Button type="button" size="icon-sm" variant="ghost" aria-label={"Lepas foto " + (i + 1)} disabled={disabled}
        onClick={() => ubah(files.filter((_, indeks) => indeks !== i))}><ikonAksi.hapus aria-hidden /></Button>
    </div>)}
  </div>;
}

function FotoKecil({ jalur, label, buka }: { jalur: string; label: string; buka: (url: string) => void }) {
  const [sumber, setSumber] = useState("");
  const [galat, setGalat] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  useEffect(() => {
    let aktif = true;
    void bukaFotoMaintenance(jalur).then((url) => { if (aktif) setSumber(url); }, () => {});
    return () => { aktif = false; };
  }, [jalur]);
  return <div className="grid gap-1">
    <Button type="button" variant="outline" size={sumber ? "default" : "sm"}
      className={sumber ? "h-20 w-30 overflow-hidden p-0" : undefined} disabled={sibuk} aria-label={label} onClick={async () => {
        setGalat(false); setSibuk(true);
        try { buka(await bukaFotoMaintenance(jalur)); }
        catch { setGalat(true); }
        finally { setSibuk(false); }
      }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {sumber ? <img src={sumber} alt="" className="size-full object-cover" /> : <><ikonAksi.lihat aria-hidden />{label}</>}
    </Button>
    {galat && <PesanInduk gagal>Foto belum bisa dibuka. Coba lagi.</PesanInduk>}
  </div>;
}

export function FotoLaporan({ foto, judul }: { foto: FotoMaintenance[]; judul: string }) {
  const [url, setUrl] = useState("");
  if (!foto.length) return null;
  return <section className="space-y-2" aria-label={judul}>
    <h2 className="font-semibold">{judul}</h2>
    <div className="flex flex-wrap gap-2">{foto.map(({ jalur }, i) =>
      <FotoKecil key={jalur} jalur={jalur} label={"Foto " + (i + 1)} buka={setUrl} />)}</div>
    <Dialog open={!!url} onOpenChange={(buka) => { if (!buka) setUrl(""); }}>
      <DialogContent><DialogHeader><DialogTitle>{judul}</DialogTitle></DialogHeader>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url || undefined} alt={judul} className="max-h-[65dvh] w-full object-contain" />
      </DialogContent>
    </Dialog>
  </section>;
}
