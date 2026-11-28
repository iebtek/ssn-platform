import type { ReactNode } from "react";
import { ringkasanKelas } from "../_bersama/tabel";
import styles from "./dua-kolom.module.css";

export function DuaKolom({ kepala, isi, ringkasan, angka, tindakan }: {
  kepala: ReactNode; isi: ReactNode; ringkasan: ReactNode; angka: { label: string; nilai: string }; tindakan: ReactNode;
}) {
  return <section className={styles.wadah + " -mb-4 flex w-full min-w-0 flex-1 flex-col gap-4"}>
    {kepala}
    <div className={styles.isi}>
      <div data-isian className="grid min-w-0 gap-4">{isi}</div>
      <div data-ringkasan className={styles.samping}>{ringkasan}</div>
    </div>
    {tindakan && <div data-bilah className={ringkasanKelas + " " + styles.bilah}>
      <p data-angka-bilah className={styles.angka + " flex items-center justify-between gap-x-2"}>
        <span className="text-sm">{angka.label}</span>
        <output className="text-right text-xl font-bold tabular-nums">{angka.nilai}</output>
      </p>
      <div className={styles.tombol}>{tindakan}</div>
    </div>}
  </section>;
}
