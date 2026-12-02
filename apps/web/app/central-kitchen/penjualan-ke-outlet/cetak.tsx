import { InfoCetak, LembarCetak, TotalCetak } from "../_bersama/kop-cetak";
import { formatNumber, formatRupiah } from "../_bersama/isian";
import { angka, barangBaris, subtotal, total, type Nota } from "./nota";

const tanggalPanjang = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" });

export function CetakNota({ nota }: { nota: Nota }) {
  return <LembarCetak kelas="nota-outlet" judul="Nota Penjualan" tandaTangan={["Diserahkan", "Diterima"]}>
      <InfoCetak isian={[
        ["Nomor", nota.nomor], ["Tanggal", tanggalPanjang.format(new Date(nota.tanggal + "T00:00:00Z"))],
        ["Status", nota.status], ["Pembeli", nota.pembeli], ["Dibuat oleh", nota.pencatat], ["Catatan", nota.catatan],
      ]} />
      <table>
          <thead><tr>{["No", "Barang", "Jumlah", "Satuan", "Harga", "Subtotal"].map((label, i) =>
            <th key={label} scope="col" data-angka={[2, 4, 5].includes(i) || undefined}>{label}</th>)}</tr></thead>
          <tbody>{nota.baris.map((r, i) => <tr key={r.barang}>
            <td>{i + 1}</td><td className="wrap-anywhere">{barangBaris(r).nama}</td><td data-angka>{formatNumber(angka(r.jumlah) ?? 0)}</td><td>{barangBaris(r).satuan}</td>
            <td data-angka>{formatRupiah(angka(r.harga) ?? 0)}</td><td data-angka>{formatRupiah(subtotal(r))}</td>
          </tr>)}</tbody>
          <TotalCetak kolom={6} nilai={formatRupiah(total(nota))} />
      </table>
  </LembarCetak>;
}
