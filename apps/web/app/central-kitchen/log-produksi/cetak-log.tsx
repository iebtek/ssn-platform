import { TableCell, TableHead } from "../_bersama/tabel-dasar";
import { InfoCetak, LembarCetak } from "../_bersama/kop-cetak";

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
  return <LembarCetak label="Cetak Log Produksi" judul="Log Produksi" kelas="ck-cetak-produksi" tandaTangan={["Dicatat", "Diperiksa"]}>
      <InfoCetak isian={[
        ["Nomor", nomor], ["Tanggal masak", tanggal], ["Status", status],
        ["Produk", produk], ["PIC", pic], ["Bukti produksi", "Foto: " + jumlahFoto + " foto"],
      ]} />
      {bagian.map(({ judul, kolom, angka, baris }) => (
        <section key={judul}>
          <h2>{judul}</h2>
          <table aria-label={judul}>
            <thead><tr>{kolom.map((k) => (
              <TableHead key={k} scope="col" angka={angka.includes(k)}>{k}</TableHead>
            ))}</tr></thead>
            <tbody>
              {baris.flatMap((r) => [r, ...(r.turunan ?? [])].map((item) => (
                <tr key={r.id + "-" + item.id} className={item.kelompok ? "ck-kelompok-cetak" : undefined}>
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
  </LembarCetak>;
}
