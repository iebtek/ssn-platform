import { CalendarClock, FileText } from "lucide-react";
import { formatNamaOrang, formatNumber } from "@ssn/domain";
import { Card, CardContent, CardHeader, CardTitle } from "@ssn/ui/components/card";
import { labelHari } from "../../head-office/periksa-foto/data";
import { labelBulan } from "../../head-office/rekap-absen/data";
import { TabelKartuRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-bertab";
import { rupiahGaji, type HasilPegawai } from "./data";
import type { IsiPayslip } from "../../../../../packages/domain/src/hrd/payslip";

export const waktuTerbit = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta",
});

function NilaiGaji({ label, nilai }: { label: string; nilai: string }) {
  return <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-2">
    <dt>{label}</dt><dd className="text-right tabular-nums">{nilai}</dd>
  </div>;
}

function BagianTransfer({ tahap, baris, total, tanggal, beku }: {
  tahap: number; baris: [string, number][]; total: number | null; tanggal?: string | null; beku?: boolean;
}) {
  return <section className="grid gap-2 rounded-lg border p-3">
    <h3 className="font-semibold">Transfer {tahap}</h3>
    {beku && <p className="text-sm text-muted-foreground">Nominal transfer sudah dibekukan.</p>}
    <dl className="grid gap-1.5 text-sm">
      {!beku && baris.filter(([, nilai]) => nilai !== 0).map(([label, nilai]) =>
        <NilaiGaji key={label} label={label} nilai={rupiahGaji(nilai)} />)}
      {tanggal && <NilaiGaji label="Tanggal transfer" nilai={labelHari(tanggal)} />}
      {total !== null && <div className="border-t pt-2 font-semibold"><NilaiGaji label={"Total transfer " + tahap} nilai={rupiahGaji(total)} /></div>}
    </dl>
  </section>;
}

export function FormatPayslip({ orang, bulan, terbit, revisi, terbitPada }: {
  orang: HasilPegawai & Partial<IsiPayslip>; bulan: string; terbit: boolean; revisi?: number; terbitPada?: string;
}) {
  const c = orang.hasil?.komponen;
  const nominal = orang.nominalTercatat ?? c;
  const rincianTf1 = orang.rincianTf1Beku?.tf1 === nominal?.tf1 ? orang.rincianTf1Beku ?? c : c;
  const rincianTf1Berubah = orang.tf1Dibekukan && nominal?.tf1 !== rincianTf1?.tf1;
  return <Card role="region" aria-label="Format gaji" data-merek="seblak" className="min-w-0">
    <CardHeader>
      <CardTitle>
        {terbit ? <span className="block text-primary">SLIP GAJI KARYAWAN</span> :
          <span className="flex items-center gap-2 rounded-lg bg-muted p-3 text-sm font-medium">
            <FileText className="size-4 shrink-0" aria-hidden />Draf perhitungan · belum terbit · tidak terlihat karyawan
          </span>}
      </CardTitle>
      <p className="text-sm text-muted-foreground">Periode gaji {labelBulan(bulan.slice(0, 7))}
        {revisi && revisi > 1 ? " · Revisi " + (revisi - 1) : ""}</p>
      {terbitPada && <p className="text-sm text-muted-foreground">Terbit {waktuTerbit.format(new Date(terbitPada))} WIB</p>}
    </CardHeader>
    <CardContent className="grid min-w-0 gap-4">
      <dl className="grid gap-1.5 text-base">
        <NilaiGaji label="Nama" nilai={formatNamaOrang(orang.nama)} />
        <NilaiGaji label="ID" nilai={orang.id} />
        <NilaiGaji label="Outlet" nilai={orang.outlet} />
        <NilaiGaji label="Jabatan" nilai={orang.jabatan} />
      </dl>
      {c && rincianTf1 ? <>
        <section className="grid gap-2 rounded-lg border p-3">
          <h3 className="font-semibold">Kehadiran</h3>
          <dl className="grid gap-1.5 text-sm">
            <NilaiGaji label="Hadir" nilai={formatNumber(c.hadir) + " hari"} />
            <NilaiGaji label="Jam reguler" nilai={formatNumber(c.jamReguler) + " jam"} />
            <NilaiGaji label="Lembur" nilai={(orang.mode ?? (orang.outlet_id === "00" ? "CK" : "Outlet")) === "CK" ? formatNumber(c.menitLemburCK) + " menit"
              : formatNumber(c.hariLembur) + " hari"} />
            <NilaiGaji label="Telat berdenda" nilai={formatNumber(c.kejadianTelat) + " kali"} />
          </dl>
        </section>
        <div className="grid min-w-0 items-start gap-3 lg:grid-cols-2">
          <BagianTransfer tahap={1} tanggal={orang.tanggalTf1} total={nominal?.tf1 ?? null} beku={rincianTf1Berubah} baris={[
            ["Gaji pokok bruto", rincianTf1.gajiBruto], ["Denda telat", -rincianTf1.dendaTelat],
            ["Denda atribut", -rincianTf1.dendaAtribut], ["Gaji pokok bersih", rincianTf1.gajiPokokBersih],
          ]} />
          <BagianTransfer tahap={2} tanggal={orang.tanggalTf2} total={nominal?.tf2 ?? null} baris={[
            ["Sisa gaji pokok", c.sisaGajiPokok], ["Transport", c.transport], ["Uang makan", c.makan],
            [orang.hasil?.labelTunjangan || "Tunjangan jabatan", c.tunjanganJabatan], ["Lembur", c.tunjanganLembur],
            ["Setor tunai", c.setorTunai], ["Reward Checkpoint", c.rewardCheckpoint], ["Loyalitas", c.loyalitas],
            ["Bonus", c.bonus], ["Koreksi banding TF 2", orang.koreksiTf2 ?? 0], ["Selisih stok", -c.selisihStok], ["Potongan lain", -c.potonganLain],
          ]} />
        </div>
        <dl className="rounded-lg border bg-muted p-3 font-semibold">
          <NilaiGaji label={terbit ? "Total gaji diterima" : "Total gaji"} nilai={rupiahGaji(nominal?.total)} />
        </dl>
        {!!orang.terlambat.length && <section data-payslip-keterlambatan className="grid min-w-0 gap-2">
          <h3 className="flex items-center gap-2 font-semibold"><CalendarClock className="size-4" aria-hidden />Rincian keterlambatan</h3>
          <TabelKartuRingkas judul="Rincian keterlambatan" kolom={["Tanggal", "Menit"]} kolomAngka={["Menit"]}
            rows={orang.terlambat.map((h) => ({ id: h.tanggal, nama: labelHari(h.tanggal), sel: [formatNumber(h.menit)] }))} />
        </section>}
      </> : <>
        <p className="rounded-lg border p-3 text-sm">{orang.alasan ?? "Perhitungan belum tersedia"}.</p>
        {nominal && <dl className="grid gap-1.5 text-sm">
          <NilaiGaji label="TF 1" nilai={rupiahGaji(nominal.tf1)} />
          <NilaiGaji label="TF 2" nilai={rupiahGaji(nominal.tf2)} />
          <NilaiGaji label="Total" nilai={rupiahGaji(nominal.total)} />
        </dl>}
      </>}
    </CardContent>
  </Card>;
}
