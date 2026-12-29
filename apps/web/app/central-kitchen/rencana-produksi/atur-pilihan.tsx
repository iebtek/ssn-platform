import Link from "next/link";
import { PopupPilihBarang } from "../_bersama/popup-pilih-barang";
import { CentangTabel } from "../_bersama/tabel-pilihan";
import { CentangHP } from "../_bersama/tabel-geser";
import { TableCell, TableRow } from "../_bersama/tabel-dasar";

type Opsi<Id extends string> = { id: Id; nama: string; rincian: string; terkunci?: boolean };

export function AturPilihan<Id extends string>({
  judul, deskripsi, namaPilihan, kolomRincian, opsi, dipilih, batal, terapkan,
}: {
  judul: string; deskripsi: string; namaPilihan: string; kolomRincian: string;
  opsi: Opsi<Id>[]; dipilih: Id[] | undefined;
  ubah: (nilai: Id[]) => void; batal: () => void; terapkan: (nilai: Id[]) => void;
}) {
  const baris = [...opsi].sort((a, b) => a.nama.localeCompare(b.nama, "id"))
    .map((o) => ({ id: o.id, isi: o, teksCari: [o.nama, o.rincian].join("\n") }));
  return <PopupPilihBarang
    buka={dipilih !== undefined}
    ubahBuka={(buka) => { if (!buka) batal(); }}
    judul={judul}
    deskripsi={deskripsi}
    labelCari={"Cari " + namaPilihan}
    placeholderCari="Cari nama"
    labelTabel={"Pilih " + namaPilihan}
    baris={baris}
    terpilih={dipilih ?? []}
    ubahTerpilih={(ids) => { terapkan(ids as Id[]); }}
    kolom={["Pilih", "Nama", kolomRincian]}
    pakaiPagination
    tampilkanJumlah
    bekukanKolom
    pesanKosong={namaPilihan === "produk" ? <div className="space-y-1 py-2">
      <p>Hanya produk dengan resep Aktif yang bisa direncanakan.</p>
      <Link href="/central-kitchen/acuan-produksi/" className="font-medium text-primary underline underline-offset-4">Buka Acuan Produksi</Link>
    </div> : "Tidak ada hasil."}
    render={({ id, isi: o }, pilih, pilihBaris) => <TableRow key={id}>
      <TableCell><CentangHP><CentangTabel label={o.nama} terpilih={pilih} disabled={o.terkunci} ubah={pilihBaris} /></CentangHP></TableCell>
      <TableCell>{o.nama}</TableCell>
      <TableCell>{o.rincian}</TableCell>
    </TableRow>}
  />;
}
