import { PopupPilihBarang } from "../../central-kitchen/_bersama/popup-pilih-barang";
import { TableCell, TableRow, TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { CentangTabel } from "../../central-kitchen/_bersama/tabel-pilihan";
import { CentangHP } from "../../central-kitchen/_bersama/tabel-geser";
import type { OpsiOpname } from "./data";

export function PemilihBarang({ katalog, nilai, tutup, terapkan }: {
  katalog: OpsiOpname[]; nilai: string[]; tutup: () => void; terapkan: (ids: string[]) => void;
}) {
  return <PopupPilihBarang buka ubahBuka={(buka) => { if (!buka) tutup(); }}
    deskripsi="Pilih barang yang akan dihitung di outlet ini."
    kolom={["Pilih", "Barang", "Satuan dasar"]}
    baris={katalog.map((b) => ({ id: b.id, isi: b, teksCari: b.nama + "\n" + b.sku }))}
    terpilih={nilai} ubahTerpilih={terapkan}
    render={({ id, isi: b }, pilih, ubah) => <TableRow key={id}>
      <TableCell className="w-12"><CentangHP><CentangTabel label={"Pilih " + b.nama} terpilih={pilih} ubah={ubah} /></CentangHP></TableCell>
      <TableCell><TeksSel bukaSaatDiketuk className="max-w-32 sm:max-w-64">{b.nama}</TeksSel><span className="block text-xs text-muted-foreground">{b.sku}</span></TableCell>
      <TableCell>{b.satuan_dasar}</TableCell>
    </TableRow>} />;
}
