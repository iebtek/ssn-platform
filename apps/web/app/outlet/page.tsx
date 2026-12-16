"use client";

import { formatNamaOrang } from "@ssn/domain";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Circle } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { alamatLama } from "../gaya/workspaces";
import { useAkses, type Akses } from "../masuk/sesi";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../central-kitchen/_bersama/muat";
import { namaOutlet, type Karyawan } from "../head-office/data-karyawan/data";

import { komunikasi } from "../_hrd/komunikasi-data";
import { PengumumanBeranda } from "../_hrd/pengingat";
import { OnboardingBeranda } from "../_hrd/progres-onboarding";
import { LayarAbsen, TombolPilihTeman } from "../_hrd/absensi/depan";
import { IsiTabelKosong, Status } from "../central-kitchen/_bersama/tabel";
import { Card } from "../gaya/b/_ui/card";
import { daftarPengajuanSendiri, daftarSaya, namaRincian } from "./pengajuan-saya/data";
import { periksaKantorPusat } from "./akses-absensi";
import { onboardingSaya, tanggalOnboarding, type OnboardingSaya } from "../_hrd/onboarding-data";

const hari = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", weekday: "long", day: "2-digit", month: "long", year: "numeric",
});
const dataDiri = () => komunikasi<Karyawan | null>("hrd_data_diri");

function Beranda({ nama, lokasi, crew, onboarding, kartu, pilihTeman }: {
  nama: string; lokasi?: string; crew?: boolean; onboarding?: OnboardingSaya | null;
  kartu?: ReactNode; pilihTeman?: () => void;
}) {
  const dataDiri = onboarding?.langkah.find((l) => l.langkah === 1);
  const baru = onboarding && dataDiri && onboarding.langkah.some((l) => l.langkah <= 4 && !l.tuntas);
  return <section className="space-y-4">
    <header className="space-y-1">
      <h1 className="text-2xl font-bold tracking-tight">{baru ? "Selamat bergabung, " : "Halo, "}{nama}</h1>
      <p className="text-sm text-muted-foreground">{baru
        ? [lokasi ?? onboarding.outlet, onboarding.jabatan, "mulai " + tanggalOnboarding.format(new Date(dataDiri.mulai))].join(" · ")
        : hari.format(new Date()) + (lokasi ? " · " + lokasi : "")}</p>
    </header>
    {(!crew || baru) && (alamatLama ? <Button asChild variant="outline">
      <a href={alamatLama} target="_blank" rel="noopener noreferrer">Absen (Apps Script)<ArrowUpRight aria-hidden /></a>
    </Button> : <Button disabled variant="outline">Absen (Apps Script)<ArrowUpRight aria-hidden /></Button>)}
    <div data-pengumuman-team-outlet>{crew && <PengumumanBeranda />}</div>
    <div data-onboarding-team-outlet>{crew && <OnboardingBeranda data={onboarding} />}</div>
    {crew && !baru && <>
      {kartu}
      {pilihTeman && <TombolPilihTeman pilih={pilihTeman} />}
      {onboarding !== undefined && <PengajuanBeranda />}
    </>}
  </section>;
}
const tanggalPengajuan = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", weekday: "short", day: "numeric", month: "short",
});

function PengajuanBeranda() {
  const hasil = useMuatDaftar(daftarPengajuanSendiri);
  return <Card className="@container gap-3 p-4">
    <header className="flex items-center justify-between gap-3">
      <h2 className="font-semibold">Pengajuan saya</h2>
      <Link className="inline-flex items-center gap-1.5 font-medium text-action-primary hover:underline" href={daftarSaya}>
        Semua <ArrowRight aria-hidden className="size-4" />
      </Link>
    </header>
    {hasil.galat ? <GalatMuat galat={hasil.galat} coba={hasil.muat} />
      : !hasil.data ? <GarisMemuat />
      : hasil.data.length === 0 ? <IsiTabelKosong judul="Belum ada pengajuan"
          catatan="Pengajuan yang kamu kirim akan muncul di sini." />
      : <ol className="grid">
        {hasil.data.slice(0, 3).map((ajuan) => <li className="group flex min-w-0 gap-2" key={ajuan.id}>
          <div className="flex shrink-0 flex-col items-center" aria-hidden>
            <Circle className="size-4 text-action-primary" />
            <span className="w-px flex-1 bg-border group-last:hidden" />
          </div>
          <div className="min-w-0 space-y-1 pb-3 group-last:pb-0">
            <p className="wrap-anywhere font-medium">{namaRincian(ajuan)} · {tanggalPengajuan.format(new Date(ajuan.tanggal))}</p>
            <Status nilai={ajuan.status} varian={ajuan.status === "Menunggu HRD" ? "Menunggu" : ajuan.status} />
          </div>
        </li>)}
      </ol>}
  </Card>;
}

function BerandaCrew({ akses }: { akses: Extract<Akses, { status: "aktif" }> }) {
  const hasil = useMuatDaftar(dataDiri);
  const onboarding = useMuatDaftar(onboardingSaya);
  const data = hasil.data;
  return <LayarAbsen periksaHO={periksaKantorPusat(akses)} bolehWakil={akses.peran === "crew"}
    beranda={(kartu, pilihTeman) => <>
      <Beranda crew onboarding={onboarding.data} nama={formatNamaOrang(data?.nama_panggilan || data?.nama_lengkap || onboarding.data?.nama || akses.nama)}
        lokasi={data ? namaOutlet({ id: data.outlet_id, nama: data.outlet }) : undefined}
        kartu={kartu} pilihTeman={pilihTeman} />
      {hasil.galat && <GalatMuat galat="Data diri belum bisa dimuat." coba={hasil.segarkan} />}
    </>} />;
}
export default function OutletDashboard() {
  const akses = useAkses();
  if (akses.status !== "aktif") return null;
  return akses.teamOutlet ? <BerandaCrew akses={akses} /> : <Beranda nama={akses.nama} />;
}
