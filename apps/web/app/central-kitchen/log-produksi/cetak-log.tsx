import { createPortal } from "react-dom";
import logo from "../../../../../docs/bahan-desain/logo-seblak-ngambek.png";
import style from "./form.module.css";

type BarisCetak = { id: string; nilai: (string | number)[]; kelompok?: boolean; turunan?: BarisCetak[] };

export type BagianLog = {
  judul: string;
  kolom: string[];
  angka: string[];
  baris: BarisCetak[];
};

export function CetakLog({ nomor, produk, tanggal, pic, status, bagian, jumlahFoto }: {
  nomor: string; produk: string; tanggal: string; pic: string; status: string;
  bagian: BagianLog[]; jumlahFoto: number;
}) {
  return createPortal(
    <article aria-label="Cetak Log Produksi" className={style.cetak}>
      <header>
        <div><p>Central Kitchen</p><h1>Log Produksi</h1></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo.src} alt="Seblak Ngambek" />
      </header>
      <dl>
        <div><dt>Nomor</dt><dd>{nomor}</dd></div>
        <div><dt>Produk</dt><dd>{produk}</dd></div>
        <div><dt>Tanggal masak</dt><dd>{tanggal}</dd></div>
        <div><dt>PIC</dt><dd>{pic || "—"}</dd></div>
        <div><dt>Status</dt><dd>{status}</dd></div>
        <div><dt className="sr-only">Bukti QC</dt><dd>Foto QC: {jumlahFoto} foto</dd></div>
      </dl>
      {bagian.map(({ judul, kolom, angka, baris }) => (
        <section key={judul}>
          <h2>{judul}</h2>
          <table aria-label={judul}>
            <thead><tr>{kolom.map((k) => (
              <th key={k} scope="col" className={angka.includes(k) ? style.kanan : undefined}>{k}</th>
            ))}</tr></thead>
            <tbody>
              {baris.flatMap((r) => [r, ...(r.turunan ?? [])].map((item) => (
                <tr key={r.id + "-" + item.id} className={item.kelompok ? style.kelompokCetak : undefined}>
                  {item.nilai.map((v, i) => (
                    <td key={kolom[i]} className={angka.includes(kolom[i]) ? style.kanan : undefined}>{v}</td>
                  ))}
                </tr>
              )))}
              {!baris.length && <tr><td colSpan={kolom.length}>—</td></tr>}
            </tbody>
          </table>
        </section>
      ))}
    </article>,
    document.body,
  );
}
