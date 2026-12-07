"use client";

import { ArrowUpRight } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { alamatLama } from "../gaya/workspaces";
import { useAkses } from "../masuk/sesi";
import { GalatMuat, useMuatDaftar } from "../central-kitchen/_bersama/muat";
import { namaOutlet, type Karyawan } from "../head-office/data-karyawan/data";

import { komunikasi } from "../_hrd/komunikasi-data";
import { PengumumanBeranda } from "../_hrd/pengingat";
import { OnboardingBeranda } from "../_hrd/progres-onboarding";

const hari = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", weekday: "long", day: "2-digit", month: "long", year: "numeric",
});
const dataDiri = () => komunikasi<Karyawan | null>("hrd_data_diri");

function Beranda({ nama, lokasi, crew }: { nama: string; lokasi?: string; crew?: boolean }) {
  return <section className="space-y-4">
    <header className="space-y-1">
      <h1 className="text-2xl font-bold tracking-tight">Halo, {nama}</h1>
      <p className="text-sm text-muted-foreground">{hari.format(new Date())}{lokasi && " · " + lokasi}</p>
    </header>
    {alamatLama ? <Button asChild variant="outline">
      <a href={alamatLama} target="_blank" rel="noopener noreferrer">Absen (Apps Script)<ArrowUpRight aria-hidden /></a>
    </Button> : <Button disabled variant="outline">Absen (Apps Script)<ArrowUpRight aria-hidden /></Button>}
    <div data-pengumuman-team-outlet>{crew && <PengumumanBeranda />}</div>
    <div data-onboarding-team-outlet>{crew && <OnboardingBeranda />}</div>
  </section>;
}
function BerandaCrew({ nama }: { nama: string }) {
  const hasil = useMuatDaftar(dataDiri);
  const data = hasil.data;
  return <>
    <Beranda crew nama={data?.nama_panggilan || data?.nama_lengkap || nama}
      lokasi={data ? namaOutlet({ id: data.outlet_id, nama: data.outlet }) : undefined} />
    {hasil.galat && <GalatMuat galat="Data diri belum bisa dimuat." coba={hasil.segarkan} />}
  </>;
}
export default function OutletDashboard() {
  const akses = useAkses();
  if (akses.status !== "aktif") return null;
  return akses.teamOutlet ? <BerandaCrew nama={akses.nama} /> : <Beranda nama={akses.nama} />;
}
