import type { ReactNode } from "react";
import { KartuBarangHP } from "../central-kitchen/_bersama/kartu-barang-hp";
import styles from "../head-office/data-karyawan/kartu-hp.module.css";

export function DaftarHRD({ children }: { children: ReactNode }) {
  return <KartuBarangHP className={styles.daftar}>{children}</KartuBarangHP>;
}

export function JudulBarisHRD({ nama, ringkas }: { nama: string; ringkas: string }) {
  return <span data-hrd-nama className="block whitespace-normal">
    <span className="font-medium">{nama}</span>
    <span className="hidden text-xs text-muted-foreground max-sm:block">{ringkas}</span>
  </span>;
}

export function InfoBarisHRD({ label, children }: { label: string; children: ReactNode }) {
  return <span data-hrd-info className="max-sm:flex max-sm:items-center max-sm:justify-between max-sm:gap-2">
    <span className="hidden text-xs text-muted-foreground max-sm:block">{label}</span><span>{children}</span>
  </span>;
}
