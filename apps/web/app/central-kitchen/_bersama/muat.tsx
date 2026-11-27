"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { db, galatKoneksiCK } from "@ssn/db";
import { Button } from "../../gaya/b/_ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./tabel-dasar";
import { useAkses } from "../../masuk/sesi";
import { awasiCacheCK, bacaCacheDaftar, buangCacheCK, segarkanCacheDaftar } from "./cache-ck";
import styles from "./muat.module.css";

const VersiSesi = createContext(0);
export const useVersiSesiCK = () => useContext(VersiSesi);

export function SesiMuatCK({ children }: { children: ReactNode }) {
  const akses = useAkses();
  const peran = akses.status === "aktif" ? akses.peran : undefined;
  const [peranCache, setPeranCache] = useState(peran);
  const [versi, setVersi] = useState(0);
  useEffect(() => {
    if (peranCache === peran) return;
    buangCacheCK();
    const timer = window.setTimeout(() => setPeranCache(peran), 0);
    return () => window.clearTimeout(timer);
  }, [peran, peranCache]);
  useEffect(() => {
    let tersembunyi = document.hidden ? Date.now() : undefined;
    let aktif = true;
    let refresh: Promise<unknown> | undefined;
    function berubah() {
      if (document.hidden) {
        tersembunyi ??= Date.now();
      } else {
        const lama = tersembunyi;
        tersembunyi = undefined;
        if (lama === undefined || Date.now() - lama < 60_000 || refresh) return;
        refresh = Promise.resolve()
          .then(() => db().auth.refreshSession())
          .catch(() => undefined)
          .finally(() => {
            refresh = undefined;
            if (aktif) setVersi((v) => v + 1);
          });
      }
    }
    let lepasCache: (() => void) | undefined;
    try { lepasCache = awasiCacheCK(() => { if (aktif) setVersi((v) => v + 1); }); } catch { buangCacheCK(); }
    document.addEventListener("visibilitychange", berubah);
    return () => {
      lepasCache?.();
      document.removeEventListener("visibilitychange", berubah);
      aktif = false;
    };
  }, []);
  return peranCache === peran
    ? <VersiSesi.Provider key={peran} value={versi}>{children}</VersiSesi.Provider>
    : null;
}

export function useMuatDaftar<T>(ambil: () => Promise<T>, kunci?: string) {
  const sesi = useVersiSesiCK();
  const [permintaan, setPermintaan] = useState({ nomor: 0, pertahankan: false });
  type Hasil = { ambil: typeof ambil; kunci?: string; sesi: number; nomor: number; data?: T; galat?: string };
  const [hasil, setHasil] = useState<Hasil>();
  const [snapshot, setSnapshot] = useState(() => ({ kunci, sesi, data: bacaCacheDaftar<T>(kunci) }));
  if (snapshot.kunci !== kunci)
    setSnapshot({ kunci, sesi, data: bacaCacheDaftar<T>(kunci) });

  const salinan = sesi === snapshot.sesi && kunci === snapshot.kunci ? snapshot.data : undefined;
  useEffect(() => {
    let aktif = true;
    const asal = { ambil, kunci, sesi, nomor: permintaan.nomor };
    segarkanCacheDaftar(kunci, ambil).then(
      (data) => { if (aktif) setHasil({ ...asal, data }); },
      (e: unknown) => {
        if (aktif) setHasil((lama) => ({
          ...asal,
          data: permintaan.pertahankan
            ? (lama?.ambil === ambil && lama.kunci === kunci && lama.sesi === sesi ? lama.data : undefined) ?? salinan
            : undefined,
          galat: e instanceof Error ? e.message : "Gagal memuat data.",
        }));
      },
    );
    return () => { aktif = false; };
  }, [ambil, kunci, sesi, permintaan, salinan]);

  const hasilLayar = hasil?.ambil === ambil && hasil.kunci === kunci && hasil.sesi === sesi ? hasil : undefined;
  const selesai = hasilLayar?.nomor === permintaan.nomor;
  function minta(pertahankan: boolean) {
    setPermintaan((lama) => ({ nomor: lama.nomor + 1, pertahankan }));
  }
  return {
    data: selesai
      ? hasilLayar.data
      : (permintaan.pertahankan ? hasilLayar?.data : undefined)
        ?? (permintaan.nomor === 0 || permintaan.pertahankan ? salinan : undefined),
    galat: selesai ? hasilLayar.galat : undefined,
    menyegarkan: !selesai,
    muat: () => minta(false),
    segarkan: () => minta(true),
  };
}

export function GarisMemuat() {
  return (
    <>
      <span className="sr-only" role="status">Memuat dokumen…</span>
      <div className={styles.jalur} aria-hidden="true"><div className={styles.garis} /></div>
    </>
  );
}

const lebar = [70, 56, 76, 62, 67];

export function BarisKerangka({ kolom }: { kolom: string[] }) {
  return lebar.map((_, baris) => (
    <TableRow key={baris} data-kerangka>
      {kolom.map((nama, i) => (
        <TableCell key={nama + i}>
          <span aria-hidden="true" className={styles.bayang + (nama === "Status" ? " " + styles.pil : "")}
            style={nama === "Status" ? undefined : { width: lebar[(baris + i * 2) % lebar.length] + "%" }} />
        </TableCell>
      ))}
    </TableRow>
  ));
}

export function KerangkaMuat({ kolom, garis = true }: { kolom: string[]; garis?: boolean }) {
  return (
    <div className="relative min-w-0 overflow-hidden rounded-lg border">
      {garis && <GarisMemuat />}
      <Table aria-busy="true">
        <TableHeader className="bg-muted">
          <TableRow>{kolom.map((nama) => <TableHead key={nama} scope="col">{nama}</TableHead>)}</TableRow>
        </TableHeader>
        <TableBody><BarisKerangka kolom={kolom} /></TableBody>
      </Table>
    </div>
  );
}

export function GalatMuat({ galat, coba, ulangGalatBiasa }: {
  galat: string;
  coba: () => void;
  ulangGalatBiasa?: boolean;
}) {
  if (!galat.includes(galatKoneksiCK)) {
    return <p role="alert">{galat}{ulangGalatBiasa && <>{" "}<Button variant="outline" onClick={coba}>Coba lagi</Button></>}</p>;
  }
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 whitespace-normal rounded-lg border border-destructive/35 bg-destructive/5 px-4 py-3 text-left">
      <div className="space-y-0.5">
        <p className={styles.judulGalat + " font-semibold"}>Data belum berhasil dimuat</p>
        <p className="text-sm text-muted-foreground">{galatKoneksiCK}</p>
      </div>
      <Button variant="outline" onClick={coba}>Coba lagi</Button>
    </div>
  );
}
