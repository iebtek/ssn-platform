"use client";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { formatNumber, formatRupiah } from "../../central-kitchen/_bersama/isian";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { CentangHP, TabelGeser, useHP } from "../../central-kitchen/_bersama/tabel-geser";
import { CentangTabel } from "../../central-kitchen/_bersama/tabel-pilihan";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { Card } from "../../gaya/b/_ui/card";
import { Input } from "../../gaya/b/_ui/input";
import { Isian } from "../../central-kitchen/_bersama/induk";
import { angka, subtotal, type Bahan, type Isian as Muatan, type Satuan } from "./data";

type BarisIsi = Muatan["baris"][number];
export const hargaSatuan = (u: Satuan | undefined, ck: boolean) => angka(ck ? u?.harga_ck : u?.harga_luar);
export function barisBaru(b: Bahan, ck: boolean): BarisIsi | null {
  const u = b.satuan[0];
  return u ? { bahan_id: b.id, satuan_id: u.id, konversi: u.faktor, qty: "", harga_satuan: hargaSatuan(u, ck) } : null;
}

function AturBarang({ katalog, nilai, tutup, terapkan }: {
  katalog: Bahan[]; nilai: string[]; tutup: () => void; terapkan: (ids: string[]) => void;
}) {
  const [cari, setCari] = useState("");
  const [pilihan, setPilihan] = useState(nilai);
  const kata = cari.trim().toLocaleLowerCase("id");
  const hasil = katalog.filter((b) => [b.nama, b.sku, ...b.satuan.map((s) => s.sku)].some((v) => v?.toLocaleLowerCase("id").includes(kata)));
  const semua = hasil.length > 0 && hasil.every((b) => pilihan.includes(b.id));
  const centang = (ids: string[], pilih: boolean) =>
    setPilihan((lama) => pilih ? [...new Set([...lama, ...ids])] : lama.filter((id) => !ids.includes(id)));
  return <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
    <DialogContent className="min-w-0 sm:max-w-3xl">
      <DialogHeader><DialogTitle>Atur Barang</DialogTitle><DialogDescription>Pilih bahan untuk dokumen ini.</DialogDescription></DialogHeader>
      <Input type="search" aria-label="Cari barang" placeholder="Cari nama atau SKU" className="w-44 sm:w-56" value={cari}
        onChange={(e) => setCari(e.target.value)} />
      <div className="overflow-hidden rounded-lg border"><TabelGeser pemilih>
        <Table aria-label="Pilih barang" className="w-full">
          <TableHeader className="bg-muted"><TableRow>
            <TableHead><CentangHP><CentangTabel label="Pilih semua hasil" terpilih={semua} disabled={!hasil.length}
              sebagian={!semua && hasil.some((b) => pilihan.includes(b.id))} ubah={(v) => centang(hasil.map((b) => b.id), v)} /></CentangHP></TableHead>
            <TableHead>Nama</TableHead><TableHead>SKU</TableHead><TableHead>Satuan</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {hasil.map((b) => <TableRow key={b.id}>
              <TableCell><CentangHP><CentangTabel label={"Pilih " + b.nama} terpilih={pilihan.includes(b.id)} ubah={(v) => centang([b.id], v)} /></CentangHP></TableCell>
              <TableCell><TeksSel bukaSaatDiketuk>{b.nama}</TeksSel></TableCell><TableCell>{b.sku ?? "—"}</TableCell>
              <TableCell>{b.satuan.map((s) => s.nama).join(", ")}</TableCell>
            </TableRow>)}
            {!hasil.length && <TableRow><TableCell colSpan={4} className="h-24 text-center">Barang tidak ditemukan.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </TabelGeser></div>
      <p className="text-sm">{pilihan.length} dipilih</p>
      <DialogFooter><Button type="button" variant="outline" onClick={tutup}>Batal</Button>
        <Button type="button" onClick={() => terapkan(pilihan)}>Terapkan</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}

export function BarangDiterima({ edit, outlet, ck, baris, katalog, barisPO, sibuk, ubah }: {
  edit: boolean; outlet: string; ck: boolean; baris: BarisIsi[]; katalog: Bahan[]; barisPO: BarisIsi[]; sibuk: boolean; ubah: (baris: BarisIsi[]) => void;
}) {
  const [atur, setAtur] = useState(false);
  const hp = useHP();
  const ganti = (id: string, isi: Partial<BarisIsi>) => ubah(baris.map((r) => r.bahan_id === id ? { ...r, ...isi } : r));
  const isiBaris = baris.map((r) => {
    const b = katalog.find((x) => x.id === r.bahan_id);
    const satuan = b?.satuan.find((u) => u.id === r.satuan_id);
    const nama = b?.nama ?? "Barang";
    const dasar = b?.satuan.find((u) => u.faktor === 1);
    const belum = ck && !r.harga_satuan;
    const total = subtotal(r.qty, r.harga_satuan);
    return {
      id: r.bahan_id, nama,
      keterangan: <>
        {b?.sku && <span className="block text-xs text-muted-foreground">{b.sku}</span>}
        {belum && <span className="block text-xs text-warning-foreground">Belum ditautkan</span>}
        {satuan && dasar && satuan.faktor !== 1 && <span className="block text-xs text-muted-foreground">1 {satuan.nama} = {formatNumber(satuan.faktor)} {dasar.nama}</span>}
      </>,
      jumlah: <InputAngka aria-label={"Jumlah " + nama} desimal={3} value={r.qty} disabled={!edit || sibuk} ubah={(qty) => ganti(r.bahan_id, { qty })} />,
      satuan: <Pilihan label={"Satuan " + nama} value={r.satuan_id ?? ""} disabled={!edit || sibuk} className="max-sm:min-w-24"
        opsi={(b?.satuan ?? []).map((u) => ({ value: u.id, label: u.nama }))} ubah={(id) => {
          const u = b?.satuan.find((x) => x.id === id);
          if (u) ganti(r.bahan_id, { satuan_id: u.id, konversi: u.faktor, harga_satuan: hargaSatuan(u, ck) });
        }} />,
      harga: <InputAngka aria-label={"Harga " + nama} uang desimal={3} value={r.harga_satuan} disabled={!edit || sibuk || ck}
        ubah={(harga_satuan) => ganti(r.bahan_id, { harga_satuan })} />,
      subtotal: <output aria-label={"Subtotal " + nama} className="flex h-9 items-center justify-end tabular-nums max-sm:h-11">
        {total === null || belum ? "—" : formatRupiah(total)}</output>,
      hapus: <Button type="button" variant="ghost" size="icon" className="max-sm:size-11" aria-label={"Hapus " + nama} disabled={sibuk}
        onClick={() => ubah(baris.filter((x) => x !== r))}><Trash2 /></Button>,
    };
  });
  const kosong = "Belum ada barang." + (edit ? outlet ? " Pilih bahan dari Atur Barang." : " Pilih outlet lebih dulu." : "");
  return <>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-base font-semibold">Barang Diterima</h2>
      {edit && <TombolAksi aksi="tambah" type="button" disabled={!outlet || sibuk} onClick={() => setAtur(true)}>Atur Barang</TombolAksi>}
    </div>
    {hp && edit ? <div className="grid gap-3">
      {isiBaris.map((r) => <Card key={r.id} role="group" aria-label={r.nama} className="gap-2 bg-background p-3">
        <div className="flex items-start justify-between gap-2"><div><p className="font-medium">{r.nama}</p>{r.keterangan}</div>{r.hapus}</div>
        <div className="grid grid-cols-2 gap-2"><Isian label="Jumlah">{r.jumlah}</Isian><Isian label="Satuan">{r.satuan}</Isian></div>
        <Isian label="Harga Satuan (Rp)">{r.harga}</Isian>
        <div className="flex items-center justify-between text-sm"><span>Subtotal</span>{r.subtotal}</div>
      </Card>)}
      {!isiBaris.length && <p className="py-6 text-center text-sm text-muted-foreground">{kosong}</p>}
    </div> : <TabelGeser hapus={edit}>
      <Table aria-label="Barang Diterima" className="w-full">
        <TableHeader className="bg-muted"><TableRow>
          <TableHead>Barang</TableHead><TableHead angka>Jumlah</TableHead><TableHead>Satuan</TableHead>
          <TableHead angka>Harga Satuan (Rp)</TableHead><TableHead angka>Subtotal (Rp)</TableHead>
          {edit && <TableHead><span className="sr-only">Hapus</span></TableHead>}
        </TableRow></TableHeader>
        <TableBody>
          {!isiBaris.length && <TableRow><TableCell colSpan={edit ? 6 : 5} className="h-24 text-center whitespace-normal text-muted-foreground">{kosong}</TableCell></TableRow>}
          {isiBaris.map((r) => <TableRow key={r.id}>
            <TableCell><TeksSel bukaSaatDiketuk>{r.nama}</TeksSel>{r.keterangan}</TableCell>
            <TableCell angka><div className="ml-auto w-24 sm:w-28">{r.jumlah}</div></TableCell>
            <TableCell>{r.satuan}</TableCell>
            <TableCell angka><div className="ml-auto w-28 sm:w-36">{r.harga}</div></TableCell>
            <TableCell angka>{r.subtotal}</TableCell>
            {edit && <TableCell>{r.hapus}</TableCell>}
          </TableRow>)}
        </TableBody>
      </Table>
    </TabelGeser>}
    {atur && edit && <AturBarang katalog={katalog} nilai={baris.map((r) => r.bahan_id)} tutup={() => setAtur(false)} terapkan={(ids) => {
      ubah(ids.flatMap((id) => {
        const lama = baris.find((r) => r.bahan_id === id);
        const b = katalog.find((x) => x.id === id);
        const baru = lama ?? barisPO.find((r) => r.bahan_id === id) ?? (b && barisBaru(b, ck));
        return baru ? [baru] : [];
      }));
      setAtur(false);
    }} />}
  </>;
}
