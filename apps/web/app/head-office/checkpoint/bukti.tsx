"use client";

import { Camera, MapPin } from "lucide-react";
import { useRef } from "react";
import { Button } from "@ssn/ui/components/button";
import { db } from "@ssn/db";
import { kecilkanFoto } from "../../central-kitchen/stok-terbuang/kompres-foto";
import { pesanLogistik } from "./rpc";

export type PosisiLogistik = { lintang: number; bujur: number; akurasi: number };
export type GPSLogistik = PosisiLogistik | "gagal" | null;
export const bucketFotoLogistik = "hrd-logistik";

export async function unggahBuktiLogistik(akun: string, id: string, foto: Blob) {
  const jalur = akun + "/" + id + ".jpg";
  const { error } = await db().storage.from(bucketFotoLogistik).upload(jalur,foto,{ contentType:"image/jpeg", upsert:false });
  if (error && !("statusCode" in error && String(error.statusCode)==="409") &&
    !/already exists|duplicate/i.test(error.message)) {
    throw new Error("Foto belum bisa diunggah. Coba lagi.", { cause:error });
  }
}

export function BuktiLogistik({ label, foto, aturFoto, gps, aturGps, galat, sibuk }: {
  label: string; foto: Blob | null; aturFoto: (nilai: Blob | null) => void; gps: GPSLogistik;
  aturGps: (nilai: GPSLogistik) => void; galat: (nilai: string) => void; sibuk: boolean;
}) {
  const pilihanFoto = useRef(0);
  return <>
    <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-card p-4 text-sm">
      <Camera aria-hidden className="size-5" />{foto ? "Foto siap dikirim. Ganti foto" : label}
      <input className="sr-only" type="file" accept="image/*" capture="environment" aria-label={label} disabled={sibuk}
        onChange={async (e) => {
          const file=e.currentTarget.files?.[0];
          if (!file) return;
          const pilihan = ++pilihanFoto.current;
          aturFoto(null);
          try {
            const kecil = await kecilkanFoto(file);
            if (pilihan === pilihanFoto.current) { aturFoto(kecil); galat(""); }
          } catch (masalah) { if (pilihan === pilihanFoto.current) galat(pesanLogistik(masalah)); }
        }} />
    </label>
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" type="button" disabled={sibuk} onClick={() => {
        if (!navigator.geolocation) { aturGps("gagal"); return; }
        navigator.geolocation.getCurrentPosition(({coords}) => {
          aturGps({lintang:coords.latitude,bujur:coords.longitude,akurasi:coords.accuracy});
        }, () => aturGps("gagal"), { enableHighAccuracy:true, timeout:10_000, maximumAge:0 });
      }}><MapPin aria-hidden />Ambil lokasi</Button>
      <span className="text-sm text-muted-foreground">{gps === "gagal" ? "GPS bermasalah" : gps ? "Lokasi terbaca" : "Lokasi belum diambil"}</span>
    </div>
  </>;
}
