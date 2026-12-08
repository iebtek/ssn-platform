"use client";

import { createContext, useContext, useEffect, useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronDown, Circle } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber } from "@ssn/domain";
import { Card } from "../../gaya/b/_ui/card";
import { useAkses, type Akses } from "../../masuk/sesi";
import styles from "./muat.module.css";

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
  formatNilai?: (nilai: number) => string;
  total?: number;
  satuan: string;
  segmen: readonly SegmenHariIni[];
  tambahanLegenda?: ReactNode;
  aksi?: ReactNode;
  kosong?: ReactNode;
  children?: ReactNode;
  diam?: boolean;
  bilahKosong?: boolean;
  keteranganBolehTurun?: boolean;
  memuat?: { tinggiIsi: string; aksiLaptop?: boolean };
};

export const AcuanKepalaKartu = createContext<{ judul: string; keterangan: string } | null>(null);

const bayang = styles.bayang + " m-0! min-w-0! rounded-full";
function KerangkaIsi({ tinggi }: { tinggi: string }) {
  return <div aria-hidden="true" className={"grid grid-rows-4 divide-y overflow-hidden rounded-lg border bg-card sm:grid-rows-5 " + tinggi}>
    {Array.from({ length: 5 }, (_, baris) => <div key={baris}
      className="grid grid-cols-[2fr_1fr_1fr] items-center gap-4 px-3 last:max-sm:hidden">
      <span className={bayang + " h-3! w-3/4"} />
      <span className={bayang + " h-3! w-2/3"} />
      <span className={bayang + " h-3! w-3/4 justify-self-end"} />
    </div>)}
  </div>;
}

const tanpaLangganan = () => () => {};
const bawaanTertutup = () => false;

export function buatSimpananKartu<T>() {
  // Kartu bisa dilepas saat formulir dibuka. Objek akses baru tidak mewarisi isi dari sesi sebelumnya.
  return new WeakMap<Akses, T>();
}

export function useDataKartuTerakhir<T>(simpanan: WeakMap<Akses, T>, data: T | null | undefined) {
  const akses = useAkses();
  const [awal, setAwal] = useState(() => ({ akses, data: simpanan.get(akses) }));
  if (awal.akses !== akses || (data != null && data !== awal.data)) {
    setAwal({ akses, data: data ?? simpanan.get(akses) });
  }
  useEffect(() => {
    if (data == null || akses.status !== "aktif") return;
    simpanan.set(akses, data);
  }, [akses, data, simpanan]);
  return data ?? (awal.akses === akses ? awal.data : undefined);
}

export function KartuRingkasHariIni({
  kunci, judul, ikon, keterangan, segarkan, nilai, formatNilai = formatNumber, total, satuan, segmen, tambahanLegenda, aksi, kosong, children, diam, bilahKosong, keteranganBolehTurun, memuat,
}: KartuRingkasHariIniProps) {
  const acuan = useContext(AcuanKepalaKartu);
  const [pilihan, setPilihan] = useState<{ simpan: string; buka: boolean }>();
  const id = useId();
  const simpan = "ssn:kartu-ringkas:" + kunci;
  const bisaLipat = !diam && (!!children || !!memuat);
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
    <Card aria-label={judul} aria-busy={memuat ? true : undefined} role="region"
      className="gap-3 bg-linear-to-t from-primary/7 to-card px-4 py-3.5 shadow-md">
      <div className={"grid grid-cols-[minmax(0,1fr)_auto] items-center gap-y-3 lg:gap-x-5 " +
        (acuan ? "lg:grid-cols-[fit-content(55%)_minmax(0,1fr)_auto_2rem]" : "lg:grid-cols-[auto_minmax(0,1fr)_auto_auto]") +
        (bilahKosong && acuan && !keteranganBolehTurun ? " max-lg:grid-rows-[minmax(4rem,auto)]" : "")}>
        <div className="col-start-1 row-start-1 min-w-0">
          {/* Tab berbagi ukuran kepala tanpa bergantung pada isi tab aktif. */}
          {acuan && <div aria-hidden className="invisible hidden h-0 items-center gap-x-1 overflow-hidden pr-px whitespace-nowrap lg:flex">
            <span className="inline-flex items-center gap-x-1">
              <span data-judul={acuan.judul}
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold after:content-[attr(data-judul)]">
                <span className="w-3.5" />
              </span>
              <span className="text-xs">·</span>
            </span>
            <span data-keterangan={acuan.keterangan} className="text-xs before:content-[attr(data-keterangan)]" />
          </div>}
          <div className={"flex min-w-0 flex-wrap items-center gap-x-1 text-[13px]" +
            (!acuan ? " lg:flex-nowrap lg:whitespace-nowrap" : " lg:w-0 lg:min-w-full")}>
            <span className="inline-flex min-w-0 items-center gap-x-1">
              {bisaLipat && !memuat
                ? <button type="button" {...ekspansi} onClick={lipat} className="inline-flex items-center gap-1.5 rounded-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring">{judulKecil}</button>
                : <span className="inline-flex items-center gap-1.5 font-semibold">{judulKecil}</span>}
              {acuan && keterangan && !keteranganBolehTurun && <span aria-hidden className="hidden text-xs text-muted-foreground lg:inline">·</span>}
            </span>
            {keterangan && <span className="text-xs text-muted-foreground">
              {!keteranganBolehTurun && <span className={acuan ? "lg:hidden" : undefined} aria-hidden>· </span>}
              <span>{keterangan}</span>
            </span>}
            {segarkan}
          </div>
          {kosong && !memuat
            ? typeof kosong === "string"
              ? <p className="mt-1 flex items-center gap-2 text-[13px] text-muted-foreground"><Circle className="size-4 shrink-0" />{kosong}</p>
              : kosong
            : <p className={"mt-1 flex items-center gap-2 whitespace-nowrap text-[26px] leading-none font-semibold tabular-nums" + (memuat ? " min-h-[26px]" : "")}>
              {memuat ? <span aria-hidden="true" className={bayang + " h-5! w-5"} /> : formatNilai(nilai)}{" "}
              <span className={memuat ? bayang + " h-3! w-16" : "text-sm font-medium text-muted-foreground"}>
                {memuat ? <span className="sr-only">Memuat ringkasan</span>
                  : total === undefined ? satuan : "/ " + formatNumber(total) + " " + satuan}
              </span>
              {total !== undefined && <span aria-hidden={memuat ? true : undefined}
                className={"rounded-full border px-2 py-0.5 text-xs font-medium " +
                  (memuat ? "border-transparent" : "border-border")}>
                {memuat ? <span className={bayang + " h-2.5! w-5"} />
                  : formatNumber(total ? Math.round(nilai * 100 / total) : 0) + "%"}
              </span>}
            </p>}
        </div>
        {(!kosong || memuat) && <div className={"col-span-2 row-start-2 grid min-w-0 gap-2 lg:col-span-1 lg:col-start-2 lg:row-start-1" +
          (acuan ? " lg:self-start" : "")}>
          {memuat ? <div aria-hidden="true" className={bayang + " h-2.5! w-full"} />
            : <div className="flex h-2.5 gap-[3px]" role="img"
              aria-label={segmen.map((s) => formatNumber(s.jumlah) + " " + s.label).join(", ")}>
              {bilahKosong && diam && !segmen.some((s) => s.jumlah > 0) && <span className="w-full rounded-full bg-muted-foreground/25" />}
              {segmen.filter((s) => s.jumlah > 0).map((s) => <span key={s.label}
                className={"min-w-1.5 rounded-full " + warna[s.warna]} style={{ flex: s.jumlah }} />)}
            </div>}
          <div aria-hidden={memuat ? true : undefined} className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
            {segmen.filter((s) => memuat || s.jumlah || !s.sembunyikanJikaNol).map((s) => <span key={s.label}
              className={"relative inline-flex items-center gap-1.5 whitespace-nowrap" + (memuat ? " invisible" : "")}>
              <span className={"size-2 rounded-full " + warna[s.warna]} />
              <strong className="font-semibold text-foreground">{formatNumber(s.jumlah)}</strong> {s.label}
              {memuat && <span className={bayang + " visible absolute inset-x-0 h-2.5!"} />}
            </span>)}
            {tambahanLegenda}
          </div>
        </div>}
        {bisaLipat && <Button {...ekspansi} type="button" variant="ghost" size="icon-sm" onClick={lipat}
          aria-hidden={memuat ? true : undefined} disabled={!!memuat}
          aria-label={"Buka atau tutup " + judul} className="col-start-2 row-start-1 self-start text-muted-foreground lg:col-start-4 lg:self-center">
          <ChevronDown className={"size-[18px] transition-transform motion-reduce:transition-none" + (buka ? " rotate-180" : "")} />
        </Button>}
        {bisaLipat && <div id={id} hidden={!buka} className="col-span-full row-start-3 lg:row-start-2">{buka && (memuat ? <KerangkaIsi tinggi={memuat.tinggiIsi} /> : children)}</div>}
        {aksi && <div className={"col-span-2 row-start-4 [&_button]:w-full lg:col-span-1 lg:col-start-3 lg:row-start-1 lg:[&_button]:w-auto" + (memuat?.aksiLaptop ? " hidden lg:block" : "")}>{memuat ? <span aria-hidden="true" className={bayang + " h-9! rounded-md lg:h-8! lg:w-32"} /> : aksi}</div>}
      </div>
    </Card>
  );
}
