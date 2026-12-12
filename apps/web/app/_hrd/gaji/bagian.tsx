import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Status } from "../../central-kitchen/_bersama/status";
import { judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { labelBulan } from "../../head-office/rekap-absen/data";
import { statusPerOrang, type PeriodeGajiTersaji } from "./data";

export function JudulGaji({ judul, bulan, kembali, status }: {
  judul: string; bulan: string; kembali?: { href: string; label: string }; status?: string;
}) {
  return <header className="grid gap-1">
    {kembali && <Link href={kembali.href} className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground">
      <ArrowLeft className="size-4" aria-hidden />{kembali.label}
    </Link>}
    <div className="flex flex-wrap items-center gap-2">
      <h1 className={judulHalaman}>{judul}</h1>
      {status && <Status nilai={status} varian="Final" />}
    </div>
    <p className="text-base text-muted-foreground">{labelBulan(bulan.slice(0, 7))}</p>
  </header>;
}

export function StatusRekapGaji({ data, id }: { data: PeriodeGajiTersaji; id: string }) {
  const { status, label, sebab } = statusPerOrang(data, id);
  return <Status nilai={label} rincian={sebab || undefined}
    varian={status === "tf1" || status === "tf2" || status === "lengkap" ? "Selesai" :
      status === "menunggu" || status === "belum_dibayar" ? "Menunggu" : "Belum diisi"} />;
}
