import { formatNamaOrang } from "@ssn/domain";
import { useCallback, useState } from "react";
import { Download } from "lucide-react";
import { db } from "@ssn/db";
import type { VersiPayslip } from "../../../../../packages/domain/src/hrd/payslip";
import { Button } from "@ssn/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@ssn/ui/components/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";
import { periodeGaji } from "../../../../../packages/domain/src/hrd/periode-gaji";
import { JudulGaji } from "../../_hrd/gaji/bagian";
import { labelTahap, rupiahGaji, statusPerOrang, urlPeriode, type PeriodeGajiTersaji } from "../../_hrd/gaji/data";
import { FormatPayslip, waktuTerbit } from "../../_hrd/gaji/format-payslip";
import { useUnduhPayslip } from "../../_hrd/gaji/unduh-payslip";
import { useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { useAkses } from "../../masuk/sesi";
import { Status } from "../../central-kitchen/_bersama/status";
import { labelHari } from "../periksa-foto/data";

export function Rincian({ bulan, data, karyawan }: { bulan: string; data?: PeriodeGajiTersaji; karyawan: string }) {
  const akses = useAkses();
  const terbaru = data?.slip[karyawan];
  const bisaRiwayat = !!terbaru && akses.status === "aktif" && ["owner", "manager", "hrd"].includes(akses.peran);
  const [pilih, setPilih] = useState("");
  const ambilRiwayat = useCallback(async () => {
    if (!bisaRiwayat) return [];
    const { data, error } = await db().rpc("hrd_p58_riwayat", { p_bulan: bulan, p_karyawan: karyawan });
    if (error) throw new Error("Riwayat payslip belum bisa dimuat.");
    return data as VersiPayslip[];
  }, [bulan, karyawan, bisaRiwayat]);
  const riwayat = useMuatDaftar(ambilRiwayat, bisaRiwayat ? "versi-payslip/" + bulan + "/" + karyawan + "/" + terbaru?.versi : undefined);
  const draf = data?.orang.find((o) => o.id === karyawan);
  const resmi = riwayat.data?.find((s) => String(s.versi) === pilih) ?? terbaru;
  const orang = resmi?.isi ?? (draf?.bolehRinci ? draf : null);
  const pdf = useUnduhPayslip();
  const tahap = orang && data ? statusPerOrang(data, karyawan) : null;
  const jadwal = periodeGaji(bulan);
  return <>
    <JudulGaji judul={"Rincian gaji" + (orang ? " · " + formatNamaOrang(orang.nama) : "")} bulan={bulan}
      kembali={{ href: urlPeriode(bulan, "rekap"), label: "Kembali ke Rekap gaji" }} />
    {data && !orang && <p role="alert" className="rounded-lg border p-3">Rincian gaji belum tersedia untuk akses ini.</p>}
    {orang && tahap && <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(15rem,20rem)]">
      <FormatPayslip orang={orang} bulan={bulan} terbit={!!resmi} revisi={resmi?.versi} terbitPada={resmi?.terbit_pada} />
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
            <div><Status nilai={resmi ? "Terbit" : "Belum terbit"}
              varian={resmi ? "Selesai" : "Belum diisi"} /></div>
            {resmi && <p className="text-sm text-muted-foreground">
              {waktuTerbit.format(new Date(resmi.terbit_pada))} WIB
            </p>}
            {!!riwayat.data && riwayat.data.length > 1 && <Pilihan label="Versi payslip" value={String(resmi?.versi ?? "")}
              ubah={setPilih} opsi={riwayat.data.map((s) => ({ value: String(s.versi),
                label: s.versi === 1 ? "Terbit pertama" : "Revisi " + (s.versi - 1) }))} />}
            {riwayat.galat && <p role="alert" className="rounded-lg border p-2 text-sm">{riwayat.galat}</p>}
            {resmi ? <Button disabled={pdf.sibuk} variant="outline" onClick={() => void pdf.unduh(bulan, resmi)}>
              <Download aria-hidden />Unduh PDF
            </Button> : <Tooltip>
              <TooltipTrigger asChild><span tabIndex={0} className="w-fit">
                <Button disabled variant="outline"><Download aria-hidden />Unduh PDF</Button>
              </span></TooltipTrigger>
              <TooltipContent>Tersedia setelah payslip terbit</TooltipContent>
            </Tooltip>}
            {pdf.galat && <p role="alert" className="rounded-lg border p-2 text-sm">{pdf.galat}</p>}
          </CardContent>
        </Card>
      </aside>
    </div>}
  </>;
}
