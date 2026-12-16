"use client";

import { bolehWakilAbsen } from "../gaya/workspaces";
import { formatNamaOrang } from "@ssn/domain";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Circle } from "lucide-react";
import { useAkses, type Akses } from "../masuk/sesi";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../central-kitchen/_bersama/muat";
import { namaOutlet, type Karyawan } from "../head-office/data-karyawan/data";

import { komunikasi } from "../_hrd/komunikasi-data";
import { PengumumanBeranda } from "../_hrd/pengingat";
import { OnboardingBeranda } from "../_hrd/progres-onboarding";
import { LayarAbsen, TombolPilihTeman } from "../_hrd/absensi/depan";
import { bacaTimHariIni, jamJadwal, type AnggotaTimHariIni } from "../_hrd/absensi/data";
import { IsiTabelKosong } from "../central-kitchen/_bersama/tabel";
import { Card } from "../gaya/b/_ui/card";
import { StatusPengajuan } from "./pengajuan-saya/bersama";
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
    <div data-pengumuman-team-outlet>{crew && <PengumumanBeranda />}</div>
    {crew && kartu}
    {crew && <div data-onboarding-team-outlet><OnboardingBeranda data={onboarding} /></div>}
    {crew && !baru && onboarding !== undefined && <>
      {pilihTeman && <TombolPilihTeman pilih={pilihTeman} />}
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <TimBeranda pilihTeman={pilihTeman} />
        <PengajuanBeranda />
      </div>
    </>}
  </section>;
}
const statusTim = {
  masuk: { label: "Masuk", warna: "ring-success-foreground" },
  telat: { label: "Telat", warna: "ring-warning-foreground" },
  belum: { label: "Jadwal", warna: "ring-border" },
  libur: { label: "Libur", warna: "ring-transparent" },
} satisfies Record<AnggotaTimHariIni["status"], { label: string; warna: string }>;
const batasAvatarHP = 5;

function TimBeranda({ pilihTeman }: { pilihTeman?: () => void }) {
  const hasil = useMuatDaftar(bacaTimHariIni);
  return <Card className="@container gap-3 p-4">
    <header className="flex items-center justify-between gap-3">
      <h2 className="font-semibold">Tim hari ini</h2>
      {pilihTeman && <Link href="/outlet/absen/?pilih=teman"
        className="inline-flex items-center gap-1.5 font-medium text-action-primary hover:underline"
        onClick={(event) => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          pilihTeman();
        }}>Absen tim <ArrowRight aria-hidden className="size-4" /></Link>}
    </header>
    {hasil.galat ? <GalatMuat galat={hasil.galat} coba={hasil.muat} />
      : !hasil.data ? <GarisMemuat />
      : hasil.data.length === 0 ? <IsiTabelKosong judul="Belum ada anggota tim" />
      : <>
        <ul aria-label="Anggota tim" className="grid grid-cols-6 gap-1 sm:flex sm:flex-wrap sm:gap-3">
          {hasil.data.map((anggota, indeks) => {
            const nama = formatNamaOrang(anggota.nama);
            const status = statusTim[anggota.status];
            const jam = anggota.status !== "libur" && anggota.jam ? " " + jamJadwal(anggota.jam) : "";
            return <li key={nama + indeks} data-avatar-tim
              className={"grid min-w-0 justify-items-center gap-1 text-center sm:min-w-14" +
                (indeks >= batasAvatarHP ? " max-sm:hidden" : "")}>
              <span aria-hidden className={"grid size-8 place-items-center rounded-full bg-muted text-xs font-semibold ring-2 " + status.warna}>
                {nama.slice(0, 2).toUpperCase()}
              </span>
              <span className="w-full truncate text-xs font-medium" title={nama}>{nama}</span>
              <span className="text-xs leading-tight text-muted-foreground">{status.label}{jam}</span>
            </li>;
          })}
          {hasil.data.length > batasAvatarHP && <li className="grid justify-items-center sm:hidden">
            <span className="grid size-8 place-items-center rounded-full bg-muted text-xs font-semibold"
              aria-label={(hasil.data.length - batasAvatarHP) + " anggota lain"}>+{hasil.data.length - batasAvatarHP}</span>
          </li>}
        </ul>
        <ul aria-label="Ringkasan tim" className="flex flex-wrap gap-x-3 gap-y-1 border-t pt-2 text-xs text-muted-foreground">
          {(Object.keys(statusTim) as AnggotaTimHariIni["status"][]).map((status) => <li key={status}>
            <strong className="font-semibold text-foreground">{hasil.data!.filter((anggota) => anggota.status === status).length}</strong>{" "}
            {status === "belum" ? "belum" : statusTim[status].label.toLowerCase()}
          </li>)}
        </ul>
      </>}
  </Card>;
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
            <StatusPengajuan nilai={ajuan.status} />
          </div>
        </li>)}
      </ol>}
  </Card>;
}

function BerandaCrew({ akses }: { akses: Extract<Akses, { status: "aktif" }> }) {
  const hasil = useMuatDaftar(dataDiri);
  const onboarding = useMuatDaftar(onboardingSaya);
  const data = hasil.data;
  return <LayarAbsen periksaHO={periksaKantorPusat(akses)} bolehWakil={bolehWakilAbsen(akses.peran)}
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
