"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { formatNumber, formatRupiah, parseNonNegativeNumber } from "@ssn/domain";
import { bahanCK } from "../_bersama/master-ck";
import { InputAngka } from "../_bersama/input-angka";
import { useMuatDaftar } from "../_bersama/muat";
import { Pilihan } from "../_bersama/pilihan";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../_bersama/tabel-dasar";
import { TombolAksi } from "../_bersama/tombol-aksi";
import { rpcNota, type BarangLuarFaktur, type BarangNotaLuar } from "./data-nota";

const judul = "Barang di nota, tidak ada di PO ini";
const jumlah = (nilai: number | null, satuan: string) => nilai == null ? "—" : formatNumber(nilai) + " " + satuan;
const norm = (nama: string) => nama.trim().toLocaleLowerCase("id");
export function TambahanNota({ baris, sibuk, tambah }: {
  baris: BarangNotaLuar[]; sibuk: boolean; tambah: (indeks: number, bahanId: string) => void;
}) {
  const { data } = useMuatDaftar(bahanCK);
  const opsi = (data ?? []).flatMap((b) => b.status === "aktif" && b.id && b.nama ? [{ value: b.id, label: b.nama }] : []);
  const [pilih, isiPilihan] = useState<Record<number, string>>({});
  const barang = baris.map((b) => {
    const nama = norm(b.nama);
    const saran = opsi.find((o) => norm(o.label).includes(nama) || nama.includes(norm(o.label)));
    return { ...b, bahanId: pilih[b.indeks] ?? b.bahanId ?? saran?.value ?? "" };
  });
  const pilihanBahan = (b: typeof barang[number]) =>
    <Pilihan cari label={"Bahan Baku " + b.nama} value={b.bahanId} opsi={opsi} placeholder="Pilih bahan"
      disabled={sibuk} ubah={(id) => isiPilihan((lama) => ({ ...lama, [b.indeks]: id }))} />;
  const tambahBahan = <Link href="/central-kitchen/bahan-baku/?buat=1" className="text-xs text-primary underline">Tambah Bahan Baku</Link>;
  const tombolTambah = (b: typeof barang[number], hp = false) =>
    <TombolAksi aksi="tambah" utama={hp} className={hp ? "w-full" : undefined} disabled={sibuk || !b.bahanId || b.harga === null}
      onClick={() => tambah(b.indeks, b.bahanId)}>Tambahkan</TombolAksi>;
  return <section aria-label={judul} className="m-3 grid gap-2">
    <h2 className="font-semibold">{judul}</h2>
    <ul aria-label={judul} className="grid gap-2.5 sm:hidden">
      {barang.map((b) => <li key={b.indeks} className="grid min-w-0 gap-2 rounded-lg border bg-card p-3 text-sm">
        <div className="flex items-start justify-between gap-2 font-semibold">
          <span className="min-w-0 wrap-anywhere">{b.nama}</span>
          <span className="shrink-0 tabular-nums">{b.harga === null ? "—" : formatRupiah(b.harga)}</span>
        </div>
        <p className="text-muted-foreground">Di nota {jumlah(b.jumlah, b.satuan)}</p>
        {b.poLain ? <>
          <span className="w-fit rounded-full bg-blue-100 px-1.5 py-0.5 text-xs text-blue-900 dark:bg-blue-950 dark:text-blue-200">Ada di {b.poLain}</span>
          <p className="text-muted-foreground">Dibayar lewat PO itu</p>
        </> : <>
          {pilihanBahan(b)}
          {tambahBahan}
          {tombolTambah(b, true)}
        </>}
      </li>)}
    </ul>
    <div className="hidden overflow-hidden rounded-lg border bg-card sm:block">
      <Table aria-label={judul}>
        <TableHeader className="bg-muted"><TableRow>
          {["Barang di nota", "Jml di Nota", "Harga nota", "Bahan Baku", "Aksi"].map((label, i) =>
            <TableHead key={label} angka={i === 1 || i === 2 || i === 4}>{label}</TableHead>)}
        </TableRow></TableHeader>
        <TableBody>{barang.map((b) =>
          <TableRow key={b.indeks}>
            <TableCell>{b.nama}</TableCell>
            <TableCell angka>{jumlah(b.jumlah, b.satuan)}</TableCell>
            <TableCell angka>{b.harga === null ? "—" : formatNumber(b.harga)}</TableCell>
            <TableCell>
              {b.poLain ? <span className="rounded bg-muted px-2 py-1">Ada di {b.poLain}</span> :
                <div className="grid min-w-36 gap-1">
                  {pilihanBahan(b)}
                  {!b.bahanId && tambahBahan}
                </div>}
            </TableCell>
            <TableCell angka>{b.poLain ? "Dibayar lewat PO itu" : tombolTambah(b)}</TableCell>
          </TableRow>)}</TableBody>
      </Table>
    </div>
  </section>;
}

function KonfirmasiBaris({ id, baris, segarkan }: { id: string; baris: BarangLuarFaktur; segarkan: () => void }) {
  const [jumlahInput, ubahJumlah] = useState("");
  const [sibuk, isiSibuk] = useState(false);
  const [galat, isiGalat] = useState("");
  const nilai = parseNonNegativeNumber(jumlahInput);
  async function putuskan(terima: boolean) {
    isiSibuk(true);
    isiGalat("");
    try {
      await rpcNota("ck_putuskan_barang_luar_po", { id, baris: baris.id, terima, jumlah: nilai });
      segarkan();
    } catch (error) { isiGalat(error instanceof Error ? error.message : "Konfirmasi belum tersimpan."); }
    finally { isiSibuk(false); }
  }
  return <div className="grid gap-2 border-t pt-3">
    <div className="flex flex-wrap justify-between gap-2"><strong>{baris.nama}</strong>
      <span className="text-sm text-muted-foreground">Nota {jumlah(baris.jumlahNota, baris.satuan)}</span></div>
    <label className="grid gap-1 text-sm">Jumlah diterima · {baris.satuan}
      <InputAngka value={jumlahInput} ubah={ubahJumlah} disabled={sibuk} desimal={3} className="text-right" />
    </label>
    {galat && <p role="alert" className="text-sm text-destructive">{galat}</p>}
    <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
      <TombolAksi aksi="batal" disabled={sibuk} onClick={() => void putuskan(false)}>Tidak diterima</TombolAksi>
      <TombolAksi aksi="setujui" utama disabled={sibuk || !nilai} onClick={() => void putuskan(true)}>Konfirmasi</TombolAksi>
    </div>
  </div>;
}

export function KonfirmasiTambahan({ id, boleh, diperbarui }: { id: string; boleh: boolean; diperbarui: () => void }) {
  const muat = useCallback(() => rpcNota("ck_barang_luar_po", { id }) as Promise<BarangLuarFaktur[]>, [id]);
  const sumber = useMuatDaftar(muat);
  const menunggu = sumber.data?.filter((b) => b.status === "menunggu") ?? [];
  if (!menunggu.length) return null;
  return <section className="grid gap-3 rounded-lg border bg-card p-4" aria-label="Konfirmasi barang tambahan">
    <h2 className="font-semibold">Konfirmasi barang tambahan</h2>
    <p className="text-sm text-muted-foreground">Purchasing menambahkan barang dari nota yang tidak ada di PO.</p>
    {menunggu.map((b) => boleh ? <KonfirmasiBaris key={b.id} id={id} baris={b}
      segarkan={() => { sumber.segarkan(); diperbarui(); }} />
      : <p className="text-sm" key={b.id}>{b.nama} · Menunggu konfirmasi Inventory</p>)}
  </section>;
}
