import { CircleCheck, Clock3 } from "lucide-react";
import { formatNumber } from "@ssn/domain";
import { Card } from "../../gaya/b/_ui/card";
import { gradasiKartuRingkas } from "./kartu-ringkas-hari-ini";
import styles from "./muat.module.css";

type RingkasanKehadiran = {
  hadir: number;
  telat: number;
  menitTelat: number;
  alpa: number;
  izin: number;
  sakit: number;
  menit: number;
};

export function KartuRingkasKehadiran({ total, memuat }: { total: RingkasanKehadiran; memuat: boolean }) {
  const tepatWaktu = total.hadir - total.telat;
  const nilaiAbsen = [
    { label: "Alpa", nilai: total.alpa }, { label: "Izin", nilai: total.izin }, { label: "Sakit", nilai: total.sakit },
  ];
  const angka = "text-2xl leading-none font-semibold tabular-nums";
  const ikon = "size-3.5 text-primary";
  const bayang = styles.bayang + " m-0! inline-block h-5! w-7! min-w-0! rounded-full align-middle";
  return <Card role="region" aria-label="Ringkasan rekap absen" aria-busy={memuat || undefined}
    className={"@container gap-0 px-4 py-3.5 shadow-md " + gradasiKartuRingkas}>
    <div className="grid grid-cols-2 items-center gap-y-3 @min-2xl:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_auto] @min-2xl:gap-x-5">
      <div role="region" aria-label="Hadir" className="grid gap-1.5">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold"><CircleCheck aria-hidden className={ikon} />Hadir</span>
        <span className={angka}>{memuat ? <span aria-hidden className={bayang} /> : formatNumber(total.hadir)}{" "}
          <span className="text-sm font-medium text-muted-foreground">hari</span></span>
      </div>
      <div className="col-span-2 row-start-2 grid min-w-0 gap-1.5 @min-2xl:col-span-1 @min-2xl:col-start-2 @min-2xl:row-start-1">
        <div aria-hidden className="flex h-2.5 gap-1">
          {memuat || total.hadir === 0
            ? <span className="w-full rounded-full bg-muted-foreground/25" />
            : <>
              {tepatWaktu > 0 && <span className="rounded-full bg-success-foreground" style={{ flex: tepatWaktu }} />}
              {total.telat > 0 && <span className="relative overflow-hidden rounded-full bg-warning-foreground"
                style={{ flex: total.telat }}>
                <span className="absolute inset-0 bg-[repeating-linear-gradient(125deg,transparent_0_4px,currentColor_4px_6px)] text-background/25" />
              </span>}
            </>}
        </div>
        <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground @min-2xl:justify-start">
          <span><i aria-hidden className="mr-1.5 inline-block size-2 rounded-full bg-success-foreground" />
            <strong className="text-foreground">{formatNumber(tepatWaktu)}</strong> tepat waktu</span>
          <span><i aria-hidden className="mr-1.5 inline-block size-2 rounded-full bg-warning-foreground" />
            Telat <strong className="text-foreground">{formatNumber(total.telat)} kali</strong> · {formatNumber(total.menitTelat)} mnt</span>
        </div>
      </div>
      <dl className="col-span-2 row-start-3 grid grid-cols-3 divide-x border-t pt-2.5 text-center @min-2xl:col-span-1 @min-2xl:col-start-3 @min-2xl:row-start-1 @min-2xl:divide-none @min-2xl:border-x @min-2xl:border-t-0 @min-2xl:pt-0">
        {nilaiAbsen.map(({ label, nilai }) => <div key={label} className="grid gap-1">
          <dt className="text-[13px] text-muted-foreground">{label}</dt>
          <dd className="text-xl leading-none font-semibold tabular-nums">{memuat ? <span aria-hidden className={bayang} /> : formatNumber(nilai)}</dd>
        </div>)}
      </dl>
      <div role="region" aria-label="Total jam" className="col-start-2 row-start-1 grid justify-items-end gap-1.5 @min-2xl:col-start-4">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold"><Clock3 aria-hidden className={ikon} />Total jam</span>
        <span className={angka}>{memuat ? <span aria-hidden className={bayang} /> : <>
          {formatNumber(Math.floor(total.menit / 60))} <span className="text-sm font-medium text-muted-foreground">j</span>{" "}
          {formatNumber(total.menit % 60)} <span className="text-sm font-medium text-muted-foreground">m</span>
        </>}</span>
      </div>
    </div>
  </Card>;
}
