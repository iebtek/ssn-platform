import type { ReactNode } from "react";
import { InfoCetak, LembarCetak, TotalCetak } from "../_bersama/kop-cetak";
import { formatNumber, formatRupiah, formatTanggal } from "../_bersama/isian";
import { parseNonNegativeNumber } from "@ssn/domain";
import type { Baris, Dok, masterPembelian } from "./data";

export function TabelCetakPembelian({ kelas, judul, unit, merek, tandaTangan, isian, baris, total }: {
  kelas: string; judul: string; unit?: string; merek?: "snara-food" | "seblak-ngambek"; tandaTangan: [string,string];
  isian: [string,ReactNode][]; baris: { nama: string; jumlah: number; satuan: string; harga: number | null; subtotal: number | null }[];
  total?: number;
}) {
  const harga = total !== undefined;
  const kolom = ["No","Barang","Jumlah","Satuan",...(harga ? ["Harga","Subtotal"] : [])];
  return <LembarCetak kelas={kelas} judul={judul} unit={unit} merek={merek} tandaTangan={tandaTangan}>
    <InfoCetak isian={isian} />
    <table>
      <thead><tr>{kolom.map((nama) => <th key={nama} scope="col"
        data-angka={["Jumlah","Harga","Subtotal"].includes(nama) || undefined}>{nama}</th>)}</tr></thead>
      <tbody>{baris.map((r,i) => <tr key={i}>
        <td>{i+1}</td><td>{r.nama}</td><td data-angka>{formatNumber(r.jumlah)}</td><td>{r.satuan}</td>
        {harga && <><td data-angka>{r.harga === null ? "—" : formatRupiah(r.harga)}</td><td data-angka>{r.subtotal === null ? "—" : formatRupiah(r.subtotal)}</td></>}
      </tr>)}</tbody>
      {harga && <TotalCetak kolom={kolom.length} nilai={formatRupiah(total)} />}
    </table>
  </LembarCetak>;
}

export function Cetak({ dok, data, baris, faktur }: {
  dok: Dok; data: Awaited<ReturnType<typeof masterPembelian>>; baris: Baris[]; faktur: boolean;
}) {
  return <TabelCetakPembelian kelas={faktur ? "faktur-cetak" : "po-cetak"} judul={faktur ? "Faktur Pembelian" : "Purchase Order"}
    tandaTangan={faktur ? ["Diperiksa","Diterima"] : ["Dibuat","Disetujui"]}
    isian={[
      ["Nomor",dok.nomor], ["Tanggal",formatTanggal(dok.tanggal)], ["Status",dok.status],
      ["Supplier",data.supplier.find((s) => s.id===dok.supplier)?.nama],
      ["Dibuat oleh",dok.pencatat ?? "—"], ["Catatan",dok.catatan],
      ...(faktur && dok.nomorSupplier ? [["Nomor Supplier",dok.nomorSupplier] as [string,string]] : []),
    ]} total={data.izin ? dok.total : undefined} baris={baris.map((r) => {
      const harga = r.hargaAsli ?? parseNonNegativeNumber(r.harga) ?? 0;
      const jumlah = parseNonNegativeNumber(r.jumlah) ?? 0;
      return { nama:data.bahan.find((b) => b.id===r.bahan)?.nama || "—", jumlah, satuan:r.satuan,
        harga, subtotal:r.nilaiTersimpan ?? harga*jumlah };
    })} />;
}
