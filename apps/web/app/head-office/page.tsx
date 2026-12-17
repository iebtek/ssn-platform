"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, ChevronRight, CircleCheck, Clock, LockKeyhole, TriangleAlert, Truck } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { areaPeran, headOffice, menuItems } from "../gaya/workspaces";
import { Badge } from "../gaya/b/_ui/badge";
import { Card } from "../gaya/b/_ui/card";
import { gradasiKartuRingkas } from "../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { hariIni, tanggal } from "../central-kitchen/_bersama/tanggal-ck";
import { useAkses, type Akses } from "../masuk/sesi";
import { formatAngka, kartuHO, useAngkaHO } from "./beranda/data";

const wib = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta" });
const tanggalLengkap = new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: "UTC" });

const pintasanHO = [
  { label: "Beranda HRD", path: "/head-office/dashboard-hrd/" },
  { label: "Data Karyawan", path: "/head-office/data-karyawan/" },
  { label: "Periode gaji", path: "/head-office/periode-gaji/" },
  { label: "Pembayaran Supplier", path: "/head-office/pembayaran-supplier/" },
  { label: "Pembayaran karyawan", path: "/head-office/transfer-karyawan/" },
  { label: "Pengaturan Wallet", path: "/head-office/pengaturan-wallet/" },
];

function BerandaHO({ peran, teamOutlet, bolehKompensasi }: Extract<Akses, { status: "aktif" }>) {
  const tujuan = useMemo(() => {
    const kantor = areaPeran(peran, teamOutlet, bolehKompensasi).find(({ slug }) => slug === headOffice.slug);
    return new Set(kantor ? menuItems(kantor).map(({ path }) => path) : []);
  }, [peran, teamOutlet, bolehKompensasi]);
  const hasil = useAngkaHO(peran, tujuan);
  const logistik = hasil?.kartu.logistik;
  const hari = (logistik && logistik !== "gagal" && logistik.tanggal) || hariIni();

  return <section aria-labelledby="judul-beranda-ho" className="flex min-w-0 flex-1 flex-col gap-3 lg:gap-4">
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h1 id="judul-beranda-ho" className="text-xl font-bold tracking-tight lg:text-2xl">Beranda Head Office</h1>
      <p className="text-sm text-muted-foreground" suppressHydrationWarning>
        {tanggalLengkap.format(tanggal(hari))}
        {hasil?.waktu && ` · diperbarui ${wib.format(hasil.waktu)} WIB`}
      </p>
    </div>
    <h2 className="text-base font-semibold">Perlu tindakan hari ini</h2>
    <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
      {kartuHO.map(({ id, judul, path, query, label, deskripsi, satuan }) => {
        const boleh = tujuan.has(path);
        const nilai = hasil?.kartu[id];
        const alasan = "akses-ho-" + id;
        const angka = boleh && nilai && nilai !== "gagal" ? formatAngka(nilai) : "—";
        const lencana = nilai === "gagal" ? "Gagal dimuat" : !nilai ? "Memuat"
          : id === "hrd" ? `${angka} menunggu` : id === "finance" ? `${angka} belum dibayar` : `${angka} ${satuan}`;
        const selesai = nilai && nilai !== "gagal" && (id === "logistik" ? nilai.jumlah === nilai.total : nilai.jumlah === 0);
        const Ikon = selesai ? CircleCheck : nilai === "gagal" ? TriangleAlert : id === "logistik" ? Truck : Clock;
        return <Card key={id} role="region" aria-label={judul} aria-describedby={boleh ? undefined : alasan}
          className={"min-h-44 min-w-0 gap-2 rounded-xl p-3 shadow-md lg:min-h-51 lg:p-4 " + (boleh ? gradasiKartuRingkas : "bg-muted")}>
          <div className="flex flex-wrap items-center justify-between gap-1">
            <h3 className="text-sm font-semibold">{judul}</h3>
            {boleh ? <Badge variant="secondary" className={selesai ? "bg-success text-success-foreground"
              : nilai && (id !== "logistik" || nilai === "gagal") ? "bg-warning text-warning-foreground" : undefined}>
              <Ikon aria-hidden="true" />{lencana}
            </Badge> : <Badge variant="outline" className="bg-muted text-foreground">
              <LockKeyhole aria-hidden="true" /><span className={id === "maintenance" ? "sr-only lg:not-sr-only" : undefined}>Terkunci</span>
            </Badge>}
          </div>
          <p className="flex flex-wrap items-baseline gap-x-1 text-2xl leading-tight font-semibold tabular-nums lg:text-3xl">
            {angka}{nilai && nilai !== "gagal" && <small className="text-xs font-medium text-muted-foreground">{satuan}</small>}
          </p>
          <p id={alasan} className="text-xs text-muted-foreground lg:text-sm">
            {!boleh ? "Tidak ada akses" : nilai === "gagal" ? "Data belum bisa dimuat" : nilai ? deskripsi : "Memuat data…"}
          </p>
          {boleh ? <Button variant="outline" asChild className="mt-auto h-auto min-h-9 gap-1.5 py-1 whitespace-normal has-[>svg]:px-2 lg:self-end">
            <Link href={path + query} prefetch={false}>{label}<ArrowRight aria-hidden="true" /></Link>
          </Button> : <Button variant="outline" disabled aria-disabled="true" aria-label={label + " · " + judul}
            aria-describedby={alasan}
            className="mt-auto h-auto min-h-9 gap-1.5 bg-muted py-1 whitespace-normal text-muted-foreground disabled:opacity-100 has-[>svg]:px-2 lg:self-end">
            {label}<LockKeyhole aria-hidden="true" />
          </Button>}
        </Card>;
      })}
    </div>
    <Card className="p-4 shadow-md">
      <nav aria-labelledby="akses-lainnya-ho" className="grid gap-2">
        <h2 id="akses-lainnya-ho" className="text-base font-semibold">Akses lainnya</h2>
        <ul className="grid grid-cols-2 gap-2 lg:grid-cols-3">
          {pintasanHO.map(({ label, path }) => {
            const href = path === "/head-office/pembayaran-supplier/" && peran === "purchasing" ? path + "?tab=laporan" : path;
            return <li key={path} className="min-w-0">
              {tujuan.has(path) ?
                <Button variant="outline" asChild className="h-full min-h-9 w-full justify-between gap-1 px-2 py-1 text-left text-xs whitespace-normal">
                  <Link href={href} prefetch={false}>{label}<ChevronRight aria-hidden="true" /></Link>
                </Button> :
                <Button variant="outline" disabled aria-disabled="true" aria-describedby="alasan-pintasan-ho"
                  className="h-full min-h-9 w-full justify-between gap-1 bg-muted px-2 py-1 text-left text-xs whitespace-normal text-muted-foreground disabled:opacity-100">
                  {label}<LockKeyhole aria-hidden="true" />
                </Button>}
            </li>;
          })}
        </ul>
        <span id="alasan-pintasan-ho" className="sr-only">Tidak ada akses</span>
      </nav>
    </Card>
  </section>;
}

export default function HeadOfficeDashboard() {
  const akses = useAkses();
  return akses.status === "aktif" ? <BerandaHO key={akses.peran} {...akses} /> : null;
}
