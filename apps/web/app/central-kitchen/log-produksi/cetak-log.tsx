import { createPortal } from "react-dom";
import { jarakTabel, TableCell, TableHead } from "../_bersama/tabel-dasar";
import { KopCetak } from "../_bersama/kop-cetak";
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
      <KopCetak judul="Log Produksi" />
      <dl>
        <div><dt>Nomor</dt><dd>{nomor}</dd></div>
        <div><dt>Produk</dt><dd>{produk}</dd></div>
        <div><dt>Tanggal masak</dt><dd>{tanggal}</dd></div>
        <div><dt>PIC</dt><dd>{pic || "—"}</dd></div>
        <div><dt>Status</dt><dd>{status}</dd></div>
        <div><dt className="sr-only">Bukti produksi</dt><dd>Foto: {jumlahFoto} foto</dd></div>
      </dl>
      {bagian.map(({ judul, kolom, angka, baris }) => (
        <section key={judul}>
          <h2>{judul}</h2>
          <table className={jarakTabel} aria-label={judul}>
            <thead><tr>{kolom.map((k) => (
              <TableHead key={k} scope="col" angka={angka.includes(k)}>{k}</TableHead>
            ))}</tr></thead>
            <tbody>
              {baris.flatMap((r) => [r, ...(r.turunan ?? [])].map((item) => (
                <tr key={r.id + "-" + item.id} className={item.kelompok ? style.kelompokCetak : undefined}>
                  {item.nilai.map((v, i) => (
                    <TableCell key={kolom[i]} angka={angka.includes(kolom[i])}><span>{v}</span></TableCell>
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
