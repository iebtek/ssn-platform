"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { db, galatKoneksiCK } from "@ssn/db";
import { Button } from "../../gaya/b/_ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./tabel-dasar";
import styles from "./muat.module.css";

const VersiSesi = createContext(0);
export const useVersiSesiCK = () => useContext(VersiSesi);

export function SesiMuatCK({ children }: { children: ReactNode }) {
  const [versi, setVersi] = useState(0);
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
    document.addEventListener("visibilitychange", berubah);
    return () => {
      document.removeEventListener("visibilitychange", berubah);
      aktif = false;
    };
  }, []);
  return <VersiSesi.Provider value={versi}>{children}</VersiSesi.Provider>;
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
