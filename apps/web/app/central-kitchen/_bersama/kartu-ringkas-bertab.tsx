"use client";

import { useId, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { Clock, Info, TriangleAlert } from "lucide-react";
import { formatNumber } from "@ssn/domain";
import { AcuanKepalaKartu, gradasiKartuRingkas } from "./kartu-ringkas-hari-ini";
import styles from "./muat.module.css";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "./tabel-dasar";

const tanpaLangganan = () => () => {};
type TabRingkas = { id: string; label: string; singkat: string; jumlah?: number; isi: ReactNode };

export function KartuRingkasBertab({ judul, kunci, acuan, tabs }: { judul: string; kunci: string; acuan: { judul: string; keterangan: string }; tabs: readonly [TabRingkas, ...TabRingkas[]] }) {
  const id = useId();
  const [pilihan, pilih] = useState<string>();
  const bawaan = tabs[0].id;
  const tersimpan = useSyncExternalStore(tanpaLangganan, () => {
    try { return localStorage.getItem(kunci); } catch { return null; }
  }, () => null);
  const aktif = tabs.find((tab) => tab.id === (pilihan ?? tersimpan))?.id ?? bawaan;
  function pilihTab(nilai: string) {
    pilih(nilai);
    try { localStorage.setItem(kunci, nilai); } catch {}
  }
  function pindah(e: KeyboardEvent<HTMLButtonElement>, indeks: number) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const tujuan = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1
      : (indeks + (e.key === "ArrowLeft" ? -1 : 1) + tabs.length) % tabs.length;
    const tab = tabs[tujuan].id;
    pilihTab(tab);
    document.getElementById(id + "-tab-" + tab)?.focus();
  }
  return <section aria-label={judul} className={"min-w-0 overflow-hidden rounded-xl border bg-card shadow-md " + gradasiKartuRingkas}>
    <div role="tablist" aria-label={judul} className="flex items-center gap-1 border-b px-2 pt-1 sm:px-4">
      {tabs.map(({ id: kode, label, singkat, jumlah }, indeks) => <button type="button" role="tab"
        id={id + "-tab-" + kode} key={kode} tabIndex={aktif === kode ? 0 : -1} aria-selected={aktif === kode}
        aria-busy={jumlah === undefined || undefined}
        aria-controls={id + "-panel-" + kode} onClick={() => pilihTab(kode)} onKeyDown={(e) => pindah(e, indeks)}
        className={"inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap border-b-2 px-2 text-sm font-semibold sm:px-3 " +
          (aktif === kode ? "border-primary text-foreground" : "border-transparent text-muted-foreground")}>
        <span className="sm:hidden">{singkat}</span><span className="max-sm:hidden">{label}</span>
        {jumlah === undefined ? <span aria-hidden className="inline-flex h-5 items-center px-2 text-xs">
          <span data-kerangka-jumlah className={styles.bayang + " m-0! h-3! w-[1ch] min-w-0! rounded-full"} />
        </span> : <span className={"rounded-full px-2 py-0.5 text-xs tabular-nums " +
          (aktif === kode ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{formatNumber(jumlah)}</span>}
      </button>)}
    </div>
    {tabs.map(({ id: kode, isi }) => <div role="tabpanel" key={kode} id={id + "-panel-" + kode}
      aria-labelledby={id + "-tab-" + kode} hidden={aktif !== kode}
      className="[&>[data-slot=card]]:rounded-none [&>[data-slot=card]]:border-0 [&>[data-slot=card]]:bg-transparent [&>[data-slot=card]]:ring-0 [&>[data-slot=card]]:shadow-none">
      {aktif === kode && <AcuanKepalaKartu value={acuan}>{isi}</AcuanKepalaKartu>}
    </div>)}
  </section>;
}

export function AksiKartuRingkas({ href, jalankan, disabled, label, ringkas, children }: {
  href?: string; jalankan?: () => void; disabled?: boolean; label?: string; ringkas?: boolean; children: ReactNode;
}) {
  const kelas = "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-primary hover:underline dark:text-sidebar-accent-foreground" + (ringkas ? "" : " max-md:min-h-9");
  return href ? <Link href={href} prefetch={false} className={kelas} aria-label={label}>{children}</Link>
    : <button type="button" className={kelas + " disabled:opacity-50"} aria-label={label}
      disabled={disabled} onClick={jalankan}>{children}</button>;
}

const teksUmurLama = "text-[color-mix(in_srgb,var(--primary)_75%,var(--foreground))] dark:text-sidebar-accent-foreground";

export function UmurKartuRingkas({ umur, batas }: { umur: number; batas: number | "peringatan" }) {
  const lama = typeof batas === "number" && umur > batas;
  const Ikon = lama ? TriangleAlert : Clock;
  return <span className={"inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium "
    + (batas === "peringatan" ? "bg-warning text-warning-foreground"
      : lama ? "bg-destructive/10 " + teksUmurLama : "bg-muted text-muted-foreground")}>
    <Ikon aria-hidden className="size-3" />{umur > 0 ? formatNumber(umur) + " hari" : "hari ini"}
  </span>;
}

export function CatatanKartuRingkas({ children, href, aksi }: { children: ReactNode; href: string; aksi: string }) {
  return <div className="flex items-start gap-2 text-[13px] text-muted-foreground">
    <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
    <span className="min-w-0">{children}{"\u00a0"}
      <span className="whitespace-nowrap"><span aria-hidden>·</span>{" "}<AksiKartuRingkas ringkas href={href}>{aksi}</AksiKartuRingkas></span>
    </span>
  </div>;
}

type Baris = {
  id: string; nama: string; tambahanNama?: ReactNode; sel: ReactNode[]; ringkas: string;
  kanan?: ReactNode; bawah?: ReactNode; aksi?: ReactNode;
};

export function TabelKartuRingkas({ judul, labelRincian = judul, kolom, kolomAngka, rows, catatan, bungkusRingkasanHP }: {
  judul: string; labelRincian?: string; kolom: string[]; kolomAngka?: string[]; rows: Baris[]; catatan?: ReactNode; bungkusRingkasanHP?: boolean;
}) {
  const adaAksi = rows.some((row) => row.aksi != null);
  return <div className="grid min-w-0 gap-3">
    <div tabIndex={0} role="region" aria-label={labelRincian}
      className="hidden max-h-[238px] overflow-auto overscroll-contain rounded-lg border bg-card [scrollbar-width:thin] md:block [&>[data-slot=table-container]]:overflow-visible">
      <Table aria-label={judul} className="bg-card">
        <TableHeader className="sticky top-0 z-10 bg-muted"><TableRow>
          {kolom.map((label) => <TableHead key={label} scope="col" angka={kolomAngka?.includes(label)}
            className="h-9 text-muted-foreground">{label}</TableHead>)}
          {adaAksi && <TableHead scope="col" className="h-9 text-muted-foreground"><span className="sr-only">Aksi</span></TableHead>}
        </TableRow></TableHeader>
        <TableBody>{rows.map((row) => <TableRow key={row.id} className="h-10 bg-card">
          <TableCell className="font-semibold"><TeksSel>{row.nama}</TeksSel>{row.tambahanNama}</TableCell>
          {row.sel.map((sel, i) => <TableCell key={kolom[i + 1]} angka={kolomAngka?.includes(kolom[i + 1])}>{sel}</TableCell>)}
          {adaAksi && <TableCell className="text-right">{row.aksi}</TableCell>}
        </TableRow>)}</TableBody>
      </Table>
    </div>
    <ul tabIndex={0} aria-label={labelRincian}
      className="max-h-74 divide-y overflow-y-auto overscroll-contain rounded-lg border bg-card px-3 [scrollbar-width:thin] md:hidden">
      {rows.map((row) => <li key={row.id} className={"grid min-w-0 content-center bg-card " + (bungkusRingkasanHP ? "gap-0.5 py-2" : row.aksi ? "min-h-18" : "min-h-15 py-2")}>
        <div className="flex items-center justify-between gap-2">
          <b className="min-w-0 truncate font-semibold" title={row.nama}>{row.nama}{row.tambahanNama}</b>{row.kanan}
        </div>
        <p className={"text-xs text-muted-foreground " + (bungkusRingkasanHP ? "wrap-anywhere" : "truncate")} title={bungkusRingkasanHP ? undefined : row.ringkas}>{row.ringkas}</p>
        {(row.bawah || row.aksi) && <div className="flex items-center justify-between gap-2">{row.bawah ?? <span />}{row.aksi}</div>}
      </li>)}
    </ul>
    {catatan}
  </div>;
}

const hariBulan = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });
const hariBulanTahun = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
const tahun = new Intl.DateTimeFormat("id-ID", { year: "numeric", timeZone: "Asia/Jakarta" });

export function tanggalRingkas(nilai: string) {
  const tgl = new Date(nilai);
  return (tahun.format(tgl) === tahun.format(new Date()) ? hariBulan : hariBulanTahun).format(tgl);
}
