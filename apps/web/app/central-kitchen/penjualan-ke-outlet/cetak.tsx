import { createPortal } from "react-dom";
import logo from "../../../../../docs/bahan-desain/logo-seblak-ngambek.png";
import { formatNumber, formatRupiah, formatTanggal } from "../_bersama/isian";
import { angka, barang, subtotal, total, type Nota } from "./contoh";
import "./cetak.css";

export function CetakNota({ nota }: { nota: Nota }) {
  return createPortal(
    <article className="nota-outlet">
      <header>
        <h1>Nota / Surat Jalan</h1>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo.src} alt="Seblak Ngambek" />
      </header>
      <p>No. {nota.nomor} · {formatTanggal(nota.tanggal)}</p>
      <p>Dari Central Kitchen · Kepada {nota.outlet}</p>
      <p>Prototipe · data contoh, belum tersimpan</p>
      <table>
        <thead><tr>{["No.", "Barang", "Jumlah", "Satuan", "Harga satuan", "Subtotal"].map((label, i) =>
          <th key={label} scope="col" className={i >= 4 ? "text-right" : ""}>{label}</th>)}</tr></thead>
        <tbody>{nota.baris.map((r, i) => <tr key={r.barang}>
          <td>{i + 1}</td><td>{barang(r.barang).nama}</td><td>{formatNumber(angka(r.jumlah) ?? 0)}</td><td>{barang(r.barang).satuan}</td>
          <td className="text-right">{formatRupiah(angka(r.harga) ?? 0)}</td><td className="text-right">{formatRupiah(subtotal(r))}</td>
        </tr>)}</tbody>
      </table>
      <p className="text-right"><strong>Total {formatRupiah(total(nota))}</strong></p>
      {nota.catatan && <p>Catatan · {nota.catatan}</p>}
    </article>,
    document.body,
  );
}
