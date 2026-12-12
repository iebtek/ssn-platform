"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { GalatFreelance, kirimFreelance, type HasilFreelance, type KirimanFreelance } from "./data";

type Simpan = Omit<KirimanFreelance, "foto"> & { akun: string; foto: ArrayBuffer };

async function transaksi<T>(mode: IDBTransactionMode, kerja: (tabel: IDBObjectStore) => IDBRequest<T>) {
  const basis = await new Promise<IDBDatabase>((resolve, reject) => {
    const buka = indexedDB.open("ssn-antrean-freelance", 1);
    buka.onupgradeneeded = () => {
      buka.result.createObjectStore("kiriman", { keyPath: ["akun", "id"] }).createIndex("akun", "akun");
    };
    buka.onsuccess = () => resolve(buka.result);
    buka.onerror = () => reject(buka.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = basis.transaction("kiriman", mode);
      const hasil = kerja(tx.objectStore("kiriman"));
      tx.oncomplete = () => resolve(hasil.result);
      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    basis.close();
  }
}

async function baca(akun: string): Promise<KirimanFreelance[]> {
  const rows = await transaksi<Simpan[]>("readonly", (tabel) => tabel.index("akun").getAll(akun));
  return rows.sort((a, b) => a.waktuHP - b.waktuHP).map(({ foto, ...baris }) => ({
    ...baris, foto: new Blob([foto], { type: "image/jpeg" }),
  }));
}
async function simpan(akun: string, kiriman: KirimanFreelance) {
  const foto = await kiriman.foto.arrayBuffer();
  await transaksi("readwrite", (tabel) => tabel.put({ ...kiriman, foto, akun }));
}
const hapus = (akun: string, id: string) => transaksi("readwrite", (tabel) => tabel.delete([akun, id]));

export function useAntreanFreelance(akun: string, selesai: (hasil: HasilFreelance) => void) {
  const [antrean, setAntrean] = useState<KirimanFreelance[]>([]);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const mengirim = useRef(false);
  const sesudahSync = useEffectEvent(selesai);

  const sinkron = useCallback(async (hasil: (nilai: HasilFreelance) => void) => {
    if (!akun || mengirim.current) return;
    mengirim.current = true;
    try {
      const daftar = await baca(akun);
      if (navigator.onLine && daftar.some((item) => !item.ditolak)) {
        setSibuk(true);
        const tertahan = new Set<string>();
        for (const item of daftar) {
          if (!navigator.onLine) break;
          if (item.ditolak || tertahan.has(item.shift_id)) continue;
          try {
            const nilai = await kirimFreelance(akun, item, true);
            await hapus(akun, item.id);
            hasil(nilai);
            setGalat("");
          } catch (e) {
            tertahan.add(item.shift_id);
            if (e instanceof GalatFreelance && e.kode !== "P4601") {
              await simpan(akun, { ...item, foto: new Blob(), ditolak: e.message });
            } else if (e instanceof GalatFreelance) {
              setGalat(e.message);
            }
          }
        }
      }
      setAntrean(await baca(akun));
    } catch {
      setGalat("Antrean absen freelance belum bisa dibuka.");
    } finally {
      mengirim.current = false;
      setSibuk(false);
    }
  }, [akun]);

  useEffect(() => {
    const ulang = () => { void sinkron((nilai) => sesudahSync(nilai)); };
    const awal = window.setTimeout(ulang, 0);
    const berkala = window.setInterval(ulang, 20_000);
    window.addEventListener("online", ulang);
    return () => {
      window.clearTimeout(awal);
      window.clearInterval(berkala);
      window.removeEventListener("online", ulang);
    };
  }, [sinkron]);

  async function kirim(kiriman: KirimanFreelance) {
    if (!akun || mengirim.current) return null;
    mengirim.current = true;
    setSibuk(true);
    setGalat("");
    try {
      await simpan(akun, kiriman);
      if (!navigator.onLine || (kiriman.subjek.jenis === "pulang" &&
        antrean.some((item) => item.id === kiriman.shift_id && !item.ditolak))) return "tertunda" as const;
      try {
        const hasil = await kirimFreelance(akun, kiriman, false);
        await hapus(akun, kiriman.id);
        return hasil;
      } catch (e) {
        if (e instanceof GalatFreelance) {
          await hapus(akun, kiriman.id);
          throw e;
        }
        return "tertunda" as const;
      }
    } finally {
      try {
        setAntrean(await baca(akun));
      } catch {
        setGalat("Antrean absen freelance belum bisa dibuka.");
      }
      mengirim.current = false;
      setSibuk(false);
    }
  }

  async function tutup(id: string) {
    try {
      await hapus(akun, id);
      setAntrean(await baca(akun));
    } catch {
      setGalat("Pemberitahuan belum bisa dihapus.");
    }
  }

  return { antrean, galat, sibuk, kirim, tutup };
}
