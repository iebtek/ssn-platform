"use client";

import Link from "next/link";
import { Megaphone } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@ssn/ui/components/dialog";
import { Card } from "../gaya/b/_ui/card";
import { useMuatDaftar } from "../central-kitchen/_bersama/muat";
import { daftarPengumuman, waktu, type Pengumuman } from "./komunikasi-data";

export const alamatPengumuman = (id: string) => "/outlet/pengumuman/?id=" + encodeURIComponent(id);
const pemicu = (p: Pengumuman) => p.id + ":" + (p.diingatkan ?? p.dikirim);

export function PengingatWajib({ membaca }: { membaca: boolean }) {
  const { data, segarkan } = useMuatDaftar(daftarPengumuman);
  const [tunda, aturTunda] = useState<string[]>([]);
  const segar = useEffectEvent(segarkan);
  useEffect(() => {
    if (!membaca) segar();
    const fokus = () => segar();
    window.addEventListener("focus", fokus);
    return () => { window.removeEventListener("focus", fokus); };
  }, [membaca]);
  const belum = (data ?? []).filter((p) => p.wajib && !p.dikonfirmasi);
  const berikut = belum.find((p) => !tunda.includes(pemicu(p)));
  if (!berikut || membaca) return null;
  const nanti = () => aturTunda((lama) => [...lama, pemicu(berikut)]);
  return (
    <Dialog open onOpenChange={(buka) => { if (!buka) nanti(); }}>
      <DialogContent>
        <p className="w-fit rounded-full bg-warning px-2 py-1 text-xs text-warning-foreground">
          Wajib dibaca · {belum.indexOf(berikut) + 1} dari {belum.length}
        </p>
        <DialogTitle>{berikut.judul}</DialogTitle>
        <DialogDescription>{waktu(berikut.dikirim)} · Batas konfirmasi {berikut.batas}</DialogDescription>
        <Card className="bg-sidebar p-4"><p className="line-clamp-3 whitespace-pre-wrap">{berikut.isi}</p></Card>
        <DialogFooter>
          <Button variant="outline" onClick={nanti}>Nanti</Button>
          <Button asChild><Link onClick={nanti} href={alamatPengumuman(berikut.id)}>Baca sekarang</Link></Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function PengumumanBeranda() {
  const { data } = useMuatDaftar(daftarPengumuman);
  const wajib = data?.find((p) => p.wajib);
  return wajib && <Card className="flex-row items-center gap-3 bg-sidebar p-4">
    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-action-primary">
      <Megaphone aria-hidden className="size-4" />
    </span>
    <div className="min-w-0 flex-1">
      <p className="wrap-anywhere text-sm font-semibold">{wajib.judul}</p>
      <p className="text-xs text-muted-foreground">HRD · Wajib dikonfirmasi</p>
    </div>
    <Button asChild variant="outline" size="sm">
      <Link href={alamatPengumuman(wajib.id)}>Baca</Link>
    </Button>
  </Card>;
}
