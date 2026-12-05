"use client";

import Image from "next/image";
import { useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Card } from "../../gaya/b/_ui/card";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { FormPengajuan } from "../../head-office/data-karyawan/form-pengajuan";
import { hrd, labelPengajuan } from "../../head-office/data-karyawan/data";
import { keluar } from "../sesi";

const muat = async () => {
  const [outlet, status] = await Promise.all([hrd("hrd_outlet"), hrd("hrd_status_pengajuan")]);
  return { outlet, status };
};

export default function Pendaftar() {
  const [baru, setBaru] = useState(() => typeof window !== "undefined" && new URLSearchParams(location.search).get("daftar") === "baru");
  const hasil = useMuatDaftar(muat);
  const isiForm = !!hasil.data && hasil.data.status?.status !== "Menunggu";
  const keluarAkun = <p className="text-center text-sm text-muted-foreground">Masuk dengan akun lain?{" "}
    <button type="button" onClick={() => void keluar()} className="text-foreground underline">Keluar</button>
  </p>;
  return <main className={"flex flex-col items-center gap-5 bg-muted px-4 pt-14 " + (isiForm ? "h-dvh overflow-y-auto" : "min-h-dvh pb-6 md:justify-center")}>
    <Card className={"flex w-full flex-col gap-4 p-4 " + (isiForm ? "flex-1 overflow-visible " : "") + (baru ? "max-w-4xl" : "max-w-md")}>
      <Image src="/brand/logo.png" alt="Seblak Ngambek" width={920} height={470} className="mx-auto h-auto w-28" unoptimized />
      {hasil.galat && <GalatMuat galat="Data pendaftaran belum bisa dimuat." coba={hasil.segarkan} ulangGalatBiasa />}
      {!hasil.data && !hasil.galat && <GarisMemuat />}
      {hasil.data?.status?.status === "Menunggu" && <div className="space-y-2 text-center" role="status">
        <h1 className="text-2xl font-semibold">Menunggu persetujuan</h1>
        <p className="text-sm text-muted-foreground">{labelPengajuan[hasil.data.status.jenis]} sudah dikirim ke HRD.</p>
        <Button variant="outline" onClick={() => location.reload()}>Segarkan status</Button>
      </div>}
      {isiForm && hasil.data && <>
        {hasil.data.status?.status === "Ditolak" && <p role="status" className="rounded-md bg-warning p-3 text-sm text-warning-foreground">
          Pengajuan sebelumnya ditolak. {hasil.data.status.catatan}
        </p>}
        {keluarAkun}
        <FormPengajuan key={String(baru)} jenis={baru ? "daftar_baru" : "hubungkan_akun"}
          outlet={hasil.data.outlet} selesai={hasil.segarkan} kembali={() => setBaru(!baru)} />
      </>}
    </Card>
    {!isiForm && keluarAkun}
  </main>;
}
