"use client";
import { useMuatDaftar } from "../_bersama/muat";
import { Pagination } from "../_bersama/pagination";
import { useState, type ReactNode } from "react";
import styles from "./tabel.module.css";
import { formatNumber } from "@ssn/domain";
import { ArrowLeft, CornerDownRight } from "lucide-react";
import { usePagingDetail } from "../_bersama/paging-detail";
import { potongKelompok } from "../_bersama/paging-kelompok";
import { Button } from "@ssn/ui/components/button";
import { TombolBilah, ikonAksi, type JenisTombolAksi } from "../_bersama/tombol-aksi";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../_bersama/tabel-dasar";
import {
  ArrowDownUp,
  Ellipsis,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@ssn/ui/components/dropdown-menu";
export const kartu = "bg-sidebar p-4 md:p-6";
export const judul = "text-2xl font-bold tracking-tight";
export const daftarLayout = "flex min-h-0 flex-1 flex-col gap-4";
export const formLayout =
  "-mb-4 flex w-full max-w-invoice flex-1 flex-col gap-4";
export function Ringkasan({
  jumlah,
  children,
}: {
  jumlah: number;
  children: ReactNode;
}) {
  return (
    <section
      aria-label="Ringkasan"
      className="sticky bottom-0 z-10 -mx-4 mt-auto grid gap-2 border-t bg-card px-4 pt-3 pb-[calc(--spacing(3)+env(safe-area-inset-bottom))] md:mx-0 md:grid-cols-[1fr_auto] md:items-center md:px-6"
    >
      <p className="flex flex-wrap items-center justify-between gap-x-2 md:justify-start">
        <span className="text-sm md:text-base">Jumlah barang</span>
        <output className="text-xl font-bold tabular-nums md:text-2xl">
          {angka(jumlah)}
        </output>
      </p>
      <TombolBilah>{children}</TombolBilah>
    </section>
  );
}
export function angka(n: number) {
  return formatNumber(n === 0 ? 0 : n).replace(/^-/, "−");
}
export function StokSekarang({ saldo, dasar, min }: { saldo: number; dasar: string; min: number | null }) {
  const persen = min && min > 0 ? Math.min(100, Math.max(0, saldo / min * 100)) : 0;
  const warna = saldo <= 0 ? "bg-destructive" : saldo < (min ?? 0) ? "bg-warning-foreground" : "bg-success-foreground";
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">Stok sekarang</dt>
      <dd>
        <p className="wrap-anywhere text-3xl leading-tight font-bold tracking-tight tabular-nums">
          {angka(saldo)} <span className="text-base font-medium tracking-normal text-muted-foreground">{dasar}</span>
        </p>
        {min != null && min > 0 && <div role="meter" aria-label="Stok terhadap minimum" aria-valuemin={0}
          aria-valuemax={100} aria-valuenow={persen}
          className={"mt-2 h-1.5 w-full max-w-64 overflow-hidden rounded-full " + (saldo <= 0 ? "bg-destructive/15" : "bg-muted")}>
          <div aria-hidden="true" className={"h-full rounded-full " + warna}
            style={{ width: (saldo > 0 ? Math.max(2, persen) : 0) + "%" }} />
        </div>}
        <p className="mt-1 wrap-anywhere text-muted-foreground">
          {min == null ? "Min —" : <>Min {angka(min)} {dasar}{saldo < min && <> · kurang {angka(min - saldo)} {dasar}</>}</>}
        </p>
      </dd>
    </div>
  );
}
export function Kembali({
  href,
  asal,
  buka,
}: {
  href: string;
  asal: string;
  buka?: () => void;
}) {
  return (
    <a
      className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      href={href}
      onClick={(e) => {
        if (buka && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
          e.preventDefault();
          buka();
        }
      }}
    >
      <ArrowLeft size={16} />
      Kembali ke {asal}
    </a>
  );
}
export { Status as LabelStatus } from "../_bersama/status";
export function Aksi({
  nama,
  pilihan,
}: {
  nama: string;
  pilihan: ({ label: string; ikon: JenisTombolAksi; href: string } | { label: string; ikon: JenisTombolAksi; buka: () => void })[];
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label={"Aksi " + nama}
          title={"Aksi " + nama}
        >
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {pilihan.map((aksi) => {
          const Ikon = ikonAksi[aksi.ikon];
          const isi = <>{Ikon && <Ikon aria-hidden="true" />}{aksi.label}</>;
          return "href" in aksi ? (
            <DropdownMenuItem key={aksi.label} asChild>
              <a href={aksi.href} aria-label={aksi.label}>{isi}</a>
            </DropdownMenuItem>
          ) : <DropdownMenuItem key={aksi.label} onSelect={aksi.buka}>{isi}</DropdownMenuItem>;
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
export const useMuat = useMuatDaftar;

export function tanggalTabel(iso: string) {
  const [tahun, bulan, hari] = iso.split("-");
  return [hari, bulan, tahun].join("/");
}

type SelStok = { id: string; sel: ReactNode[] };
export type BarisStok = SelStok & {
  induk?: boolean;
  kelompok?: { id: string; induk: SelStok };
};

export function Tabel({
  kolom,
  baris,
  grup = {},
  rincianAktif = [],
  toggleGrup,
  rapat = false,
  kolomAngka = [],
  pilihSemua,
  pagerAktif = true,
  periode,
  nama,
  urut,
}: {
  kolom: string[];
  baris: BarisStok[];
  grup?: Record<string, string>;
  rincianAktif?: string[];
  toggleGrup?: (grup: string) => void;
  rapat?: boolean;
  kolomAngka?: string[];
  pilihSemua?: ReactNode;
  pagerAktif?: boolean;
  periode?: string;
  nama?: string;
  urut?: () => void;
}) {
  const [halaman, setHalaman] = useState(1),
    [ukuran, setUkuran] = useState(25);
  const [geser, setGeser] = useState(false);
  const [periodeSebelum, setPeriodeSebelum] = useState(periode);
  if (periode !== periodeSebelum) {
    setPeriodeSebelum(periode);
    setHalaman(1);
  }
  function tepi(k: string) {
    const i = kolom.indexOf(k),
      g = grup[k];
    return g
      ? [
          grup[kolom[i - 1]] !== g && "border-l",
          grup[kolom[i + 1]] !== g && "border-r",
          k === g && "font-bold",
        ]
          .filter(Boolean)
          .join(" ")
      : "";
  }
  function lebar(k: string) {
    if (!toggleGrup) return "";
    if (kolomAngka.includes(k)) {
      if (!rincianAktif.length) return ["Min", "Awal", "Akhir"].includes(k) ? "w-20 min-w-20" : "w-24 min-w-24";
      return ["Min", "Awal", "Akhir"].includes(k) ? "w-24 min-w-24" : "w-28 min-w-28";
    }
    if (kolomAngka.length && k === "Status") return "min-w-36";
    if (kolomAngka.length && k !== "Nama Barang") return "w-px";
    return "";
  }
  const detail = usePagingDetail(baris);
  const pages = Math.max(1, Math.ceil(baris.length / ukuran)),
    page = Math.min(pages, halaman);
  const isi = pagerAktif
    ? potongKelompok(baris, (page - 1) * ukuran, ukuran).flatMap(({ baris, judul, lanjutan }) =>
      judul && baris.kelompok ? [{ baris: { ...baris.kelompok.induk, induk: true }, lanjutan },
        { baris, lanjutan: false }] : [{ baris, lanjutan: false }])
    : detail.baris.map((baris) => ({ baris, lanjutan: false }));
  return (
    <>
      <div
        onScrollCapture={(e) =>
          setGeser((e.target as HTMLElement).scrollLeft > 0)
        }
        className={[
          styles.wrap,
          pilihSemua && styles.picker,
          geser && styles.scrolled,
          rapat && "md:[&_tbody_td]:py-1.5 md:[&_tbody_td:last-child_button]:size-7",
          "relative min-w-0 min-h-0 flex-1 overflow-hidden rounded-lg border [&>[data-slot=table-container]]:max-h-[65dvh]",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <Table
          tabIndex={0}
          aria-label={nama ?? kolom.join(", ")}
          className="w-full"
        >
          <TableHeader className="sticky top-0 z-10 bg-muted">
            <TableRow>
              {kolom.map((k, i) => {
                const g = grup[k];
                if (g) {
                  if (kolom.find((c) => grup[c] === g) !== k) return null;
                  return (
                    <TableHead
                      key={k}
                      scope="colgroup"
                      colSpan={kolom.filter((c) => grup[c] === g).length}
                      className="whitespace-normal border-x text-center"
                    >
                      {toggleGrup ? (
                        <button
                          type="button"
                          className="inline-flex items-center justify-center gap-1 font-semibold"
                          aria-expanded={rincianAktif.includes(g)}
                          aria-label={"Rincian " + g}
                          onClick={() => toggleGrup(g)}
                        >
                          {g.toLocaleUpperCase("id-ID")}
                          <span aria-hidden="true">{rincianAktif.includes(g) ? "▾" : "▸"}</span>
                        </button>
                      ) : g.toLocaleUpperCase("id-ID")}
                    </TableHead>
                  );
                }
                return (
                  <TableHead
                    key={k}
                    scope="col"
                    rowSpan={Object.keys(grup).length ? 2 : 1}
                    angka={kolomAngka.includes(k)}
                    className={lebar(k) + " " + (
                      k === "Aksi" && pagerAktif
                        ? "sticky right-0 bg-muted"
                        : !i
                          ? "sticky left-0 bg-muted " + (toggleGrup ? "w-full" : "")
                          : ""
                    )}
                  >
                    {!i && urut ? (
                      <button
                        className="flex items-center gap-2"
                        onClick={urut}
                      >
                        {k}
                        <ArrowDownUp className="size-3" />
                      </button>
                    ) : (
                      (!i && pilihSemua) || k
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
            {Object.keys(grup).length > 0 && (
              <TableRow>
                {kolom
                  .filter((k) => grup[k])
                  .map((k) => (
                    <TableHead
                      scope="col"
                      key={k}
                      angka={kolomAngka.includes(k)}
                      className={lebar(k) + " " + tepi(k) + " whitespace-normal wrap-anywhere"}
                    >
                      {grup[k] === k ? "Total" : k}
                    </TableHead>
                  ))}
              </TableRow>
            )}
          </TableHeader>
          <TableBody>
            {isi.map(({ baris: r, lanjutan }) => (
              <TableRow key={r.id} className={r.induk ? styles.induk + " bg-muted hover:bg-muted" : undefined}>
                {r.sel.map((s, i) => (
                  <TableCell
                    key={kolom[i]}
                    angka={kolomAngka.includes(kolom[i])}
                    className={lebar(kolom[i]) + " " + (
                      kolom[i] === "Aksi" && pagerAktif
                        ? "sticky right-0 bg-background"
                        : !i
                          ? r.induk ? "font-semibold" : "font-medium"
                          : tepi(kolom[i])
                    )}
                  >
                    {i === 0 && r.kelompok ? (
                      <div className="flex items-start gap-1.5">
                        <CornerDownRight aria-hidden className="mt-0.5 size-3 shrink-0 text-border" />
                        {s}
                      </div>
                    ) : i === 0 && lanjutan ? <>{s}{" (lanjutan)"}</> : s}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {!baris.length && (
              <TableRow>
                <TableCell colSpan={kolom.length} className="h-24 text-center">
                  Data kosong.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {!pagerAktif && detail.paging}
      {pagerAktif && (
        <Pagination halaman={page} jumlah={pages} ukuran={ukuran} setHalaman={setHalaman} setUkuran={setUkuran}
          className="px-0 sm:px-2" />
      )}
    </>
  );
}
