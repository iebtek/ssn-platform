"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CircleCheck, Clock, TriangleAlert } from "lucide-react";
import { Button } from "../../gaya/b/_ui/button";
import { Badge } from "../../gaya/b/_ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../../gaya/b/_ui/card";
import { Empty, EmptyDescription, EmptyHeader } from "../../gaya/b/_ui/empty";

export const gridAngka = "*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-3 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs md:grid-cols-2 lg:grid-cols-4 lg:gap-4";
export const gridDaftar = "grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-7 lg:gap-4";

// Campuran merah yang juga dipakai Status fase 1 pada tema terang dan gelap.
export const teksMerah = "text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]";

const warna = {
  kuning: "bg-warning text-warning-foreground",
  hijau: "bg-success text-success-foreground",
  merah: "bg-destructive/10 " + teksMerah,
};

export function Lencana({ jenis, children }: { jenis: "sudah" | "peringatan" | "jam"; children: ReactNode }) {
  const Ikon = jenis === "sudah" ? CircleCheck : jenis === "jam" ? Clock : TriangleAlert;
  return <Badge className={jenis === "sudah" ? warna.hijau : warna.kuning}><Ikon aria-hidden="true" />{children}</Badge>;
}

export function Angka({ judul, nilai, unit, badge, baris1, baris2, bungkusCatatan = false, tampilanOpname = false }: {
  judul: string; nilai: ReactNode; unit?: string; badge: ReactNode; baris1: string; baris2: string;
  bungkusCatatan?: boolean; tampilanOpname?: boolean;
}) {
  const bungkus = bungkusCatatan || tampilanOpname;
  return (
    <Card className="min-w-0 shadow-xs" data-kartu-angka>
      <CardHeader className={"min-h-19 min-w-0" + (tampilanOpname ? " gap-y-3" : "")}>
        <CardDescription className="min-w-0 truncate" title={judul}>{judul}</CardDescription>
        <CardTitle className="col-span-full row-start-2 truncate text-3xl leading-tight font-semibold tabular-nums">
          {nilai}{unit && <small className="ml-1.5 text-sm font-medium text-muted-foreground">{unit}</small>}
        </CardTitle>
        <CardAction className="row-span-1">{badge}</CardAction>
      </CardHeader>
      <CardFooter className={"mt-auto h-19 flex-col items-stretch justify-center"
        + (tampilanOpname ? " py-3 text-[13px] leading-[1.45]" : " text-sm" + (bungkusCatatan ? " gap-1 py-0.5 leading-4" : " gap-1.5"))} data-kaki>
        <p className={bungkus ? "wrap-anywhere font-medium" : "truncate font-medium"} title={baris1}>{baris1}</p>
        <p className={bungkus ? "wrap-anywhere text-muted-foreground" : "truncate text-muted-foreground"} title={baris2}>{baris2}</p>
      </CardFooter>
    </Card>
  );
}

export type Baris = {
  id: string; nama: string; catatan: ReactNode; nilai: ReactNode; warna?: keyof typeof warna;
  href?: string; inisial?: string;
};
export type Grup = { judul?: string; baris: Baris[] };
type Tautan = [label: string, jalan: string];

export function Kaki({ tautan, jumlah, bergulir }: { tautan: Tautan[]; jumlah?: number | string; bergulir?: boolean }) {
  return (
    <CardFooter className="mt-auto flex-wrap justify-between gap-x-3 gap-y-1.5 py-3" data-kaki>
      {tautan.map(([label, href]) => {
        const jalurPenuh = href.startsWith("/");
        return <Link key={href} href={jalurPenuh ? href : "/central-kitchen/" + href + "/"}
          className={"text-sm font-medium hover:underline " + (jalurPenuh ? "text-action-primary" : teksMerah)}>
          {label} <span aria-hidden={jalurPenuh || undefined}>→</span>
        </Link>;
      })}
      {jumlah !== undefined && <p className="text-xs text-muted-foreground">{typeof jumlah === "number" ? jumlah + " item" : jumlah}
        {bergulir && " · gulir untuk melihat semua"}
      </p>}
    </CardFooter>
  );
}

export function Kosong({ children }: { children: ReactNode }) {
  return <Empty><EmptyHeader><EmptyDescription>{children}</EmptyDescription></EmptyHeader></Empty>;
}

export type CobaDataBeranda = { galat: boolean; coba: () => void };

export function DataBelumSiap({ galat, coba }: CobaDataBeranda) {
  return (
    <Empty className="gap-2 p-3">
      <EmptyDescription>{galat ? "Data Beranda belum bisa dimuat." : "Memuat data Beranda…"}</EmptyDescription>
      {galat && <Button variant="outline" size="sm" onClick={coba}>Coba lagi</Button>}
    </Empty>
  );
}

export function KartuDataBelumSiap({ judul, status, className }: {
  judul: string; status: CobaDataBeranda; className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader><CardTitle>{judul}</CardTitle></CardHeader>
      <CardContent><DataBelumSiap {...status} /></CardContent>
    </Card>
  );
}

export function Daftar({ judul, catatan, grup, tautan, lebar, tambahan, jumlahTeks, isiUtuh = false }: {
  judul: string; catatan: string; grup: Grup[]; tautan: Tautan[]; lebar: "luas" | "sempit"; tambahan?: ReactNode;
  jumlahTeks?: string; isiUtuh?: boolean;
}) {
  const daftar = grup.filter(({ baris }) => baris.length > 0);
  const jumlah = daftar.reduce((sum, { baris }) => sum + baris.length, 0);
  const gulir = useRef<HTMLDivElement>(null);
  const ukur = useRef<HTMLDivElement>(null);
  const [bergulir, setBergulir] = useState(false);
  const [ujung, setUjung] = useState(false);
  useEffect(() => {
    const area = gulir.current;
    if (!area || !ukur.current) return;
    const awasi = new ResizeObserver(() => {
      setBergulir(area.scrollHeight > area.clientHeight);
      setUjung(area.scrollTop + area.clientHeight >= area.scrollHeight - 1);
    });
    awasi.observe(area);
    awasi.observe(ukur.current);
    return () => awasi.disconnect();
  }, [jumlah]);
  return (
    <Card className={"min-w-0 " + (lebar === "luas" ? "lg:col-span-4" : "lg:col-span-3")} data-kartu-daftar>
      <CardHeader><CardTitle><h2>{judul}</h2></CardTitle><CardDescription>{catatan}</CardDescription></CardHeader>
      <CardContent>
        {jumlah === 0 ? !tambahan && <Kosong>Belum ada data.</Kosong> : (
          <div className="relative">
            <div ref={gulir} className="max-h-51 overflow-y-auto overscroll-contain lg:max-h-65" role="region" aria-label={"Daftar " + judul} tabIndex={0}
              onScroll={({ currentTarget: e }) => setUjung(e.scrollTop + e.clientHeight >= e.scrollHeight - 1)}>
              <div ref={ukur}>{daftar.map(({ judul: sub, baris }) => <div key={sub ?? ""}>
                {sub && <p className="mt-4 mb-3 border-t pt-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{sub}</p>}
                <ul className="space-y-5">
                  {baris.map((b) => (
                    <li key={b.id} className={isiUtuh
                      ? "grid min-h-9 min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3.5 gap-y-1 xl:grid-cols-[auto_minmax(0,1fr)_auto]"
                      : "flex min-h-9 min-w-0 items-center gap-3.5"}>
                      <span aria-hidden="true" className={"flex size-9 shrink-0 items-center justify-center rounded-full text-sm " + (b.warna ? warna[b.warna] : "bg-muted")}>
                        {b.inisial ?? b.nama.split(/\s+|-/).slice(0, 2).map((kata) => kata[0]).join("").toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        {b.href ? <Link href={b.href} className={"block text-sm leading-tight font-medium text-action-primary hover:underline " +
                          (isiUtuh ? "wrap-anywhere" : "truncate")} title={isiUtuh ? undefined : b.nama}>{b.nama}</Link> : <p className="truncate text-sm leading-none font-medium" title={b.nama}>{b.nama}</p>}
                        <p className={"text-xs text-muted-foreground " + (isiUtuh ? "wrap-anywhere" : "truncate")}
                          title={!isiUtuh && typeof b.catatan === "string" ? b.catatan : undefined}>{b.catatan}</p>
                      </div>
                      <div className={isiUtuh
                        ? "col-start-2 min-w-0 wrap-anywhere text-sm font-medium tabular-nums xl:col-start-3 xl:row-start-1 xl:max-w-40 xl:text-right [&>span]:whitespace-normal"
                        : "flex shrink-0 flex-col items-end gap-1 text-right text-sm font-medium tabular-nums"}>{b.nilai}</div>
                    </li>
                  ))}
                </ul>
              </div>)}</div>
            </div>
            {bergulir && !ujung && <div aria-hidden="true" data-pudar className="pointer-events-none absolute inset-x-0 bottom-0 h-7 bg-linear-to-t from-card" />}
          </div>
        )}
        {tambahan}
      </CardContent>
      <Kaki tautan={tautan} jumlah={jumlahTeks ?? jumlah} bergulir={bergulir && jumlah > 0} />
    </Card>
  );
}
