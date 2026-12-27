import { useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { Trash2 } from "lucide-react";
import { Input } from "../../gaya/b/_ui/input";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { formatNumber, formatRupiah } from "../../central-kitchen/_bersama/isian";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { CentangTabel } from "../../central-kitchen/_bersama/tabel-pilihan";
import { CentangHP, TabelGeser } from "../../central-kitchen/_bersama/tabel-geser";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { hargaAwal, subtotal, type BahanPO, type BarisPO, type IsianBarisPO } from "./data";

function PemilihBarang({ katalog, nilai, ck, tutup, terapkan }: {
  katalog: BahanPO[]; nilai: IsianBarisPO[]; ck: boolean; tutup: () => void; terapkan: (v: IsianBarisPO[]) => void;
}) {
  const [cari, setCari] = useState("");
  const [ids, setIds] = useState(nilai.map((r) => r.bahan));
  const kata = cari.trim().toLocaleLowerCase("id");
  const hasil = katalog.filter((b) => [b.nama,b.sku,...b.satuan.map((s) => s.sku ?? "")]
    .some((v) => v.toLocaleLowerCase("id").includes(kata)));
  return <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
    <DialogContent>
      <DialogHeader><DialogTitle>Atur Barang</DialogTitle><DialogDescription>Pilih barang untuk outlet tujuan.</DialogDescription></DialogHeader>
      <Input type="search" aria-label="Cari barang" placeholder="Cari nama atau SKU…" value={cari}
        onChange={(e) => setCari(e.target.value)} />
      <TabelGeser pemilih>
        <Table aria-label="Pilihan barang" className="w-full">
          <TableHeader><TableRow><TableHead>Barang</TableHead><TableHead>Pilih</TableHead></TableRow></TableHeader>
          <TableBody>
            {hasil.map((b) => <TableRow key={b.id}>
              <TableCell><TeksSel bukaSaatDiketuk>{b.nama}</TeksSel></TableCell>
              <TableCell><CentangHP><CentangTabel label={"Pilih " + b.nama} terpilih={ids.includes(b.id)}
                ubah={(pilih) => setIds((lama) => pilih ? [...lama,b.id] : lama.filter((id) => id!==b.id))} /></CentangHP></TableCell>
            </TableRow>)}
            {!hasil.length && <TableRow><TableCell colSpan={2}>Barang tidak ditemukan.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </TabelGeser>
      <DialogFooter>
        <Button variant="outline" onClick={tutup}>Batal</Button>
        <Button onClick={() => terapkan(ids.flatMap((id) => {
          const lama = nilai.find((r) => r.bahan === id);
          if (lama) return [lama];
          const satuan = katalog.find((b) => b.id === id)?.satuan[0];
          return satuan ? [{ bahan: id, satuan: satuan.id, qty: "", harga: hargaAwal(satuan,ck) }] : [];
        }))}>Terapkan</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}

export function BarangDipesan({ edit, nilai, tersimpan, katalog, ck, disabled, ubah }: {
  edit: boolean; nilai: IsianBarisPO[]; tersimpan: BarisPO[]; katalog: BahanPO[]; ck: boolean;
  disabled: boolean; ubah: (baris: IsianBarisPO[]) => void;
}) {
  const [atur, setAtur] = useState(false);
  function ganti(id: string, isi: Partial<IsianBarisPO>) {
    ubah(nilai.map((r) => r.bahan === id ? { ...r,...isi } : r));
  }
  return <>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-semibold">Barang Dipesan</h2>
      {edit && <TombolAksi aksi="ubah" disabled={disabled} onClick={() => setAtur(true)}>Atur Barang</TombolAksi>}
    </div>
    <TabelGeser hapus={edit}>
      <Table aria-label="Barang Dipesan" className="w-full">
        <TableHeader><TableRow>
          <TableHead>Barang</TableHead><TableHead angka>Jumlah</TableHead><TableHead>Satuan</TableHead>
          <TableHead angka>Harga satuan</TableHead><TableHead angka>Subtotal</TableHead>
          {edit && <TableHead>Aksi</TableHead>}
        </TableRow></TableHeader>
        <TableBody>
          {edit ? nilai.map((r) => {
            const b = katalog.find((b) => b.id === r.bahan);
            const s = b?.satuan.find((s) => s.id === r.satuan || (!r.satuan && s.nama === r.asal?.satuan));
            const nama = b?.nama ?? r.asal?.nama ?? "Barang";
            const harga = ck ? hargaAwal(s,true) : r.harga;
            const total = subtotal({ ...r, harga });
            const catatan = !b && !disabled ? "Barang tidak aktif atau tidak berlaku." : ck ? s?.alasan_harga : undefined;
            return <TableRow key={r.bahan}>
              <TableCell><TeksSel bukaSaatDiketuk>{nama}</TeksSel>{catatan &&
                <p className="truncate text-xs text-destructive" title={catatan}>{catatan}</p>}</TableCell>
              <TableCell angka><InputAngka aria-label={"Jumlah " + nama} desimal={3} value={r.qty}
                disabled={disabled} ubah={(qty) => ganti(r.bahan,{ qty })} /></TableCell>
              <TableCell><Pilihan label={"Satuan " + nama} value={s?.id ?? ""} disabled={disabled || !b}
                opsi={b?.satuan.map((u) => ({ value:u.id,label:u.nama })) ?? []} ubah={(id) => {
                  const u = b?.satuan.find((x) => x.id===id);
                  if (u) ganti(r.bahan,{ satuan:id,harga:hargaAwal(u,ck) });
                }} />
                {s && s.nama !== b?.satuan[0]?.nama && <p className="truncate text-xs text-muted-foreground">
                  1 {s.nama} = {formatNumber(s.faktor)} {b?.satuan[0]?.nama}
                </p>}
              </TableCell>
              <TableCell angka>{ck ? harga || "—" : <InputAngka aria-label={"Harga " + nama} uang desimal={3}
                value={harga} disabled={disabled} ubah={(harga) => ganti(r.bahan,{ harga })} />}</TableCell>
              <TableCell angka>{total === null ? "—" : formatRupiah(total)}</TableCell>
              <TableCell><Button type="button" variant="ghost" size="icon" aria-label={"Hapus " + nama}
                onClick={() => ubah(nilai.filter((p) => p !== r))} disabled={disabled}><Trash2 /></Button></TableCell>
            </TableRow>;
          }) : tersimpan.map((r) => <TableRow key={r.id}>
            <TableCell><TeksSel bukaSaatDiketuk>{r.nama}</TeksSel>{r.alasan_harga &&
              <p className="truncate text-xs text-muted-foreground" title={r.alasan_harga}>{r.alasan_harga}</p>}</TableCell>
            <TableCell angka>{r.qty == null ? "—" : formatNumber(r.qty)}</TableCell><TableCell>{r.satuan}</TableCell>
            <TableCell angka>{r.harga_satuan == null ? "—" : formatRupiah(r.harga_satuan)}</TableCell>
            <TableCell angka>{r.subtotal == null ? "—" : formatRupiah(r.subtotal)}</TableCell>
          </TableRow>)}
          {!(edit ? nilai.length : tersimpan.length) && <TableRow><TableCell colSpan={edit ? 6 : 5}>Belum ada barang.</TableCell></TableRow>}
        </TableBody>
      </Table>
    </TabelGeser>
    {edit && atur && <PemilihBarang katalog={katalog} nilai={nilai} ck={ck} tutup={() => setAtur(false)}
      terapkan={(r) => { ubah(r); setAtur(false); }} />}
  </>;
}
