"use client";

import { createContext, useContext, useId, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { Clock, Info, TriangleAlert } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";
import { formatNumber } from "@ssn/domain";
import { AcuanKepalaKartu, gradasiKartuRingkas } from "./kartu-ringkas-hari-ini";
import { ikonAksi, type JenisTombolAksi } from "./tombol-aksi";
import styles from "./muat.module.css";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksKetuk, TeksSel } from "./tabel-dasar";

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

const AksiTabelHP = createContext(false);

export function AksiKartuRingkas({ href, jalankan, disabled, label, ringkas, ikon = "lihat", children }: {
  href?: string; jalankan?: () => void; disabled?: boolean; label?: string; ringkas?: boolean;
  ikon?: JenisTombolAksi; children: ReactNode;
}) {
  const diTabelHP = useContext(AksiTabelHP);
  if (diTabelHP) {
    const Ikon = ikonAksi[ikon];
    const kelas = "inline-flex size-9 shrink-0 items-center justify-center rounded-md hover:bg-muted disabled:opacity-50";
    const isi = <><Ikon aria-hidden className="size-4" /><span className="sr-only">{children}</span></>;
    return <Tooltip>
      <TooltipTrigger asChild>
        {href ? <Link href={href} prefetch={false} className={kelas} aria-label={label}>{isi}</Link>
          : <button type="button" className={kelas} aria-label={label} disabled={disabled} onClick={jalankan}>{isi}</button>}
      </TooltipTrigger>
      <TooltipContent className="[&_svg]:hidden">{label ?? children}</TooltipContent>
    </Tooltip>;
  }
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
  id: string; nama: string; tambahanNama?: ReactNode; sel: ReactNode[]; aksi?: ReactNode;
  aksiNama?: { jalankan: () => void; aktif?: boolean; disabled?: boolean; tampilkanNama?: boolean };
};

function NamaBaris({ baris, hp, namaSebaris }: { baris: Baris; hp?: boolean; namaSebaris?: boolean }) {
  const lebarHP = namaSebaris ? "max-w-20" : "max-w-32";
  const aksi = baris.aksiNama;
  if (aksi) {
    const atribut = {
      "aria-current": aksi.aktif || undefined,
      onClick: aksi.jalankan,
      disabled: aksi.disabled,
      className: "text-left font-semibold underline-offset-4 hover:underline disabled:opacity-50 " +
        (aksi.aktif ? "text-primary underline" : "text-foreground") +
        " inline-block truncate align-middle " + (hp ? lebarHP : "max-w-44"),
    };
    return aksi.tampilkanNama ? <TeksKetuk {...atribut} teks={baris.nama} />
      : <button {...atribut} type="button">{baris.nama}</button>;
  }
  return <TeksSel className={hp ? lebarHP : undefined} bukaSaatDiketuk={hp || namaSebaris}>{baris.nama}</TeksSel>;
}

export function TabelKartuRingkas({ judul, labelRincian = judul, kolom, kolomAngka, rows, catatan, kolomStatusHP, sembunyikanHP, namaSebaris = false }: {
  judul: string; labelRincian?: string; kolom: string[]; kolomAngka?: string[]; rows: Baris[]; catatan?: ReactNode; kolomStatusHP?: string; sembunyikanHP?: readonly string[]; namaSebaris?: boolean;
}) {
  const adaAksi = rows.some((row) => row.aksi != null);
  const indeksStatus = kolomStatusHP ? kolom.indexOf(kolomStatusHP) : -1;
  const indeksHP = kolom.map((_, i) => i).filter((i) => i === 0 || (i !== indeksStatus && !sembunyikanHP?.includes(kolom[i])));
  if (indeksStatus > 0) indeksHP.splice(1, 0, indeksStatus);
  return <div className="grid min-w-0 gap-3">
    <div tabIndex={0} role="region" aria-label={labelRincian}
      className="hidden max-h-[238px] overflow-auto overscroll-contain rounded-lg border bg-card [scrollbar-width:thin] md:block [&>[data-slot=table-container]]:overflow-visible">
      <Table aria-label={judul} className="bg-card">
        <TableHeader className="sticky top-0 z-10 bg-muted"><TableRow>
          {kolom.map((label) => <TableHead key={label} scope="col" angka={kolomAngka?.includes(label)}
            className="h-9 text-muted-foreground">{label}</TableHead>)}
          {adaAksi && <TableHead scope="col" className={namaSebaris ? "h-9 text-right text-muted-foreground" : "h-9 text-muted-foreground"}>
            {namaSebaris ? "Aksi" : <span className="sr-only">Aksi</span>}</TableHead>}
        </TableRow></TableHeader>
        <TableBody>{rows.map((row) => <TableRow key={row.id} className="h-10 bg-card">
          <TableCell className="font-semibold">
            {namaSebaris ? <div className="flex items-center gap-3">
              <NamaBaris baris={row} namaSebaris />{row.tambahanNama}
            </div> : <><NamaBaris baris={row} />{row.tambahanNama}</>}
          </TableCell>
          {row.sel.map((sel, i) => <TableCell key={kolom[i + 1]} angka={kolomAngka?.includes(kolom[i + 1])}>{sel}</TableCell>)}
          {adaAksi && <TableCell className="text-right">{row.aksi}</TableCell>}
        </TableRow>)}</TableBody>
      </Table>
    </div>
    <div tabIndex={0} role="region" aria-label={labelRincian}
      className="max-h-[238px] min-w-0 overflow-auto overscroll-contain rounded-lg border bg-card [scrollbar-width:thin] md:hidden [&>[data-slot=table-container]]:overflow-visible">
      <Table aria-label={judul} className={"min-w-max bg-card whitespace-nowrap " + (namaSebaris
        ? "[&>thead>tr:first-child>:first-child]:ps-3! [&>:is(tbody,tfoot)>tr>:first-child]:ps-3! " +
          "[&>thead>tr:first-child>:last-child]:pe-1.5! [&>:is(tbody,tfoot)>tr>:last-child]:pe-1.5!"
        : "")}>
        <TableHeader className="sticky top-0 z-10 bg-muted"><TableRow>
          {indeksHP.map((i) => <TableHead scope="col" key={kolom[i]} angka={!namaSebaris && kolomAngka?.includes(kolom[i])}
            className={"h-9 text-muted-foreground " + (i === 0 ? "sticky left-0 z-[2] bg-muted" : "")}>
            {i === indeksStatus ? "Status" : kolom[i]}
          </TableHead>)}
          {adaAksi && <TableHead scope="col" className="sticky right-0 z-[1] h-9 bg-muted">
            {namaSebaris ? "Aksi" : <span className="sr-only">Aksi</span>}
          </TableHead>}
        </TableRow></TableHeader>
        <TableBody>{rows.map((row) => <TableRow key={row.id} className="group h-10 bg-card">
          <TableCell className="sticky left-0 z-[2] bg-card font-semibold group-hover:bg-muted">
            <NamaBaris baris={row} hp namaSebaris={namaSebaris} />{row.tambahanNama}
          </TableCell>
          {indeksHP.slice(1).map((i) => <TableCell key={kolom[i]} angka={!namaSebaris && kolomAngka?.includes(kolom[i])}>
            {row.sel[i - 1]}
          </TableCell>)}
          {adaAksi && <TableCell className="sticky right-0 z-[1] bg-card py-0 text-right group-hover:bg-muted">
            <AksiTabelHP value>{row.aksi}</AksiTabelHP>
          </TableCell>}
        </TableRow>)}</TableBody>
      </Table>
    </div>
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
