"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { antreAbsen, bacaAntreanAbsen, hapusAntreanAbsen } from "./antrean";
import { GalatAbsen, GalatLayananAbsen, kirimAbsen, tanggalWibAbsen, type HasilAbsen, type KirimanAbsen } from "./data";

function kunciSubjekHari(item: KirimanAbsen) {
  return item.subjek_id + ":" + tanggalWibAbsen.format(item.waktuHP);
}

export function useAntreanAbsen(akun: string, selesai: (hasil: HasilAbsen) => void) {
  const [online, setOnline] = useState(true);
  const [antrean, setAntrean] = useState<KirimanAbsen[]>([]);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [ulangi, setUlangi] = useState(0);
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
      const masukMenunggu = new Set<string>();
      for (const item of daftar) {
        if (!navigator.onLine) break;
        const kunci = kunciSubjekHari(item);
        if (item.ditolak || (item.jenis === "pulang" && masukMenunggu.has(kunci))) continue;
        try {
          const tercatat = await kirimAbsen(akun, { ...item, offline: true });
          await hapusAntreanAbsen(akun, item.id);
          hasil(tercatat);
          setGalat("");
        } catch (e) {
          if (e instanceof GalatAbsen && e.kode === "P4601") {
            await antreAbsen(akun, { ...item, tahan_pulang: e.tahanPulang ?? { pesan: e.message } });
            continue;
          }
          if (e instanceof GalatAbsen) {
            await antreAbsen(akun, { ...item, foto: new Blob(), ditolak: e.message, tahan_pulang: undefined });
            continue;
          }
          if (e instanceof GalatLayananAbsen) {
            if (item.jenis === "masuk") masukMenunggu.add(kunci);
            continue;
          }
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
  }, [akun]);

  const adaTertunda = antrean.some((item) => !item.ditolak);
  useEffect(() => {
    const mulai = window.setTimeout(() => { void kirimUlang((nilai) => sesudahKirim(nilai)); }, 0);
    return () => window.clearTimeout(mulai);
  }, [online, kirimUlang, ulangi]);

  useEffect(() => {
    if (!online || !adaTertunda) return;
    const ulang = window.setInterval(() => { void kirimUlang((nilai) => sesudahKirim(nilai)); }, 20_000);
    return () => window.clearInterval(ulang);
  }, [online, adaTertunda, kirimUlang]);

  async function kirim(kiriman: KirimanAbsen) {
    if (!akun || mengirim.current) return null;
    setSibuk(true);
    setGalat("");
    mengirim.current = true;
    try {
      // Salinan untuk kirim ulang memakai jam tombol ditekan, termasuk bila halaman tertutup sebelum ada respons.
      await antreAbsen(akun, { ...kiriman, offline: true });
      const menungguMasuk = kiriman.jenis === "pulang" && antrean.some((item) =>
        item.jenis === "masuk" && !item.ditolak && kunciSubjekHari(item) === kunciSubjekHari(kiriman));
      if (!navigator.onLine || menungguMasuk) return "tertunda";
      try {
        const diterima = await kirimAbsen(akun, kiriman);
        await hapusAntreanAbsen(akun, kiriman.id);
        return diterima;
      } catch (e) {
        if (e instanceof GalatAbsen && e.kode === "P4601") {
          await antreAbsen(akun, { ...kiriman, offline: true, tahan_pulang: e.tahanPulang ?? { pesan: e.message } });
          return "tertunda";
        }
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
      if (navigator.onLine && (kiriman.offline || antrean.some((item) => !item.ditolak))) setUlangi((versi) => versi + 1);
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
