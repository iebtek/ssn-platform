import { createPortal } from "react-dom";
import logo from "../../../../../docs/bahan-desain/logo-seblak-ngambek.png";
import { formatNumber, formatRupiah, formatTanggal } from "../_bersama/isian";
import type { Baris, Dok, Katalog } from "./data";
import { jarakTabel, TableCell, TableHead } from "../_bersama/tabel-dasar";
import "./cetak.css";

export function Cetak({ dok, data, baris }: { dok: Dok; data: Katalog; baris: Baris[] }) {
  return createPortal(
    <article className="po-cetak">
      <header>
        <h1>Purchase Order</h1>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo.src} alt="Seblak Ngambek" />
      </header>
      <p>
        No. {dok.nomor} · Tanggal dibuat {formatTanggal(dok.dibuat)}
      </p>
      <p>Status · {dok.status}</p>
      <p>Dibuat oleh Central Kitchen</p>
      <p>Kepada {data.supplier.find((s) => s.id === dok.supplier)?.nama}</p>
      <table className={jarakTabel}>
        <thead>
          <tr>
            {["No.", "SKU", "Produk", "QTY", "Satuan", ...(data.izin ? ["Harga", "Subtotal"] : [])].map(
              (s) => (
                <TableHead key={s} scope="col" angka={s === "Harga" || s === "Subtotal"}>{s}</TableHead>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {baris.map((r, i) => {
            const b = data.bahan.find((x) => x.id === r.bahan);
            const harga = Number(r.harga.replaceAll(".", "").replace(",", "."));
            const qty = Number(r.jumlah.replaceAll(".", "").replace(",", "."));
            return (
              <tr key={r.bahan}>
                <td>{i + 1}</td>
                <td>
                  {[data.satuan.find((s) => s.bahan_id === r.bahan && s.satuan === r.satuan)?.sku, b?.sku]
                    .map((s) => s?.trim())
                    .find((s) => s && !s.startsWith("IMP-")) ?? ""}
                </td>
                <td>{b?.nama}</td>
                <td>{formatNumber(qty)}</td>
                <td>{r.satuan}</td>
                {data.izin && (
                  <>
                    <TableCell angka>{r.harga && formatRupiah(harga)}</TableCell>
                    <TableCell angka>
                      {r.harga && formatRupiah(r.nilaiTersimpan ?? Math.round((r.hargaAsli ?? harga) * qty))}
                    </TableCell>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {data.izin && (
        <footer>
          <p>
            Subtotal {baris.length} Barang · {formatRupiah(dok.total)}
          </p>
          <strong>Total {formatRupiah(dok.total)}</strong>
        </footer>
      )}
      {dok.catatan && (
        <section>
          <h2>Catatan:</h2>
          <p>{dok.catatan}</p>
        </section>
      )}
    </article>,
    document.body,
  );
}
