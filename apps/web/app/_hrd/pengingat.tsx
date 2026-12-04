"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@ssn/ui/components/dialog";
import { Card } from "../gaya/b/_ui/card";
import { useMuatDaftar } from "../central-kitchen/_bersama/muat";
import { daftarPengumuman, waktu, type Pengumuman } from "./komunikasi-data";

export const alamatPengumuman = (id: string) => "/outlet/pengumuman/?id=" + encodeURIComponent(id);
const pemicu = (p: Pengumuman) => p.id + ":" + (p.diingatkan ?? p.dikirim);

export function PengumumanBeranda() {
  const { data, segarkan } = useMuatDaftar(daftarPengumuman);
  const [tunda, aturTunda] = useState<string[]>([]);
  useEffect(() => {
    const fokus = () => segarkan();
    window.addEventListener("focus", fokus);
    return () => { window.removeEventListener("focus", fokus); };
  }, [segarkan]);
  const wajib = data?.find((p) => p.wajib);
  const belum = (data ?? []).filter((p) => p.wajib && !p.dikonfirmasi);
  const berikut = belum.find((p) => !tunda.includes(pemicu(p)));
  return <>
    {wajib && <Card className="bg-sidebar p-4">
      <Link className="font-semibold underline" href={alamatPengumuman(wajib.id)}>Pengumuman wajib · {wajib.judul}</Link>
    </Card>}
    {berikut && <Dialog open onOpenChange={(buka) => { if (!buka) aturTunda((lama) => [...lama,pemicu(berikut)]); }}>
      <DialogContent>
        <p className="w-fit rounded-full bg-warning px-2 py-1 text-xs text-warning-foreground">
          Wajib dibaca · {belum.indexOf(berikut) + 1} dari {belum.length}
        </p>
        <DialogTitle>{berikut.judul}</DialogTitle>
        <DialogDescription>{waktu(berikut.dikirim)} · Batas konfirmasi {berikut.batas}</DialogDescription>
        <Card className="bg-sidebar p-4"><p className="line-clamp-3 whitespace-pre-wrap">{berikut.isi}</p></Card>
        <DialogFooter>
          <Button variant="outline" onClick={() => aturTunda((lama) => [...lama,pemicu(berikut)])}>Nanti</Button>
          <Button asChild><Link href={alamatPengumuman(berikut.id)}>Baca sekarang</Link></Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>}
  </>;
}
