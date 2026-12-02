import { InfoCetak, LembarCetak, TotalCetak } from "../_bersama/kop-cetak";
import { formatNumber, formatRupiah, formatTanggal } from "../_bersama/isian";
import { parseNonNegativeNumber } from "@ssn/domain";
import type { Baris, Dok, masterPembelian } from "./data";

export function Cetak({ dok, data, baris, faktur }: {
  dok: Dok; data: Awaited<ReturnType<typeof masterPembelian>>; baris: Baris[]; faktur: boolean;
}) {
  const kolom = ["No", "Barang", "Jumlah", "Satuan", ...(data.izin ? ["Harga", "Subtotal"] : [])];
  return <LembarCetak kelas={faktur ? "faktur-cetak" : "po-cetak"} judul={faktur ? "Faktur Pembelian" : "Purchase Order"}
    tandaTangan={faktur ? ["Diperiksa", "Diterima"] : ["Dibuat", "Disetujui"]}>
    <InfoCetak isian={[
      ["Nomor", dok.nomor], ["Tanggal", formatTanggal(dok.tanggal)], ["Status", dok.status],
      ["Supplier", data.supplier.find((s) => s.id === dok.supplier)?.nama],
      ["Dibuat oleh", dok.pencatat ?? "—"], ["Catatan", dok.catatan],
      ...(faktur && dok.nomorSupplier ? [["Nomor Supplier", dok.nomorSupplier] as const] : []).map(([k, v]): [string, string] => [k, v]),
    ]} />
    <table>
      <thead><tr>{kolom.map((nama) => <th key={nama} scope="col"
        data-angka={["Jumlah", "Harga", "Subtotal"].includes(nama) || undefined}>{nama}</th>)}</tr></thead>
      <tbody>{baris.map((r, i) => {
        const harga = r.hargaAsli ?? parseNonNegativeNumber(r.harga) ?? 0;
        const jumlah = parseNonNegativeNumber(r.jumlah) ?? 0;
        return <tr key={i}>
          <td>{i + 1}</td><td>{data.bahan.find((b) => b.id === r.bahan)?.nama || "—"}</td>
          <td data-angka>{formatNumber(jumlah)}</td><td>{r.satuan}</td>
          {data.izin && <><td data-angka>{formatRupiah(harga)}</td>
            <td data-angka>{formatRupiah(r.nilaiTersimpan ?? harga * jumlah)}</td></>}
        </tr>;
      })}</tbody>
      {data.izin && <TotalCetak kolom={kolom.length} nilai={formatRupiah(dok.total)} />}
    </table>
  </LembarCetak>;
}
