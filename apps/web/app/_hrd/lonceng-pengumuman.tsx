"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import { Button } from "../gaya/b/_ui/button";
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from "../gaya/b/_ui/popover";
import { useMuatDaftar } from "../central-kitchen/_bersama/muat";
import { daftarPengumuman, waktu } from "./komunikasi-data";
import { alamatPengumuman } from "./pengingat";

export const pengumumanDiperbarui = "ssn:pengumuman-diperbarui";

export function LoncengPengumuman({ penerima }: { penerima: boolean }) {
  const { data, galat, segarkan } = useMuatDaftar(daftarPengumuman);
  const [buka, setBuka] = useState(false);
  const segar = useEffectEvent(segarkan);
  useEffect(() => {
    const muat = () => segar();
    window.addEventListener(pengumumanDiperbarui, muat);
    window.addEventListener("focus", muat);
    return () => {
      window.removeEventListener(pengumumanDiperbarui, muat);
      window.removeEventListener("focus", muat);
    };
  }, []);
  const belum = penerima ? data?.filter((pesan) => !pesan.dibaca).length ?? 0 : 0;
  return <Popover open={buka} onOpenChange={(terbuka) => {
    setBuka(terbuka);
    if (terbuka) segarkan();
  }}>
    <PopoverTrigger aria-label={belum ? "Pengumuman, " + belum + " belum dibaca" : "Pengumuman"}
      render={<Button variant="outline" size="icon" className="relative" />}>
      <Bell aria-hidden />
      {belum > 0 && <span aria-hidden className="absolute -end-1 -top-1 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 font-semibold text-primary-foreground">
        {belum > 99 ? "99+" : belum}
      </span>}
    </PopoverTrigger>
    <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)]">
      <PopoverHeader>
        <PopoverTitle>Pengumuman</PopoverTitle>
        {penerima && <p className="text-xs text-muted-foreground">{belum} belum dibaca</p>}
      </PopoverHeader>
      {galat && <p role="alert" className="px-2 text-muted-foreground">Pengumuman belum bisa dimuat.</p>}
      {data?.length === 0 && <p className="px-2 text-muted-foreground">Belum ada pengumuman.</p>}
      {!!data?.length && <ul aria-label="Pengumuman terbaru" className="max-h-64 divide-y overflow-y-auto">
        {data.slice(0, 5).map((pesan) => <li key={pesan.id}>
          <Link href={alamatPengumuman(pesan.id)} onClick={() => setBuka(false)}
            className={"grid gap-1 rounded-md px-2 py-2 hover:bg-muted " + (penerima && !pesan.dibaca ? "bg-muted/60" : "")}>
            {penerima && pesan.wajib && <span className="w-fit rounded-full bg-warning px-2 py-0.5 text-xs text-warning-foreground">Wajib</span>}
            <span className="wrap-anywhere font-semibold">{pesan.judul}</span>
            <span className="text-xs text-muted-foreground">{waktu(pesan.dikirim)}{penerima && pesan.wajib && !pesan.dikonfirmasi ? " · Belum dikonfirmasi" : ""}</span>
          </Link>
        </li>)}
      </ul>}
      <Link href="/outlet/pengumuman/" onClick={() => setBuka(false)} className="rounded-md border px-2 py-1.5 text-center font-medium hover:bg-muted">Lihat semua</Link>
    </PopoverContent>
  </Popover>;
}
