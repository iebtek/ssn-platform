"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { antreAbsen, bacaAntreanAbsen, hapusAntreanAbsen } from "./antrean";
import { GalatAbsen, kirimAbsen, type HasilAbsen, type KirimanAbsen } from "./data";

export function useAntreanAbsen(akun: string, pengumuman: number, selesai: (hasil: HasilAbsen) => void) {
  const [online, setOnline] = useState(true);
  const [antrean, setAntrean] = useState<KirimanAbsen[]>([]);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const mengirim = useRef(false);
  const sesudahKirim = useEffectEvent(selesai);

  useEffect(() => {
    const ubah = () => setOnline(navigator.onLine);
    window.addEventListener("online", ubah);
    window.addEventListener("offline", ubah);
    const mulai = window.setTimeout(ubah, 0);
    return () => {
      window.clearTimeout(mulai);
      window.removeEventListener("online", ubah);
      window.removeEventListener("offline", ubah);
    };
  }, []);

  const kirimUlang = useCallback(async (hasil: (nilai: HasilAbsen) => void) => {
    if (!akun || mengirim.current) return;
    mengirim.current = true;
    setSibuk(true);
    try {
      const daftar = await bacaAntreanAbsen(akun);
      setAntrean(daftar);
      for (const item of daftar) {
        if (!navigator.onLine) break;
        if (item.ditolak || (item.jenis === "pulang" && pengumuman)) continue;
        try {
          const tercatat = await kirimAbsen(akun, item);
          await hapusAntreanAbsen(akun, item.id);
          hasil(tercatat);
          setGalat("");
        } catch (e) {
          if (e instanceof GalatAbsen && e.kode === "P4601") {
            setGalat(e.message);
            continue;
          }
          if (e instanceof GalatAbsen) {
            await antreAbsen(akun, { ...item, foto: new Blob(), ditolak: e.message });
            continue;
          }
          if (navigator.onLine) setGalat("Absen masih tertunda. Coba kirim ulang.");
          break;
        }
      }
      setAntrean(await bacaAntreanAbsen(akun));
    } catch {
      setGalat("Antrean absen di perangkat belum bisa dibuka.");
    } finally {
      mengirim.current = false;
      setSibuk(false);
    }
  }, [akun, pengumuman]);

  useEffect(() => {
    const mulai = window.setTimeout(() => { void kirimUlang((nilai) => sesudahKirim(nilai)); }, 0);
    return () => window.clearTimeout(mulai);
  }, [online, kirimUlang]);

  async function kirim(kiriman: KirimanAbsen) {
    if (!akun || mengirim.current) return null;
    setSibuk(true);
    setGalat("");
    mengirim.current = true;
    try {
      await antreAbsen(akun, kiriman);
      if (!navigator.onLine) return "tertunda";
      try {
        const diterima = await kirimAbsen(akun, kiriman);
        await hapusAntreanAbsen(akun, kiriman.id);
        return diterima;
      } catch (e) {
        if (e instanceof GalatAbsen) {
          await hapusAntreanAbsen(akun, kiriman.id);
          throw e;
        }
        return "tertunda";
      }
    } finally {
      try {
        setAntrean(await bacaAntreanAbsen(akun));
      } catch {
        setGalat("Antrean absen di perangkat belum bisa dibuka.");
      }
      mengirim.current = false;
      setSibuk(false);
    }
  }

  async function hapusDitolak(id: string) {
    try {
      await hapusAntreanAbsen(akun, id);
      setAntrean(await bacaAntreanAbsen(akun));
    } catch {
      setGalat("Pemberitahuan belum bisa dihapus dari perangkat.");
    }
  }
  return { online, antrean, galat, sibuk, kirim, ulang: () => kirimUlang(selesai), hapusDitolak };
}
