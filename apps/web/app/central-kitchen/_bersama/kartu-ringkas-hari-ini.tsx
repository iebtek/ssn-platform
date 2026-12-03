"use client";

import { useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronDown, Circle } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber } from "@ssn/domain";
import { Card } from "../../gaya/b/_ui/card";

const warna = {
  success: "bg-success-foreground",
  warning: "bg-warning-foreground",
  blue: "bg-blue-900 dark:bg-blue-200",
  destructive: "bg-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]",
  muted: "bg-muted-foreground/25",
};

export type SegmenHariIni = {
  label: string;
  jumlah: number;
  warna: keyof typeof warna;
  sembunyikanJikaNol?: boolean;
};

export type KartuRingkasHariIniProps = {
  kunci: string;
  judul: string;
  ikon: ReactNode;
  keterangan?: ReactNode;
  segarkan?: ReactNode;
  nilai: number;
  total?: number;
  satuan: string;
  segmen: readonly SegmenHariIni[];
  tambahanLegenda?: ReactNode;
  aksi?: ReactNode;
  kosong?: ReactNode;
  children?: ReactNode;
  diam?: boolean;
};

const tanpaLangganan = () => () => {};
const bawaanTertutup = () => false;

export function KartuRingkasHariIni({
  kunci, judul, ikon, keterangan, segarkan, nilai, total, satuan, segmen, tambahanLegenda, aksi, kosong, children, diam,
}: KartuRingkasHariIniProps) {
  const [pilihan, setPilihan] = useState<{ simpan: string; buka: boolean }>();
  const id = useId();
  const simpan = "ssn:kartu-ringkas:" + kunci;
  const bisaLipat = !diam && !!children;
  const tersimpan = useSyncExternalStore(tanpaLangganan, () => {
    try {
      return localStorage.getItem(simpan) === "1";
    } catch {
      return false;
    }
  }, bawaanTertutup);
  const buka = pilihan?.simpan === simpan ? pilihan.buka : tersimpan;
  function lipat() {
    const berikut = !buka;
    setPilihan({ simpan, buka: berikut });
    try {
      localStorage.setItem(simpan, berikut ? "1" : "0");
    } catch {
      // Pilihan masih berlaku selama kartu terbuka di halaman ini.
    }
  }
  const ekspansi = { "aria-expanded": buka, "aria-controls": id };
  const judulKecil = <><span className="text-primary [&_svg]:size-3.5">{ikon}</span>{judul}</>;
  return (
    <Card aria-label={judul} role="region"
      className="gap-3 bg-linear-to-t from-primary/7 to-card px-4 py-3.5 shadow-md">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-y-3 lg:grid-cols-[auto_minmax(0,1fr)_auto_auto] lg:gap-x-5">
        <div className="col-start-1 row-start-1 min-w-0">
          <div className="flex min-w-0 flex-wrap items-center gap-x-1 text-[13px] lg:flex-nowrap lg:whitespace-nowrap">
            {bisaLipat
              ? <button type="button" {...ekspansi} onClick={lipat} className="inline-flex items-center gap-1.5 rounded-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring">{judulKecil}</button>
              : <span className="inline-flex items-center gap-1.5 font-semibold">{judulKecil}</span>}
            {keterangan && <span className="text-xs text-muted-foreground">· {keterangan}</span>}
            {segarkan}
          </div>
          {kosong
            ? typeof kosong === "string"
              ? <p className="mt-1 flex items-center gap-2 text-[13px] text-muted-foreground"><Circle className="size-4 shrink-0" />{kosong}</p>
              : kosong
            : <p className="mt-1 flex items-center gap-2 whitespace-nowrap text-[26px] leading-none font-semibold tabular-nums">
              {formatNumber(nilai)}{" "}
              <span className="text-sm font-medium text-muted-foreground">
                {total === undefined ? satuan : "/ " + formatNumber(total) + " " + satuan}
              </span>
              {total !== undefined && <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium">
                {formatNumber(total ? Math.round(nilai * 100 / total) : 0)}%
              </span>}
            </p>}
        </div>
        {!kosong && <div className="col-span-2 row-start-2 grid min-w-0 gap-2 lg:col-span-1 lg:col-start-2 lg:row-start-1">
          <div className="flex h-2.5 gap-[3px]" role="img"
            aria-label={segmen.map((s) => formatNumber(s.jumlah) + " " + s.label).join(", ")}>
            {segmen.filter((s) => s.jumlah > 0).map((s) => <span key={s.label}
              className={"min-w-1.5 rounded-full " + warna[s.warna]} style={{ flex: s.jumlah }} />)}
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
            {segmen.filter((s) => s.jumlah || !s.sembunyikanJikaNol).map((s) => <span key={s.label}
              className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className={"size-2 rounded-full " + warna[s.warna]} />
              <strong className="font-semibold text-foreground">{formatNumber(s.jumlah)}</strong> {s.label}
            </span>)}
            {tambahanLegenda}
          </div>
        </div>}
        {bisaLipat && <Button {...ekspansi} type="button" variant="ghost" size="icon-sm" onClick={lipat}
          aria-label={"Buka atau tutup " + judul} className="col-start-2 row-start-1 self-start text-muted-foreground lg:col-start-4 lg:self-center">
          <ChevronDown className={"size-[18px] transition-transform motion-reduce:transition-none" + (buka ? " rotate-180" : "")} />
        </Button>}
        {bisaLipat && <div id={id} hidden={!buka} className="col-span-full row-start-3 lg:row-start-2">{buka && children}</div>}
        {aksi && <div className="col-span-2 row-start-4 [&_button]:w-full lg:col-span-1 lg:col-start-3 lg:row-start-1 lg:[&_button]:w-auto">{aksi}</div>}
      </div>
    </Card>
  );
}
