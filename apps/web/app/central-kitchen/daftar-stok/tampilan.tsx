"use client";
import { useVersiSesiCK } from "../_bersama/muat";
import { Pilihan } from "../_bersama/pilihan";
import { useEffect, useState, type ReactNode } from "react";
import styles from "./tabel.module.css";
import { formatNumber } from "@ssn/domain";
import { ArrowLeft } from "lucide-react";
import { Badge } from "../../gaya/b/_ui/badge";
import { Button } from "@ssn/ui/components/button";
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
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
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
      <div className="grid grid-cols-2 gap-2 md:flex md:justify-end">
        {children}
      </div>
    </section>
  );
}
export function angka(n: number) {
  return formatNumber(n === 0 ? 0 : n).replace(/^-/, "−");
}
export function ketikAngka(v: string) {
  if (!/^[0-9.]+(,\d*)?$/.test(v)) return v;
  const [bulat, desimal] = v.split(",");
  if (/^\.|\.\./.test(bulat)) return v;
  const digit = bulat.replaceAll(".", "").replace(/^0+(?=\d)/, "");
  return (
    digit.replace(/\B(?=(\d{3})+(?!\d))/g, ".") +
    (desimal === undefined ? "" : "," + desimal)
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
export function LabelStatus({ nilai }: { nilai: string }) {
  if (["Minus", "Void"].includes(nilai))
    return (
      <Badge
        variant="destructive"
        className={nilai === "Void" ? styles.void : undefined}
      >
        {nilai}
      </Badge>
    );
  return (
    <span
      className={
        "rounded-full px-2 py-0.5 text-xs font-medium " +
        (["Normal", "Tersimpan", "Diterima"].includes(nilai)
          ? "bg-success text-success-foreground"
          : nilai === "Draf"
            ? "bg-muted text-muted-foreground"
            : "bg-warning text-warning-foreground")
      }
    >
      {nilai}
    </span>
  );
}
export function Aksi({
  nama,
  pilihan,
}: {
  nama: string;
  pilihan: ({ label: string; href: string } | { label: string; buka: () => void })[];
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
        {pilihan.map((aksi) =>
          "href" in aksi ? (
            <DropdownMenuItem key={aksi.label} asChild>
              <a href={aksi.href} aria-label={aksi.label}>{aksi.label}</a>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem key={aksi.label} onSelect={aksi.buka}>
              {aksi.label}
            </DropdownMenuItem>
          ),
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
export function useMuat<T>(ambil: () => Promise<T>): {
  data?: T;
  galat?: string;
  muat: () => void;
} {
  const [hasil, set] = useState<{
    ambil: typeof ambil;
    data?: T;
    galat?: string;
  }>();
  const sesi = useVersiSesiCK();
  const [versi, setVersi] = useState(0);
  useEffect(() => {
    let aktif = true;
    ambil().then(
      (data) => {
        if (aktif) set({ ambil, data });
      },
      (e) => {
        if (aktif) set({ ambil, galat: e?.message || "Gagal memuat data." });
      },
    );
    return () => {
      aktif = false;
    };
  }, [ambil, sesi, versi]);
  return {
    ...(hasil?.ambil === ambil ? hasil : {}),
    muat: () => { set(undefined); setVersi((v) => v + 1); },
  };
}
export function tanggalTabel(iso: string) {
  const [tahun, bulan, hari] = iso.split("-");
  return [hari, bulan, tahun].join("/");
}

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
  baris: { id: string; sel: ReactNode[] }[];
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
    if (kolomAngka.includes(k)) {
      const ukuran = ["Min", "Awal", "Akhir"].includes(k) ? "w-24 min-w-24" : "w-28 min-w-28";
      return ukuran + " text-right tabular-nums";
    }
    if (kolomAngka.length && k !== "Nama Barang") return "w-px";
    return "";
  }
  const pages = Math.max(1, Math.ceil(baris.length / ukuran)),
    page = Math.min(pages, halaman);
  const pager = [
    { label: "Halaman pertama", target: 1, icon: ChevronsLeft, outside: true },
    { label: "Halaman sebelumnya", target: page - 1, icon: ChevronLeft },
    { label: "Halaman berikutnya", target: page + 1, icon: ChevronRight },
    {
      label: "Halaman terakhir",
      target: pages,
      icon: ChevronsRight,
      outside: true,
    },
  ];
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
                    className={lebar(k) + " " + (
                      k === "Aksi" && pagerAktif
                        ? "sticky right-0 bg-muted"
                        : !i
                          ? "sticky left-0 bg-muted " + (kolomAngka.length ? "w-full" : "")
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
                      className={lebar(k) + " " + tepi(k) + " whitespace-normal wrap-anywhere text-center"}
                    >
                      {grup[k] === k ? "Total" : k}
                    </TableHead>
                  ))}
              </TableRow>
            )}
          </TableHeader>
          <TableBody>
            {(pagerAktif
              ? baris.slice((page - 1) * ukuran, page * ukuran)
              : baris
            ).map((r) => (
              <TableRow key={r.id}>
                {r.sel.map((s, i) => (
                  <TableCell
                    key={kolom[i]}
                    className={lebar(kolom[i]) + " " + (
                      kolom[i] === "Aksi" && pagerAktif
                        ? "sticky right-0 bg-background"
                        : !i
                          ? "font-medium"
                          : tepi(kolom[i])
                    )}
                  >
                    {s}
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
      {pagerAktif && (
        <div className="flex flex-wrap items-center justify-between gap-1 whitespace-nowrap text-sm sm:gap-2 sm:px-2">
          <div className="flex items-center gap-1 sm:gap-2">
            <span className="whitespace-nowrap">Baris per halaman</span>
            <Pilihan label="Baris per halaman" className="w-auto gap-1 px-1 sm:px-2" value={String(ukuran)}
              ubah={(nilai) => {
                setUkuran(Number(nilai));
                setHalaman(1);
              }}
              opsi={[25, 50, 75, 100].map((n) => ({ value: String(n), label: String(n) }))} />
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <span className="font-medium">
              {page} dari {pages}
            </span>
            {pager.map(({ label, target, icon: Icon, outside }) => (
              <Button
                key={label}
                variant="outline"
                size="icon"
                className={outside ? "hidden size-8 lg:flex" : "size-8"}
                aria-label={label}
                disabled={target < 1 || target > pages || target === page}
                onClick={() => setHalaman(target)}
              >
                <Icon />
              </Button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
