import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../central-kitchen/_bersama/tabel-dasar";
import type { OutletLayak } from "../_bersama/data-produk";
import { formatRupiahProduk } from "../_bersama/produk-logika";

const tabelPutih = "bg-background [&_tbody_td]:bg-background [&_thead_th]:bg-muted";

export function ModalOutlet({
  biaya,
  outlets,
  kosong,
}: {
  biaya: { kode: string; modal: number | null }[];
  outlets: OutletLayak[];
  kosong?: boolean;
}) {
  const labelOutlet = (kode: string) => {
    const o = outlets.find((item) => item.id === kode);
    return o ? o.id + " " + o.nama : kode;
  };
  return (
    <div data-modal-outlet className="min-w-0 space-y-2">
      <h3 className="text-sm font-semibold">Harga modal per outlet</h3>
      <div className="overflow-hidden rounded-lg border">
        <Table aria-label="Harga modal per outlet" className={tabelPutih}>
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead className="w-full">Outlet</TableHead>
              <TableHead angka>Harga modal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {biaya.map((o) => (
              <TableRow key={o.kode}>
                <TableCell>{labelOutlet(o.kode)}</TableCell>
                <TableCell angka className="font-medium">
                  {kosong ? "—" : o.modal === null ? "Belum lengkap" : formatRupiahProduk(o.modal)}
                </TableCell>
              </TableRow>
            ))}
            {!biaya.length && (
              <TableRow>
                <TableCell colSpan={2}>Belum ada outlet dipilih.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
