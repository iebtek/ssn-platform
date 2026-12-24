"use client";

import { formatNamaOrang } from "@ssn/domain";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";

import Image from "next/image";
import { useCallback, useState } from "react";
import { Check, Clock, LogOut, RefreshCw } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Card } from "../../gaya/b/_ui/card";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { FormPengajuan } from "../../head-office/data-karyawan/form-pengajuan";
import { hrd, namaOutlet, type Outlet } from "../../head-office/data-karyawan/data";
import { IsianHrd } from "../../head-office/data-karyawan/isian";
import { keluar } from "../sesi";
import { warnaLangkah } from "../../_kerangka/warna-langkah";

const muat = async () => {
  const [outlet, status, gmail] = await Promise.all([
    hrd("hrd_outlet"), hrd("hrd_status_pengajuan"), hrd("hrd_gmail_pendaftar"),
  ]);
  return { outlet, status, gmail };
};

function Keluar() {
  return <p className="text-center text-xs text-muted-foreground">Masuk dengan akun lain?{" "}
    <button type="button" onClick={() => void keluar()} className="text-foreground underline">Keluar</button>
  </p>;
}

function DataTerkirim() {
  return <section className="grid w-full max-w-[55rem] overflow-hidden rounded-xl border bg-card shadow-sm md:grid-cols-2">
    <div className="grid min-w-0 content-center gap-4 px-5 py-7 sm:px-9 sm:py-10">
      <header className="flex flex-col items-center gap-1.5 text-center">
        <Image src="/brand/logo.png" alt="Seblak Ngambek" width={920} height={470} className="mb-1.5 h-auto w-30" unoptimized />
        <h1 className="text-2xl font-semibold tracking-tight">Data kamu sudah terkirim</h1>
        <p className="text-sm text-muted-foreground">HRD akan memeriksa data yang kamu kirim.</p>
      </header>
      <ol aria-label="Status pendaftaran" className="grid grid-cols-3 gap-2 text-center text-xs">
        {["Dikirim", "HRD memeriksa", "Akun aktif"].map((label, i) => <li key={label} aria-current={i === 1 ? "step" : undefined}
          className="grid justify-items-center gap-1.5 aria-[current=step]:font-semibold">
          <span className={"grid size-7 place-items-center rounded-full border font-semibold " +
            warnaLangkah[i === 0 ? "selesai" : i === 1 ? "sekarang" : "belum"]}>
            {i === 0 ? <Check className="size-4" aria-label="Selesai" /> : i + 1}
          </span>
          <span>{label}</span>
        </li>)}
      </ol>
      <p className="flex items-start gap-2 rounded-md bg-muted p-3 text-sm text-muted-foreground">
        <Clock aria-hidden className="size-4 shrink-0" />Tidak perlu mengirim ulang. Masuk lagi dengan Gmail yang sama untuk melihat status.
      </p>
      <Button onClick={() => location.reload()}><RefreshCw aria-hidden />Segarkan status</Button>
      <Button variant="outline" onClick={() => void keluar()}><LogOut aria-hidden />Keluar</Button>
    </div>
    <div data-panel-merek className="relative hidden min-h-105 overflow-hidden bg-primary text-primary-foreground md:block">
      <Image src="/brand/maskot.png" alt="" width={320} height={320}
        className="absolute top-[46%] left-1/2 h-auto w-[46%] -translate-1/2" unoptimized />
      <div className="absolute inset-x-7 bottom-6 leading-snug">
        <p className="text-xl font-bold tracking-tight">Menunggu persetujuan</p>
        <p className="text-sm">Setelah disetujui, akunmu langsung aktif.</p>
      </div>
    </div>
  </section>;
}

function Hubungkan({ outlet, daftar, selesai }: { outlet: Outlet[]; daftar: () => void; selesai: () => void }) {
  const [lokasi, setLokasi] = useState("");
  const [nama, setNama] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const muatNama = useCallback(() => lokasi ? hrd("hrd_nama_pendaftar", { outlet_id: lokasi }) : Promise.resolve([]), [lokasi]);
  const hasil = useMuatDaftar(muatNama);
  async function kirim() {
    setSibuk(true);
    setGalat("");
    try {
      await hrd("hrd_ajukan_data", { jenis: "hubungkan_akun", outlet_id: lokasi, karyawan_id: nama, isi: {} });
      selesai();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Pengajuan belum berhasil dikirim.");
    } finally {
      setSibuk(false);
    }
  }
  return <section className="grid w-full max-w-[55rem] overflow-hidden rounded-xl border bg-card shadow-sm md:grid-cols-2">
    <div className="flex min-w-0 flex-col justify-center gap-5 px-5 py-7 sm:px-9 sm:py-10">
      <header className="flex flex-col items-center gap-1.5 text-center">
        <Image src="/brand/logo.png" alt="Seblak Ngambek" width={920} height={470} className="mb-1.5 h-auto w-30" unoptimized />
        <h1 className="text-2xl font-semibold tracking-tight">Hubungkan akunmu</h1>
        <p className="text-sm text-muted-foreground">Gmail ini belum ada di data karyawan.</p>
      </header>
      <IsianHrd nama="Outlet" nilai={lokasi} ubah={(v) => { setNama(""); setLokasi(v); }}
        pilihan={outlet.map((l) => ({ label: namaOutlet(l), value: l.id }))} />
      <IsianHrd nama="Nama" nilai={nama} ubah={setNama} pilihan={(hasil.data ?? []).map((k) => ({ label: formatNamaOrang(k.nama), value: k.id }))} />
      <p className="text-xs text-muted-foreground">Pilih namamu sendiri. HRD akan mencocokkan.</p>
      {lokasi && hasil.data?.length === 0 && <p className="text-xs text-muted-foreground">Bila namamu belum ada, pilih Saya karyawan baru.</p>}
      {hasil.galat && <GalatMuat galat="Daftar nama belum bisa dimuat." coba={hasil.segarkan} ulangGalatBiasa />}
      {galat && <p role="alert" className="rounded-md bg-warning p-3 text-sm text-warning-foreground">{galat}</p>}
      <Button disabled={sibuk || !hasil.data?.some((k) => k.id === nama)} onClick={() => void kirim()}>Kirim ke HRD</Button>
      <Button variant="outline" onClick={daftar}>Saya karyawan baru</Button>
    </div>
    <div data-panel-merek className="relative hidden min-h-105 overflow-hidden bg-primary text-primary-foreground md:block">
      <Image src="/brand/maskot.png" alt="" width={320} height={320}
        className="absolute top-[46%] left-1/2 h-auto w-[46%] -translate-1/2" unoptimized />
      <div className="absolute inset-x-7 bottom-6 leading-snug">
        <p className="text-xl font-bold tracking-tight">Menunggu HRD</p>
        <p className="text-sm">Setelah disetujui, Gmail ini tersimpan di data karyawan dan kamu langsung masuk.</p>
      </div>
    </div>
  </section>;
}

export default function Pendaftar() {
  const [baru, setBaru] = useState(() => typeof window !== "undefined" && new URLSearchParams(location.search).get("daftar") === "baru");
  const hasil = useMuatDaftar(muat);
  const [ulang, setUlang] = useState<string>();
  const status = hasil.data?.status;
  const ditolak = status?.jenis === "daftar_baru" && status.status === "Ditolak" && status.id !== ulang ? status : undefined;
  const menunggu = hasil.data?.status?.status === "Menunggu" ? hasil.data.status : undefined;
  return <main className={"grid min-h-dvh content-start justify-items-center gap-5 bg-muted px-4 pt-14 " +
    (baru && !menunggu && !ditolak ? "" : "pb-6 md:content-center")}>
    {hasil.galat && <GalatMuat galat="Data pendaftaran belum bisa dimuat." coba={hasil.segarkan} ulangGalatBiasa />}
    {!hasil.data && !hasil.galat && <GarisMemuat />}
    {menunggu && <DataTerkirim />}
    {hasil.data && !menunggu && !ditolak && (baru
      ? <Card className="flex min-h-[calc(100dvh-3.5rem)] w-full max-w-4xl flex-col gap-4 overflow-clip px-5 pt-5 pb-0 sm:px-8 sm:pt-8">
        <Image src="/brand/logo.png" alt="Seblak Ngambek" width={920} height={470} className="h-auto w-28" unoptimized />
        <FormPengajuan jenis="daftar_baru" outlet={hasil.data.outlet} gmail={hasil.data.gmail}
          selesai={hasil.segarkan} kembali={() => setBaru(false)} />
      </Card>
      : <Hubungkan outlet={hasil.data.outlet} daftar={() => setBaru(true)} selesai={hasil.segarkan} />)}
    {ditolak && <Card className="grid w-full max-w-md gap-4 p-4 sm:p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Daftar karyawan baru</h1>
        {ditolak.nama_lengkap && <p className="text-sm text-muted-foreground">
          {[formatNamaOrang(ditolak.nama_lengkap), ditolak.jabatan].filter(Boolean).join(" · ")}
        </p>}
      </header>
      <PesanInduk gagal><div>
        <p className="font-semibold">Pendaftaran ditolak HRD</p>
        <p>Alasan: {ditolak.catatan}</p>
      </div></PesanInduk>
      <div>
        <p className="font-semibold">Perbaiki data</p>
        <p className="text-sm text-muted-foreground">Lengkapi lalu kirim ulang.</p>
      </div>
      <Button onClick={() => { setBaru(true); setUlang(ditolak.id); }}>Kirim ulang</Button>
    </Card>}
    {status?.jenis === "hubungkan_akun" && status.status === "Ditolak" && <p role="status" className="rounded-md bg-warning p-3 text-sm text-warning-foreground">
      Pengajuan sebelumnya ditolak. {status.catatan}
    </p>}
    {!menunggu && !baru && <Keluar />}
  </main>;
}
