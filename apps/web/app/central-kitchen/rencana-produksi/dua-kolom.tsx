import type { ReactNode } from "react";
import { ringkasanKelas } from "../_bersama/tabel";
import styles from "./dua-kolom.module.css";

export function DuaKolom({ kepala, isi, ringkasan, angka, tindakan }: {
  kepala: ReactNode; isi: ReactNode; ringkasan: ReactNode; angka: ReactNode; tindakan: ReactNode;
}) {
  return <section className={styles.wadah + " grid min-w-0 flex-1 content-start gap-4"}>
    {kepala}
    <div className={styles.isi}>
      <div data-isian className="grid min-w-0 gap-4">{isi}</div>
      <div data-ringkasan className={styles.samping}>{ringkasan}</div>
    </div>
    <div data-bilah className={ringkasanKelas + " " + styles.bilah}>
      <div data-angka-bilah className={styles.angka + " text-sm font-medium"}>{angka}</div>
      <div className={styles.tombol}>{tindakan}</div>
    </div>
  </section>;
}
