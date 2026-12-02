import { AngkaBilah } from "./angka-bilah";
import type { ReactNode } from "react";
import { ringkasanKelas } from "./tabel";
import { TombolBilah } from "./tombol-aksi";
import styles from "./dua-kolom.module.css";

type Properti = { kepala: ReactNode; ringkasan: ReactNode } & (
  | { jenis: "acuan"; children: ReactNode; bilah?: ReactNode }
  | { jenis: "produksi"; isi: ReactNode; angka: { label: string; nilai: string }; tindakan: ReactNode }
);

export function DuaKolom(props: Properti) {
  const acuan = props.jenis === "acuan";
  return (
    <section className={styles.wadah + " flex min-w-0 flex-1 flex-col gap-4" + (acuan ? "" : " -mb-4 w-full")}
      data-tata-letak={props.jenis}>
      {props.kepala}
      <div className={styles.isi}>
        {acuan && <aside data-ringkasan className={styles.samping}>{props.ringkasan}</aside>}
        <div data-isian className="grid min-w-0 gap-4">{acuan ? props.children : props.isi}</div>
        {!acuan && <div data-ringkasan className={styles.samping}>{props.ringkasan}</div>}
      </div>
      {acuan ? props.bilah : props.tindakan && <div data-bilah className={ringkasanKelas + " " + styles.bilah}>
        <AngkaBilah className={styles.angka + " md:justify-between"} {...props.angka} />
        <TombolBilah className="md:col-span-full">{props.tindakan}</TombolBilah>
      </div>}
    </section>
  );
}

export function BilahAcuan({ label, nilai, children }: {
  label: string; nilai: string; children: ReactNode;
}) {
  return (
    <footer aria-label="Aksi acuan"
      className="sticky bottom-0 z-10 -mx-4 -mb-4 mt-auto grid gap-2 border-t bg-card px-4 pt-3 pb-[calc(--spacing(3)+env(safe-area-inset-bottom))] md:-mx-6 md:px-6">
      <AngkaBilah className={styles.angka + " md:justify-between"} label={label} nilai={nilai} />
      <TombolBilah>{children}</TombolBilah>
    </footer>
  );
}
