"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { formatNumber } from "@ssn/domain";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Input } from "../../gaya/b/_ui/input";
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "../../gaya/b/_ui/select";
import { PesanInduk } from "../_bersama/induk";
import { latarIsian } from "../_bersama/kartu-catatan";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../_bersama/tabel-dasar";
import { hapusKategoriProduk, simpanKategoriProduk } from "./data-acuan";

export type KategoriAcuan = { id: string; nama: string; dipakai: number };

export function PilihanKategori({ id, nilai, daftar, pilih }: {
  id: string; nilai: string; daftar: KategoriAcuan[]; pilih: (id: string) => void;
}) {
  const [atur, setAtur] = useState(false);
  const itemAtur = "atur-kategori";
  const namaAtur = "Atur kategori…";
  const items = [{ value: "", label: "Pilih kategori" }, ...daftar.map(({ id, nama }) => ({ value: id, label: nama })),
    { value: itemAtur, label: namaAtur }];
  return <>
    <Select items={items} value={nilai} onValueChange={(value) => {
      if (value === itemAtur) setAtur(true);
      else pilih(value ?? "");
    }}>
      <SelectTrigger id={id} className={"w-full min-w-0 " + latarIsian}>
        <SelectValue className="block! min-w-0 truncate" />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {items.slice(0, -1).map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
        <SelectSeparator />
        <SelectItem value={itemAtur}><Pencil />{namaAtur}</SelectItem>
      </SelectContent>
    </Select>
    {atur && <DialogKategori daftar={daftar} tutup={() => setAtur(false)} hapus={(idHapus) => {
      hapusKategoriProduk(idHapus);
      if (nilai === idHapus) pilih("");
    }} />}
  </>;
}

function DialogKategori({ daftar, tutup, hapus }: {
  daftar: KategoriAcuan[]; tutup: () => void; hapus: (id: string) => void;
}) {
  const [baru, setBaru] = useState("");
  const [ubah, setUbah] = useState<{ id: string; nama: string }>();
  const [konfirmasi, setKonfirmasi] = useState<KategoriAcuan>();
  const [terkunci, setTerkunci] = useState<KategoriAcuan>();
  const [galat, setGalat] = useState("");

  function jalankan(aksi: () => void) {
    setGalat("");
    try {
      aksi();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Kategori gagal disimpan.");
    }
  }

  return <Dialog open onOpenChange={(buka) => {
    if (!buka) {
      if (konfirmasi) setKonfirmasi(undefined);
      else tutup();
    }
  }}>
    <DialogContent className="max-h-[85dvh] min-w-0 overflow-y-auto sm:max-w-[460px]" showCloseButton={false}>
      <DialogHeader>
        <DialogTitle>{konfirmasi ? 'Hapus kategori "' + konfirmasi.nama + '"?' : "Atur Kategori"}</DialogTitle>
        <DialogDescription>{konfirmasi ? "Tidak ada produk yang memakai kategori ini." : "Kategori untuk Acuan Produksi."}</DialogDescription>
      </DialogHeader>
      {galat && <PesanInduk gagal>{galat}</PesanInduk>}
      {konfirmasi ? <DialogFooter>
        <Button variant="outline" onClick={() => { setKonfirmasi(undefined); setGalat(""); }}>Batal</Button>
        <Button variant="outline" className="text-red-900 dark:text-red-200" onClick={() => jalankan(() => {
          hapus(konfirmasi.id);
          setKonfirmasi(undefined);
        })}>Hapus</Button>
      </DialogFooter> : <>
        <form className="flex min-w-0 items-center gap-2" onSubmit={(e) => {
          e.preventDefault();
          jalankan(() => { simpanKategoriProduk(baru); setBaru(""); });
        }}>
          <Input className={"min-w-0 flex-1 " + latarIsian} aria-label="Nama kategori baru" placeholder="Nama kategori baru"
            maxLength={30} value={baru} onChange={(e) => setBaru(e.target.value)} />
          <Button type="submit" variant="outline" disabled={!baru.trim()}><Plus />Tambah</Button>
        </form>
        <div className="min-w-0 overflow-hidden rounded-lg border bg-card [&>[data-slot=table-container]]:max-h-[40dvh]">
          <Table aria-label="Kategori produk" className="table-fixed" tabIndex={0}>
            <TableHeader className="sticky top-0 z-10 bg-muted"><TableRow>
              <TableHead scope="col">Nama kategori</TableHead>
              <TableHead scope="col" className="w-16" angka>Dipakai</TableHead>
              <TableHead scope="col" className="w-24" angka>Aksi</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {daftar.map((item) => <TableRow key={item.id}>
                <TableCell>{ubah?.id === item.id
                  ? <Input className={"min-w-0 w-full " + latarIsian} aria-label="Nama kategori" maxLength={30}
                    value={ubah.nama} onChange={(e) => setUbah({ ...ubah, nama: e.target.value })} />
                  : <span className="block truncate" title={item.nama}>{item.nama}</span>}</TableCell>
                <TableCell angka>{item.dipakai ? formatNumber(item.dipakai) : "—"}</TableCell>
                <TableCell angka>
                  {ubah?.id === item.id ? <Button variant="outline" className="px-2" size="sm" onClick={() => jalankan(() => {
                    simpanKategoriProduk(ubah.nama, ubah.id);
                    setUbah(undefined);
                  })}>Simpan</Button> : <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon-sm" aria-label={"Ubah " + item.nama} title="Ubah" onClick={() => {
                      setUbah({ id: item.id, nama: item.nama }); setTerkunci(undefined); setGalat("");
                    }}><Pencil /></Button>
                    {item.dipakai ? <span role="group" tabIndex={0} className="inline-flex rounded-md" aria-label={"Keterangan hapus " + item.nama}
                      onFocus={() => setTerkunci(item)} onPointerEnter={() => setTerkunci(item)} onClick={() => setTerkunci(item)}>
                      <Button variant="ghost" size="icon-sm" disabled className="disabled:opacity-35"
                        aria-label={"Hapus " + item.nama}><Trash2 /></Button>
                    </span> : <Button variant="ghost" size="icon-sm" className="text-destructive hover:text-destructive"
                      aria-label={"Hapus " + item.nama} title="Hapus" onClick={() => {
                        setKonfirmasi(item); setTerkunci(undefined); setGalat("");
                      }}><Trash2 /></Button>}
                  </div>}
                </TableCell>
              </TableRow>)}
              {!daftar.length && <TableRow><TableCell colSpan={3}>Belum ada kategori.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
        {ubah && <p className="text-xs text-muted-foreground">Nama baru langsung berlaku di semua produk yang memakainya.</p>}
        {terkunci && <p role="status" className="justify-self-end rounded-md bg-foreground px-2 py-1 text-xs text-background">
          Dipakai {formatNumber(terkunci.dipakai)} produk. Pindahkan dulu produknya ke kategori lain.
        </p>}
        <DialogFooter><Button onClick={tutup}>Selesai</Button></DialogFooter>
      </>}
    </DialogContent>
  </Dialog>;
}
