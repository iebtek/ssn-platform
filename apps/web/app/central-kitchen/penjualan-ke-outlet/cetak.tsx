import { createPortal } from "react-dom";
import { KopCetak } from "../_bersama/kop-cetak";
import { jarakTabel } from "../_bersama/tabel-dasar";
import { formatNumber, formatRupiah } from "../_bersama/isian";
import { angka, barangBaris, subtotal, total, type Nota } from "./contoh";
import "./cetak.css";

const tanggalPanjang = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" });

export function CetakNota({ nota }: { nota: Nota }) {
  return createPortal(
    <article className="nota-outlet">
      <KopCetak judul="Nota Penjualan" />
      <dl className="my-4 grid grid-cols-3 gap-x-4 gap-y-2">
        {[
          ["Nomor", nota.nomor], ["Tanggal", tanggalPanjang.format(new Date(nota.tanggal + "T00:00:00Z"))],
          ["Status", nota.status], ["Pembeli", nota.pembeli],
          ["Dibuat oleh", nota.pencatat], ["Catatan", nota.catatan || "—"],
        ].map(([judul, nilai]) => <div key={judul}><dt className="text-xs">{judul}</dt><dd>{nilai}</dd></div>)}
      </dl>
      <div className="rounded-lg border border-border">
        <table className={jarakTabel}>
          <thead><tr>{["No", "Barang", "Jumlah", "Satuan", "Harga", "Subtotal"].map((label, i) =>
            <th key={label} scope="col" data-angka={[2, 4, 5].includes(i) || undefined}>{label}</th>)}</tr></thead>
          <tbody>{nota.baris.map((r, i) => <tr key={r.barang}>
            <td>{i + 1}</td><td className="wrap-anywhere">{barangBaris(r).nama}</td><td data-angka>{formatNumber(angka(r.jumlah) ?? 0)}</td><td>{barangBaris(r).satuan}</td>
            <td data-angka>{formatRupiah(angka(r.harga) ?? 0)}</td><td data-angka>{formatRupiah(subtotal(r))}</td>
          </tr>)}</tbody>
          <tfoot><tr><th colSpan={5} scope="row" data-angka>Total</th><td data-angka className="font-bold">{formatRupiah(total(nota))}</td></tr></tfoot>
        </table>
      </div>
      <footer className="mt-auto grid break-inside-avoid grid-cols-2 gap-6 pt-16 text-xs">
        {["Diserahkan", "Diterima"].map((label) => <div key={label} className="border-t pt-1">{label}</div>)}
      </footer>
    </article>,
    document.body,
  );
}
