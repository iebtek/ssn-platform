"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Clock, CookingPot, LockKeyhole, Package, X } from "lucide-react";
import { formatNumber } from "@ssn/domain";
import { masukGoogle } from "@ssn/db";
import { Button } from "@ssn/ui/components/button";
import { Card, CardContent, CardFooter } from "../../../gaya/b/_ui/card";
import { tujuan, useAkses } from "../../../masuk/sesi";
import { GalatMuat } from "../../_bersama/muat";
import { tanggalPendek } from "../../beranda/data";
import { alamatLayarProduksi, alamatLogProduksi } from "../alamat";
import { jamProduksi, jarakSegarProduksi, useProduksiHariIni, type ProduksiHariIni } from "../hari-ini";
import { LencanaLog } from "../lencana";
import { useGulirMonitor } from "./gulir";
import styles from "./layar.module.css";

const tanggalPanjang = new Intl.DateTimeFormat("id-ID", {
  weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta",
});
const statusWarna = {
  Selesai: styles.selesai,
  Dipacking: styles.dipacking,
  Dimasak: styles.dimasak,
  "Belum dicatat": styles.belum,
} as const;

function Jam() {
  const [waktu, setWaktu] = useState<number>();
  useEffect(() => {
    const perbarui = () => setWaktu(Date.now());
    const mulai = window.setTimeout(perbarui, 0);
    const timer = window.setInterval(perbarui, 1_000);
    return () => { window.clearTimeout(mulai); window.clearInterval(timer); };
  }, []);
  return <b className="text-foreground tabular-nums">{waktu === undefined ? "—" : jamProduksi(waktu)}</b>;
}

function Ringkasan({ data }: { data: ProduksiHariIni }) {
  const status = Object.keys(statusWarna) as (keyof typeof statusWarna)[];
  return <Card className="shrink-0 bg-linear-to-t from-primary/5 to-card py-4 shadow-xs">
    <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5">
      <div>
        <div className="text-muted-foreground">Batch dicatat</div>
        <div className="flex items-center gap-2 whitespace-nowrap">
          <strong className="text-3xl leading-tight tabular-nums">{formatNumber(data.dicatat)}</strong>
          <span className="text-base font-medium text-muted-foreground">/ {formatNumber(data.total)} batch</span>
          <span className="rounded-full border px-2.5 text-sm">{data.total ? Math.round(data.dicatat * 100 / data.total) : 0}%</span>
        </div>
      </div>
      <div className="grid min-w-52 flex-1 gap-2">
        <div className="flex h-3 gap-1" role="img" aria-label={status.map((s) => `${data.batch[s]} ${s.toLowerCase()}`).join(", ")}>
          {status.filter((s) => data.batch[s] > 0).map((s) => <span key={s} className={styles.isi + " rounded-full " + statusWarna[s]} style={{ flex: data.batch[s] }} />)}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <b>Batch:</b>
          {status.map((s) => <span key={s} className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span className={styles.isi + " size-2.5 rounded-full " + statusWarna[s]} aria-hidden="true" /><b className="text-foreground">{formatNumber(data.batch[s])}</b> {s.toLowerCase()}
          </span>)}
          {data.jumlahLuar > 0 && <span className="ml-auto text-muted-foreground">+{formatNumber(data.jumlahLuar)} log di luar rencana</span>}
        </div>
      </div>
    </CardContent>
  </Card>;
}

function Ubin({ data }: { data: ProduksiHariIni }) {
  return <div className="grid gap-3">
    <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
      <CookingPot aria-hidden size={20} className="text-warning-foreground" /> Status per produk
      <small className="text-sm font-normal text-muted-foreground">· Rencana Produksi {tanggalPendek(data.hari)} · urut Dimasak, Dipacking, Belum dicatat, Selesai</small>
    </h2>
    {data.total === 0 && <p className="text-muted-foreground">Belum ada Rencana Produksi hari ini</p>}
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {data.baris.map((r) => <Card key={r.id} data-ubin-produk className={styles.ubin + " " + statusWarna[r.status] + " gap-0 pt-4 pb-0 shadow-xs"}>
        <CardContent className="grid gap-2 px-4 pb-4">
          <h3 title={r.nama} className="truncate text-lg leading-tight font-semibold">{r.nama}</h3>
          <div className="flex items-center justify-between gap-2">
            <p className="whitespace-nowrap text-2xl leading-tight font-semibold tabular-nums">{formatNumber(r.dicatat)} <small className="text-sm font-medium text-muted-foreground">{r.target === null ? "batch" : "/ " + formatNumber(r.target) + " batch"}</small></p>
            <LencanaLog status={r.status} ukuran="tahap" />
          </div>
          <div className="flex h-5 items-center">
            {r.target === null
              ? <span className="rounded-full border px-2 text-xs font-medium text-muted-foreground">Di luar rencana</span>
              : <div className="h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={r.nama} aria-valuemin={0} aria-valuemax={r.target} aria-valuenow={Math.min(r.dicatat, r.target)}>
                <div className={styles.isi + " h-full rounded-full"} style={{ width: Math.min(r.dicatat * 100 / r.target, 100) + "%" }} />
              </div>}
          </div>
        </CardContent>
        <CardFooter className="mt-auto bg-transparent px-4 py-2 text-sm text-muted-foreground">{r.nomor ?? "Belum ada Log"}</CardFooter>
      </Card>)}
    </div>
    {data.sisa.length > 0 && <>
      <h2 className="mt-1 flex flex-wrap items-center gap-2 text-lg font-semibold">
        <Package aria-hidden size={20} className="text-warning-foreground" /> Belum dikemas dari hari sebelumnya
        <small className="text-sm font-normal text-muted-foreground">· sisa masak yang belum dipacking</small>
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {data.sisa.map((b) => <Card key={b.id} data-ubin-sisa className={styles.ubin + " " + styles.dipacking + " gap-0 pt-4 pb-0 shadow-xs"}>
          <CardContent className="mx-auto grid w-fit max-w-full gap-2 px-4 pb-4">
            <h3 className="truncate text-lg leading-tight font-semibold text-warning-foreground">{b.nama}</h3>
            <div className="flex items-center gap-2">
              <p className="whitespace-nowrap text-2xl leading-tight font-semibold text-warning-foreground tabular-nums">{formatNumber(b.sisa)} {b.satuan}</p>
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-warning px-2.5 py-1 text-sm font-medium text-warning-foreground"><Clock aria-hidden size={16} />{formatNumber(b.umur)} hari</span>
            </div>
            <p className="text-sm text-muted-foreground">sisa belum dikemas</p>
          </CardContent>
          <CardFooter className="mt-auto justify-center bg-transparent px-4 py-2 text-sm text-muted-foreground">{b.nomor} · masak {tanggalPendek(b.tanggal)}</CardFooter>
        </Card>)}
      </div>
    </>}
  </div>;
}

function Monitor() {
  const hasil = useProduksiHariIni();
  const area = useRef<HTMLElement>(null);
  useGulirMonitor(area, !!hasil.data);
  useEffect(() => {
    function keluar(e: KeyboardEvent) {
      if (e.key === "Escape") location.assign(alamatLogProduksi);
    }
    window.addEventListener("keydown", keluar);
    return () => window.removeEventListener("keydown", keluar);
  }, []);
  const data = hasil.data;
  return <main data-merek="snara" className="flex h-dvh min-w-0 flex-col gap-4 overflow-hidden bg-muted px-4 pt-4 sm:px-6 sm:pt-5 dark:bg-background">
    <header className="flex shrink-0 items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Produksi hari ini</h1>
        <p className="mt-1 text-base text-muted-foreground">
          {data ? tanggalPanjang.format(new Date(data.hari + "T00:00:00+07:00")) + " · " : ""}<Jam />
          {data && <> · diperbarui {jamProduksi(data.waktu)}, berikutnya {jamProduksi(data.waktu + jarakSegarProduksi)}</>}
        </p>
      </div>
      <Button asChild variant="outline" className="shrink-0"><Link href={alamatLogProduksi}><X aria-hidden />Keluar</Link></Button>
    </header>
    {data && <Ringkasan data={data} />}
    {hasil.galat && <GalatMuat galat="Data produksi belum berhasil dimuat." coba={hasil.segarkan} ulangGalatBiasa />}
    {!data && hasil.menyegarkan && <p role="status" className="text-muted-foreground">Memuat produksi hari ini…</p>}
    {data && <section ref={area} tabIndex={0} aria-label="Daftar produk dan sisa belum dikemas, bisa digulir"
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-px pt-1 pb-5 [scrollbar-width:thin]">
      <Ubin data={data} />
    </section>}
  </main>;
}

function LoginMonitor({ berakhir }: { berakhir: boolean }) {
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState(false);
  async function mulai() {
    setSibuk(true);
    setGalat(false);
    try {
      sessionStorage.setItem(tujuan, alamatLayarProduksi);
      await masukGoogle(location.origin + "/masuk/");
    } catch {
      setGalat(true);
      setSibuk(false);
    }
  }
  return <main data-merek="snara" className="grid min-h-dvh place-items-center bg-muted/60 p-4">
    <Card className="aspect-video w-full max-w-130 items-center justify-center gap-3 px-6 py-6 text-center shadow-xs">
      <LockKeyhole aria-hidden size={40} className="text-muted-foreground" />
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{berakhir ? "Sesi berakhir, silakan login lagi" : "Silakan login untuk melihat Produksi hari ini"}</h1>
        <p className="text-muted-foreground">Setelah login, layar kembali ke Produksi hari ini.</p>
      </div>
      {galat && <p role="alert">Login belum bisa dibuka. Coba lagi.</p>}
      <Button onClick={mulai} disabled={sibuk}>Login dengan Google</Button>
    </Card>
  </main>;
}

export default function LayarProduksi() {
  const akses = useAkses();
  return akses.status === "aktif" ? <Monitor /> : <LoginMonitor berakhir={akses.status === "sesi-berakhir"} />;
}
