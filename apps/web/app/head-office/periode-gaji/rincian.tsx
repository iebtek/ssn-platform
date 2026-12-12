import { Download } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@ssn/ui/components/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";
import { periodeGaji } from "../../../../../packages/domain/src/hrd/periode-gaji";
import { JudulGaji } from "../../_hrd/gaji/bagian";
import { labelTahap, rupiahGaji, statusPerOrang, urlPeriode, type PeriodeGajiTersaji } from "../../_hrd/gaji/data";
import { FormatPayslip } from "../../_hrd/gaji/format-payslip";
import { Status } from "../../central-kitchen/_bersama/status";
import { labelHari } from "../periksa-foto/data";

export function Rincian({ bulan, data, karyawan }: { bulan: string; data?: PeriodeGajiTersaji; karyawan: string }) {
  const draf = data?.orang.find((o) => o.id === karyawan);
  const resmi = draf && data?.slip[karyawan];
  const orang = resmi?.isi ?? (draf?.bolehRinci ? draf : null);
  const tahap = orang && data ? statusPerOrang(data, karyawan) : null;
  const jadwal = periodeGaji(bulan);
  return <>
    <JudulGaji judul={"Rincian gaji" + (orang ? " · " + orang.nama : "")} bulan={bulan}
      kembali={{ href: urlPeriode(bulan, "rekap"), label: "Kembali ke Rekap gaji" }} />
    {data && !orang && <p role="alert" className="rounded-lg border p-3">Rincian gaji belum tersedia untuk akses ini.</p>}
    {orang && tahap && <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(15rem,20rem)]">
      <FormatPayslip orang={orang} bulan={bulan} terbit={!!resmi} />
      <aside className="grid min-w-0 content-start gap-3">
        <Card role="region" aria-label="Transfer">
          <CardHeader><CardTitle>Transfer</CardTitle></CardHeader>
          <CardContent className="grid gap-3">
            {[{ tahap: tahap.tf1, label: "TF 1", tanggal: jadwal.tf1 }, { tahap: tahap.tf2, label: "TF 2", tanggal: jadwal.tf2 }]
              .map(({ tahap, label, tanggal }) => <div key={label} className="grid gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm">{label} · {labelHari(tanggal)}</span>
                  <Status nilai={labelTahap(tahap)} rincian={tahap?.sebab} varian={tahap?.status === "dibayar"
                    ? "Selesai" : tahap ? "Menunggu" : "Belum diisi"} />
                </div>
                {tahap?.status === "dibayar" && tahap.nominal != null && <p className="text-sm text-muted-foreground">
                  Nominal resmi <strong className="font-semibold text-foreground tabular-nums">{rupiahGaji(tahap.nominal)}</strong>
                </p>}
              </div>)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Payslip</CardTitle></CardHeader>
          <CardContent className="grid gap-3">
            <div><Status nilai={resmi ? (resmi.versi > 1 ? "Terbit · Revisi" : "Terbit") : "Belum terbit"}
              varian={resmi ? "Selesai" : "Belum diisi"} /></div>
            {resmi && <p className="text-sm text-muted-foreground">{labelHari(resmi.terbit_pada.slice(0, 10))}</p>}
            <Tooltip>
              <TooltipTrigger asChild><span tabIndex={0} className="w-fit">
                <Button disabled variant="outline"><Download aria-hidden />Unduh PDF</Button>
              </span></TooltipTrigger>
              <TooltipContent>{resmi ? "PDF belum tersedia" : "Tersedia setelah payslip terbit"}</TooltipContent>
            </Tooltip>
          </CardContent>
        </Card>
      </aside>
    </div>}
  </>;
}
