import { Button } from "@ssn/ui/components/button";
import { Printer } from "lucide-react";
import { formatTanggal } from "../_bersama/isian";
import { InfoCetak, LembarCetak } from "../_bersama/kop-cetak";
import type { Barang } from "../inventori-stok/data";
import { RincianOpname } from "./rincian-opname";
import type { detail } from "./transaksi";

type Baris = Awaited<ReturnType<typeof detail>>["baris"][number];
export function CetakOpname({ dok, baris, barang }: {
  dok: { nomor: string; tanggal: string; status: string; catatan: string | null };
  baris: Baris[]; barang: Map<string, Barang>;
}) {
  return <>
    <Button variant="outline" onClick={() => window.print()}><Printer />Cetak</Button>
    <LembarCetak judul="Stok Opname" label="Cetak Stok Opname" kelas="opname-cetak" tandaTangan={["Dihitung", "Diperiksa"]}>
      <InfoCetak isian={[
        ["Nomor", dok.nomor], ["Tanggal", formatTanggal(dok.tanggal)], ["Status", dok.status], ["Catatan", dok.catatan],
      ]} />
      <RincianOpname barang={barang} baris={baris} cetak />
    </LembarCetak>
  </>;
}
