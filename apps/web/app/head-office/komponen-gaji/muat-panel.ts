"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export class AksesKomponenGajiDitolak extends Error {}

export function useMuatPanel<T>(aktif: boolean, ambil: () => Promise<T>, cakupan?: string) {
  const pencabutan = useRef(0);
  const [nomor, setNomor] = useState(0);
  const permintaan = useMemo(() => ({ aktif, ambil, cakupan, nomor }), [aktif, ambil, cakupan, nomor]);
  const [hasil, setHasil] = useState<{ permintaan: typeof permintaan; data?: T; galat?: Error }>();

  useEffect(() => {
    if (!permintaan.aktif) return;
    let berlaku = true;
    const sebelum = pencabutan.current;
    void permintaan.ambil().then(
      (data) => { if (berlaku && sebelum === pencabutan.current) setHasil({ permintaan, data }); },
      (error: unknown) => {
        if (!berlaku || sebelum !== pencabutan.current) return;
        const galat = error instanceof Error ? error : new Error("Gagal memuat data.");
        setHasil((lama) => ({
          permintaan,
          data: galat instanceof AksesKomponenGajiDitolak || lama?.permintaan.cakupan !== permintaan.cakupan
            ? undefined : lama?.data,
          galat,
        }));
      },
    );
    return () => { berlaku = false; };
  }, [permintaan]);

  const selesai = hasil?.permintaan === permintaan;
  const aksesDitolak = hasil?.galat instanceof AksesKomponenGajiDitolak;
  return {
    data: hasil?.permintaan.cakupan === cakupan ? hasil?.data : undefined,
    galat: selesai || aksesDitolak ? hasil?.galat?.message : undefined,
    aksesDitolak,
    menyegarkan: !selesai && !aksesDitolak,
    segarkan: () => setNomor((lama) => lama + 1),
    cabutAkses: (galat: AksesKomponenGajiDitolak) => {
      pencabutan.current += 1;
      setHasil({ permintaan, galat });
    },
  };
}
