import { useState, type ComponentProps } from "react";
import Link from "next/link";
import { ProductFilter } from "../_bersama/filter";
import { PopupPilihBarang } from "../_bersama/popup-pilih-barang";
import { CentangTabel } from "../_bersama/tabel-pilihan";
import { CentangHP } from "../_bersama/tabel-geser";
import { TableCell, TableRow, TeksSel } from "../_bersama/tabel-dasar";

type Opsi<Id extends string> = { id: Id; nama: string; sku?: string; kategori?: string; rincian: string; terkunci?: boolean };

export function AturPilihan<Id extends string>({
  judul, deskripsi, namaPilihan, kolomRincian, opsi, dipilih, batal, terapkan, galat,
}: {
  judul: string; deskripsi: string; namaPilihan: string; kolomRincian: string;
  opsi: Opsi<Id>[]; dipilih: Id[] | undefined;
  ubah: (nilai: Id[]) => void; batal: () => void; terapkan: (nilai: Id[]) => void;
  galat?: ComponentProps<typeof PopupPilihBarang>["galat"];
}) {
  const [kategoriDipilih, setKategoriDipilih] = useState<string[]>([]);
  const produk = namaPilihan === "produk";
  const kategori = Array.from(new Set(opsi.flatMap((o) => o.kategori || []))).sort((a, b) => a.localeCompare(b, "id"));
  const baris = opsi.filter((o) => !kategoriDipilih.length || kategoriDipilih.includes(o.kategori ?? ""))
    .sort((a, b) => a.nama.localeCompare(b.nama, "id"))
    .map((o) => ({ id: o.id, isi: o, teksCari: o.nama + "\n" + (o.sku ?? "") }));
  return <PopupPilihBarang
    buka={dipilih !== undefined}
    ubahBuka={(buka) => { if (!buka) { setKategoriDipilih([]); batal(); } }}
    judul={judul}
    deskripsi={deskripsi}
    labelCari={"Cari " + namaPilihan}
    placeholderCari={produk ? "Cari nama atau SKU" : "Cari nama"}
    labelTabel={"Pilih " + namaPilihan}
    baris={baris}
    terpilih={dipilih ?? []}
    ubahTerpilih={(ids) => { terapkan(ids as Id[]); }}
    kolom={produk ? ["Pilih", "Nama", "Kategori", kolomRincian] : ["Pilih", "Nama", kolomRincian]}
    saringanKategori={produk && <ProductFilter label="Kategori" values={kategori} selected={kategoriDipilih} onChange={setKategoriDipilih} />}
    resetPaginationKey={kategoriDipilih.join("|")}
    galat={galat}
    pakaiPagination
    tampilkanJumlah
    bekukanKolom
    pesanKosong={produk ? <div className="space-y-1 py-2">
      <p>Hanya produk dengan resep Aktif yang bisa direncanakan.</p>
      <Link href="/central-kitchen/acuan-produksi/" className="font-medium text-primary underline underline-offset-4">Buka Acuan Produksi</Link>
    </div> : "Tidak ada hasil."}
    render={({ id, isi: o }, pilih, pilihBaris) => <TableRow key={id}>
      <TableCell><CentangHP><CentangTabel label={o.nama} terpilih={pilih} disabled={o.terkunci} ubah={pilihBaris} /></CentangHP></TableCell>
      <TableCell><div className="max-w-60"><TeksSel className="max-w-52 max-sm:max-w-full" bukaSaatDiketuk>{o.nama}</TeksSel>{o.sku && <span className="block truncate text-xs text-muted-foreground" title={o.sku}>{o.sku}</span>}</div></TableCell>
      {produk && <TableCell>{o.kategori || "—"}</TableCell>}
      <TableCell>{o.rincian}</TableCell>
    </TableRow>}
  />;
}
