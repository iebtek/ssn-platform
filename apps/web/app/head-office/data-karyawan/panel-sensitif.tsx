"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Card } from "../../gaya/b/_ui/card";
import { kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { namaPeran, waktuAkun, type BukaTerakhir, type Isi } from "./data";

export const labelSensitif = { nik: "NIK", nomor_rekening: "Nomor rekening", email_login: "Email akun login" };

export function useNilaiSementara(ambil: () => Promise<Isi | null>, selesai?: () => void) {
  const [nilai, setNilai] = useState<Isi>();
  const [menunggu, setMenunggu] = useState(false);
  const [galat, setGalat] = useState(false);
  const nomor = useRef(0);
  const aktif = useRef(false);
  const timer = useRef<number>(undefined);
  const hapus = useCallback(() => {
    nomor.current++;
    window.clearTimeout(timer.current);
  }, []);
  const samarkan = useCallback(() => {
    hapus();
    setNilai(undefined);
    setMenunggu(false);
    setGalat(false);
  }, [hapus]);
  useLayoutEffect(() => {
    aktif.current = true;
    const tersembunyi = () => { if (document.hidden) samarkan(); };
    document.addEventListener("visibilitychange", tersembunyi);
    window.addEventListener("pagehide", samarkan);
    return () => {
      aktif.current = false;
      hapus();
      document.removeEventListener("visibilitychange", tersembunyi);
      window.removeEventListener("pagehide", samarkan);
    };
  }, [hapus, samarkan]);

  async function alihkan() {
    if (nilai || menunggu) { samarkan(); return; }
    if (document.hidden) return;
    const operasi = ++nomor.current;
    setMenunggu(true);
    setGalat(false);
    try {
      const isi = await ambil();
      if (aktif.current && isi) selesai?.();
      if (operasi !== nomor.current || document.hidden) return;
      if (!isi) { setGalat(true); return; }
      setNilai(isi);
      timer.current = window.setTimeout(samarkan, 120_000);
    } catch {
      if (operasi === nomor.current) setGalat(true);
    } finally {
      if (operasi === nomor.current) setMenunggu(false);
    }
  }
  return { nilai, menunggu, galat, alihkan };
}

export function PanelSensitif({ samar, ambil, selesai, terakhir }: {
  samar: Partial<Isi>; ambil: () => Promise<Isi | null>; selesai?: () => void; terakhir?: BukaTerakhir | null;
}) {
  const { nilai, menunggu, galat, alihkan } = useNilaiSementara(ambil, selesai);
  const tersamar = !nilai && !menunggu;
  const Ikon = tersamar ? Eye : EyeOff;
  return <Card className={kartuIsian + " gap-3"} aria-label="Data sensitif">
    <div className="flex items-start justify-between gap-3">
      <h2 className="font-semibold">Data sensitif</h2>
      <Button type="button" variant="outline" size="icon"
        className="[&_svg]:size-3.5"
        aria-label={tersamar ? "Tampilkan data sensitif" : "Samarkan data sensitif"}
        onClick={() => void alihkan()}><Ikon aria-hidden /></Button>
    </div>
    <dl className="grid gap-3 sm:grid-cols-3" aria-busy={menunggu}>
      {Object.entries(labelSensitif).map(([bidang, label]) => <div key={bidang} className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="wrap-anywhere text-sm" data-nilai-sensitif={bidang}>{(nilai ?? samar)[bidang] || "Belum tersedia"}</dd>
      </div>)}
    </dl>
    {terakhir !== undefined && <p className="text-sm text-muted-foreground">
      Terakhir dilihat oleh {terakhir ? namaPeran(terakhir.peran) + " · " + waktuAkun(terakhir.waktu) : "—"}
    </p>}
    {galat && <PesanInduk gagal>Data sensitif belum bisa dibuka. Coba lagi.</PesanInduk>}
  </Card>;
}
