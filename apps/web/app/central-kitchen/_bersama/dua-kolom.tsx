import { AngkaBilah } from "./angka-bilah";
import type { ReactNode } from "react";
import { BilahAksi, type TindakanBilah } from "./bilah-aksi";
import styles from "./dua-kolom.module.css";

type Properti = { kepala: ReactNode; ringkasan: ReactNode } & (
  | { jenis: "acuan"; children: ReactNode; bilah?: ReactNode }
  | { jenis: "produksi"; isi: ReactNode; angka: { label: string; nilai: string }; tindakan: TindakanBilah | null }
);

export function DuaKolom(props: Properti) {
  const acuan = props.jenis === "acuan";
  return (
    <section className={styles.wadah + " flex min-w-0 flex-1 flex-col gap-4" + (acuan ? "" : " w-full has-[[data-bilah-aksi]]:-mb-4")}
      data-tata-letak={props.jenis}>
      {props.kepala}
      <div className={styles.isi}>
        {acuan && <aside data-ringkasan className={styles.samping}>{props.ringkasan}</aside>}
        <div data-isian className="grid min-w-0 gap-4">{acuan ? props.children : props.isi}</div>
        {!acuan && <div data-ringkasan className={styles.samping}>{props.ringkasan}</div>}
      </div>
      {acuan ? props.bilah : props.tindakan && <BilahAksi jenis="produksi" className={styles.bilah}
        ringkasan={<AngkaBilah className={styles.angka + " md:justify-between"} {...props.angka} />}
        {...props.tindakan} />}
    </section>
  );
}

export function BilahAcuan({ label, nilai, ...tindakan }: TindakanBilah & { label: string; nilai: string }) {
  return <BilahAksi jenis="acuan" label="Aksi acuan"
    ringkasan={<AngkaBilah className={styles.angka + " md:justify-between"} label={label} nilai={nilai} />}
    {...tindakan} />;
}
