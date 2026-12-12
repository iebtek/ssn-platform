"use client";

import Link from "next/link";
import { db } from "@ssn/db";
import { formatNumber } from "@ssn/domain";
import { Badge } from "../../gaya/b/_ui/badge";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { perluPengganti } from "../../_hrd/onboarding-data";
import { Angka, Lencana, gridAngka } from "../../central-kitchen/beranda/kartu";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Status, TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { tanggal } from "../../central-kitchen/_bersama/tanggal-ck";
import { useState, type ComponentProps } from "react";

type OutletHari = { id: string; nama: string; terjadwal: number; belum: number; lewat: number; masuk: number; telat: number; lokasi: number };
type Dashboard = {
  hari: string; dimuat: string; outlet: OutletHari[];
  foto: { jumlah: number; sejak: string | null; lokasi: number; freelance: number };
  pengajuan: Record<string, number>;
};

const tanggalLengkap = new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: "UTC" });
const tanggalPendek = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
const jamWIB = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta" });
const labelPengajuan: Record<string, string> = { izin: "perizinan", banding: "banding", kompensasi: "kompensasi" };
const namaOutlet = (id: string, nama: string) => id === "HO" || nama.startsWith(id + "-") ? nama : id + "-" + nama;

async function bacaDashboard() {
  const [hasil, pengganti] = await Promise.all([db().rpc("hrd_p48_dashboard"), perluPengganti()]);
  if (hasil.error || !hasil.data) throw new Error("Dashboard HRD belum bisa dimuat.");
  return { dashboard: hasil.data as unknown as Dashboard, pengganti };
}

function TautanAngka({ href, ...isi }: ComponentProps<typeof Angka> & { href: string }) {
  return <Link href={href} aria-label={isi.judul}
    className="block min-w-0 rounded-xl focus-visible:outline-2 focus-visible:outline-ring
      [&>[data-slot=card]]:h-full [&>[data-slot=card]]:bg-linear-to-t [&>[data-slot=card]]:from-primary/5 [&>[data-slot=card]]:to-card">
    <Angka bungkusCatatan {...isi} />
  </Link>;
}

function DashboardHRD() {
  const hasil = useMuatDaftar(bacaDashboard);
  const [page, setPage] = useState(1);
  const data = hasil.data?.dashboard;
  const pengganti = hasil.data?.pengganti ?? [];
  const outlet = data?.outlet ?? [];
  const belum = outlet.reduce((jumlah, o) => jumlah + o.belum, 0);
  const lewat = outlet.reduce((jumlah, o) => jumlah + o.lewat, 0);
  const daftarBelum = outlet.filter((o) => o.belum).map((o) => namaOutlet(o.id, o.nama) + " " + formatNumber(o.belum));
  const daftarPengganti = new Map<string, number>();
  for (const k of pengganti) {
    const tempat = namaOutlet(k.outlet_id, k.outlet_nama);
    daftarPengganti.set(tempat, (daftarPengganti.get(tempat) ?? 0) + 1);
  }
  const terlama = pengganti.filter((k) => k.status === "Sudah keluar")
    .sort((a, b) => a.tanggal_keluar.localeCompare(b.tanggal_keluar))[0];
  const umur = terlama && data ? Math.round((+tanggal(data.hari) - +tanggal(terlama.tanggal_keluar)) / 86_400_000) : 0;
  const pengajuan = Object.entries(data?.pengajuan ?? {});
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <header>
      <h1 className={judulHalaman}>Dashboard HRD</h1>
      {data && <p className="text-sm text-muted-foreground">{tanggalLengkap.format(tanggal(data.hari))}
        {" · diperbarui " + jamWIB.format(new Date(data.dimuat))}</p>}
    </header>
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} />}
    <div className={gridAngka}>
      <TautanAngka href={"/head-office/rekap-absen/" + (data ? "?belum=" + data.hari : "")}
        judul="Belum absen" nilai={data ? formatNumber(belum) : "—"} unit="orang"
        badge={lewat > 0 && <Lencana jenis="jam">{formatNumber(lewat)} lewat jam masuk</Lencana>}
        baris1={daftarBelum.join(" · ")} baris2="Terjadwal hari ini, belum masuk" />
      <TautanAngka href={"/head-office/periksa-foto/" + (data?.foto.sejak ? "?sejak=" + data.foto.sejak : "")}
        judul="Foto belum diperiksa" nilai={data ? formatNumber(data.foto.jumlah) : "—"} unit="foto"
        badge={data?.foto.sejak && <Badge variant="outline">Sejak {tanggalPendek.format(tanggal(data.foto.sejak))}</Badge>}
        baris1={data?.foto.lokasi ? formatNumber(data.foto.lokasi) + " kendala lokasi" : ""}
        baris2={"31 hari terakhir" + (data?.foto.freelance ? " · " + formatNumber(data.foto.freelance) + " shift Freelance" : "")} />
      <TautanAngka href="/head-office/verifikasi-pengajuan/" judul="Pengajuan menunggu"
        nilai={data ? formatNumber(pengajuan.reduce((jumlah, [, n]) => jumlah + n, 0)) : "—"} unit="pengajuan"
        badge={null} baris1={pengajuan.map(([jenis,n]) => formatNumber(n) + " " + labelPengajuan[jenis]).join(" · ")}
        baris2="Menunggu verifikasi HRD" />
      <TautanAngka href="/head-office/data-karyawan/?tab=pengganti" judul="Perlu pengganti"
        nilai={data ? formatNumber(pengganti.length) : "—"} unit="posisi"
        badge={terlama && <Lencana jenis="peringatan">{namaOutlet(terlama.outlet_id, terlama.outlet_nama)} · {formatNumber(umur)} hari</Lencana>}
        baris1={[...daftarPengganti].map(([tempat,n]) => tempat + " " + formatNumber(n)).join(" · ")}
        baris2="Posisi kosong atau segera kosong" />
    </div>
    <h2 className="text-base font-semibold">Absen hari ini per Outlet</h2>
    <TabelCK judul="Absen hari ini per Outlet" kolom={["Outlet", "Status", "Terjadwal", "Masuk", "Telat", "Belum", "Catatan"]}
      kolomAngka={["Terjadwal", "Masuk", "Telat", "Belum"]} page={page} setPage={setPage} toolbar={null}
      memuat={hasil.menyegarkan && !data}
      rows={outlet.map((o) => ({ id: o.id, sel: [namaOutlet(o.id, o.nama), o.belum || o.lokasi
        ? <Status key="status" nilai="Menunggu" /> : <Status key="status" nilai="Lengkap" varian="Selesai" />,
        formatNumber(o.terjadwal), formatNumber(o.masuk), formatNumber(o.telat), formatNumber(o.belum),
        o.lokasi ? formatNumber(o.lokasi) + " kendala lokasi" : "—"] }))} />
  </section>;
}

export default function Page() {
  return <AksesKomunikasi peran={["hrd","owner","manager"]}><DashboardHRD /></AksesKomunikasi>;
}
