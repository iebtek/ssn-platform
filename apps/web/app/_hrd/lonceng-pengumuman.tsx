"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { db } from "@ssn/db";
import { Bell } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import { Button } from "../gaya/b/_ui/button";
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from "../gaya/b/_ui/popover";
import { useMuatDaftar } from "../central-kitchen/_bersama/muat";
import { daftarPengumuman, waktu } from "./komunikasi-data";
import { alamatPengumuman } from "./pengingat";

const tandaBaca = "pemberitahuan";
const idPemberitahuan = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;

function alamatPemberitahuan(pesan: Pemberitahuan) {
  if (pesan.dibaca) return pesan.alamat;
  const [jalur, query] = pesan.alamat.split("?", 2);
  const params = new URLSearchParams(query);
  params.set(tandaBaca, pesan.id);
  return jalur + "?" + params;
}

export const pengumumanDiperbarui = "ssn:pengumuman-diperbarui";

type Pemberitahuan = { id: string; judul: string; teks: string; alamat: string; dikirim: string; dibaca: string | null };

async function daftarPemberitahuan() {
  const { data, error } = await db().rpc("hrd_pemberitahuan");
  if (error) throw error;
  return data as { pesan: Pemberitahuan[]; belum: number };
}

export function LoncengPengumuman({ penerima }: { penerima: boolean }) {
  const { data, galat, segarkan } = useMuatDaftar(daftarPengumuman);
  const pribadi = useMuatDaftar(daftarPemberitahuan);
  const router = useRouter();
  const pathname = usePathname();
  const [galatBaca, setGalatBaca] = useState(false);
  const [membaca, setMembaca] = useState(false);
  const [buka, setBuka] = useState(false);
  const segar = useEffectEvent(() => {
    segarkan();
    pribadi.segarkan();
  });
  useEffect(() => {
    const muat = () => segar();
    window.addEventListener(pengumumanDiperbarui, muat);
    window.addEventListener("focus", muat);
    return () => {
      window.removeEventListener(pengumumanDiperbarui, muat);
      window.removeEventListener("focus", muat);
    };
  }, []);
  // Navigasi asli browser, termasuk menu konteks, membuka URL ini di tab tujuan.
  useEffect(() => {
    let aktif = true;
    const url = new URL(window.location.href);
    const id = url.searchParams.get(tandaBaca);
    if (!id || !idPemberitahuan.test(id)) return;
    void (async () => {
      try {
        const { error } = await db().rpc("hrd_baca_pemberitahuan", { id });
        if (error) throw error;
        if (!aktif || window.location.href !== url.href) return;
        url.searchParams.delete(tandaBaca);
        window.history.replaceState(null, "", url);
        segar();
      } catch {
        if (aktif) setGalatBaca(true);
      }
    })();
    return () => { aktif = false; };
  }, [pathname]);
  const belum = (penerima ? data?.filter((pesan) => !pesan.dibaca).length ?? 0 : 0) + (pribadi.data?.belum ?? 0);
  const baris = [
    ...(data?.slice(0, 5).map((pesan) => ({ jenis: "umum" as const, pesan })) ?? []),
    ...(pribadi.data?.pesan.map((pesan) => ({ jenis: "pribadi" as const, pesan })) ?? []),
  ].sort((a, b) => Date.parse(b.pesan.dikirim) - Date.parse(a.pesan.dikirim));
  async function bukaPemberitahuan(pesan: Pemberitahuan) {
    if (membaca) return;
    setMembaca(true);
    setGalatBaca(false);
    try {
      const { error } = await db().rpc("hrd_baca_pemberitahuan", { id: pesan.id });
      if (error) throw error;
      pribadi.segarkan();
      setBuka(false);
      router.push(pesan.alamat);
    } catch {
      setGalatBaca(true);
    } finally {
      setMembaca(false);
    }
  }
  return <Popover open={buka} onOpenChange={(terbuka) => {
    setBuka(terbuka);
    if (terbuka) {
      setGalatBaca(false);
      segarkan();
      pribadi.segarkan();
    }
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
        {(penerima || !!pribadi.data?.belum) && <p className="text-xs text-muted-foreground">{belum} belum dibaca</p>}
      </PopoverHeader>
      {galat && <p role="alert" className="px-2 text-muted-foreground">Pengumuman belum bisa dimuat.</p>}
      {pribadi.galat && <p role="alert" className="px-2 text-muted-foreground">Pemberitahuan belum bisa dimuat.</p>}
      {galatBaca && <p role="alert" className="px-2 text-muted-foreground">Pemberitahuan belum bisa ditandai dibaca. Coba lagi.</p>}
      {data?.length === 0 && baris.length === 0 && <p className="px-2 text-muted-foreground">Belum ada pengumuman.</p>}
      {!!baris.length && <ul aria-label="Pengumuman terbaru" className="max-h-64 divide-y overflow-y-auto">
        {baris.map(({ jenis, pesan }) => jenis === "pribadi" ? <li key={"pribadi-" + pesan.id}>
          <Link href={alamatPemberitahuan(pesan)} prefetch={false} onNavigate={(e) => {
            if (!pesan.dibaca) {
              e.preventDefault();
              void bukaPemberitahuan(pesan);
            } else setBuka(false);
          }} data-belum-dibaca={!pesan.dibaca ? "" : undefined}
            className={"grid gap-1 rounded-md px-2 py-2 hover:bg-muted " + (!pesan.dibaca ? "bg-primary/5" : "")}>
            <span className="flex min-w-0 items-start gap-2">
              <span aria-hidden className={"mt-1.5 size-2 shrink-0 rounded-full " + (!pesan.dibaca ? "bg-primary" : "invisible")} />
              <span className="grid min-w-0 gap-1">
                <span className={"wrap-anywhere " + (!pesan.dibaca ? "font-bold" : "font-semibold")}>{pesan.judul}</span>
                <span className="wrap-anywhere text-xs text-muted-foreground">{pesan.teks}</span>
                <span className="text-xs text-muted-foreground">{waktu(pesan.dikirim)}{!pesan.dibaca && " · Belum dibaca"}</span>
              </span>
            </span>
          </Link>
        </li> : <li key={pesan.id}>
          <Link href={alamatPengumuman(pesan.id)} onClick={() => setBuka(false)}
            data-belum-dibaca={penerima && !pesan.dibaca ? "" : undefined}
            className={"grid gap-1 rounded-md px-2 py-2 hover:bg-muted " + (penerima && !pesan.dibaca ? "bg-primary/5" : "")}>
            <span className="flex min-w-0 items-start gap-2">
              <span aria-hidden className={"mt-1.5 size-2 shrink-0 rounded-full " + (penerima && !pesan.dibaca ? "bg-primary" : "invisible")} />
              <span className="grid min-w-0 gap-1">
            {penerima && pesan.wajib && <span className="w-fit rounded-full bg-warning px-2 py-0.5 text-xs text-warning-foreground">Wajib</span>}
                <span className={"wrap-anywhere " + (penerima && !pesan.dibaca ? "font-bold" : "font-semibold")}>{pesan.judul}</span>
                <span className="text-xs text-muted-foreground">{waktu(pesan.dikirim)}{penerima && !pesan.dibaca ? " · Belum dibaca" : ""}{penerima && pesan.wajib && !pesan.dikonfirmasi ? " · Belum dikonfirmasi" : ""}</span>
              </span>
            </span>
          </Link>
        </li>)}
      </ul>}
      <Link href="/outlet/pengumuman/" onClick={() => setBuka(false)} className="rounded-md border px-2 py-1.5 text-center font-medium hover:bg-muted">Lihat semua</Link>
    </PopoverContent>
  </Popover>;
}
