import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import "./lembar-cetak.css";

const waktuCetak = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta",
});

export function KopCetak({ judul, unit = "Central Kitchen", merek = "snara-food" }: { judul: string; unit?: string; merek?: "snara-food" | "seblak-ngambek" }) {
  const seblak = merek === "seblak-ngambek";
  const nama = seblak ? "Seblak Ngambek" : "SNARA FOOD";
  return <header className={seblak ? "ck-kop-cetak border-primary!" : "ck-kop-cetak"}>
    <div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={seblak ? "/brand/logo.png" : "/brand/logo-snara-food.png"} alt={seblak ? "Logo Seblak Ngambek" : "Logo Snara Food"} />
      <div><p className={seblak ? "break-normal text-primary" : undefined}>{nama}</p><p>{unit}</p></div>
    </div>
    <h1 className={seblak ? "break-normal max-sm:text-sm!" : undefined}>{judul}</h1>
  </header>;
}

export function InfoCetak({ isian }: { isian: [string, ReactNode][] }) {
  return <dl className="ck-info-cetak">
    {isian.map(([label, nilai]) => <div key={label}><dt>{label}</dt><dd>{nilai === "" || nilai == null ? "—" : nilai}</dd></div>)}
  </dl>;
}

export function TotalCetak({ kolom, nilai }: { kolom: number; nilai: ReactNode }) {
  return <tfoot><tr><th scope="row" colSpan={kolom - 1} data-angka>Total</th><td data-angka>{nilai}</td></tr></tfoot>;
}

export function LembarCetak({ judul, label, unit, merek, kelas = "", tandaTangan, waktu, pratinjau, children }: {
  judul: string; label?: string; unit?: string; merek?: "snara-food" | "seblak-ngambek"; kelas?: string; tandaTangan?: [string, string]; waktu?: RefObject<HTMLTimeElement | null>;
  pratinjau?: boolean; children: ReactNode;
}) {
  const waktuBawaan = useRef<HTMLTimeElement>(null);
  const jam = waktu ?? waktuBawaan;
  useEffect(() => {
    function perbarui() {
      const sekarang = new Date();
      if (jam.current) {
        jam.current.dateTime = sekarang.toISOString();
        jam.current.textContent = waktuCetak.format(sekarang) + " WIB";
      }
    }
    perbarui();
    window.addEventListener("beforeprint", perbarui);
    return () => window.removeEventListener("beforeprint", perbarui);
  }, [jam]);
  const isi = <article aria-label={label} data-merek={merek === "seblak-ngambek" ? "seblak" : undefined}
    className={"ck-lembar-cetak " + kelas + (pratinjau ? " ck-pratinjau-cetak" : "")}>
    <KopCetak judul={judul} unit={unit} merek={merek} />
    {children}
    {tandaTangan && <footer className="ck-tanda-cetak">{tandaTangan.map((nama) => <div key={nama}>
      <p>{nama}</p><p>Nama &amp; tanda tangan</p>
    </div>)}</footer>}
    <p className="ck-kaki-cetak"><span>Dicetak <time ref={jam} /></span><span>Halaman 1 dari 1</span></p>
  </article>;
  return pratinjau ? isi : createPortal(isi, document.body);
}
