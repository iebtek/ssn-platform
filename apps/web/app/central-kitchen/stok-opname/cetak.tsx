import { Button } from "@ssn/ui/components/button";
import { Printer } from "lucide-react";
import { formatNumber, formatTanggal } from "../_bersama/isian";
import { InfoCetak, LembarCetak } from "../_bersama/kop-cetak";
import type { Barang } from "../inventori-stok/data";
import type { Isian } from "./transaksi";

type Baris = { row: Isian; sistem: number | null; total: number | null; selisih: number | null; telat: number };
export function CetakOpname({ dok, baris, barang }: {
  dok: { nomor: string; tanggal: string; status: string; catatan: string | null };
  baris: Baris[]; barang: Map<string, Barang>;
}) {
  const kolom = ["No", "Barang", "Stok Sistem", "Stok Fisik", "Selisih", "Telat Input", "Satuan"];
  const angka = (nilai: number | null) => nilai === null ? "—" : formatNumber(nilai);
  return <>
    <Button variant="outline" onClick={() => window.print()}><Printer />Cetak</Button>
    <LembarCetak judul="Stok Opname" label="Cetak Stok Opname" tandaTangan={["Dihitung", "Diperiksa"]}>
      <InfoCetak isian={[
        ["Nomor", dok.nomor], ["Tanggal", formatTanggal(dok.tanggal)], ["Status", dok.status], ["Catatan", dok.catatan],
      ]} />
      <table>
        <thead><tr>{kolom.map((nama, i) => <th key={nama} scope="col" data-angka={(i >= 2 && i <= 5) || undefined}>{nama}</th>)}</tr></thead>
        <tbody>{baris.map(({ row, sistem, total, selisih, telat }, i) => <tr key={row.id}>
          <td>{i + 1}</td><td>{barang.get(row.id)?.nama ?? "Barang terhapus"}</td>
          <td data-angka>{angka(sistem)}</td><td data-angka>{angka(total)}</td><td data-angka>{angka(selisih)}</td>
          <td data-angka>{angka(telat)}</td><td>{barang.get(row.id)?.dasar || "—"}</td>
        </tr>)}</tbody>
      </table>
    </LembarCetak>
  </>;
}
