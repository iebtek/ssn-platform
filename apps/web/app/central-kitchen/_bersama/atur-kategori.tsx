"use client";

import { useId, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@ssn/ui/components/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Input } from "../../gaya/b/_ui/input";
import { namaiPenjagaFokus } from "./fokus";
import { formatNumber } from "./isian";
import { PesanInduk } from "./induk";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "./tabel-dasar";

export type Kategori = { id: string; nama: string; dipakai: number };

export function AturKategori({ data, jenis, tutup, gagalMuat, muat, tambah, ubah, hapus }: {
  data: Kategori[] | undefined;
  jenis: "bahan" | "produk";
  tutup: () => void;
  gagalMuat: string;
  muat: () => void;
  tambah: (nama: string) => Promise<void>;
  ubah: (id: string, nama: string) => Promise<void>;
  hapus: (id: string) => Promise<void>;
}) {
  const [baru, setBaru] = useState("");
  const [sunting, setSunting] = useState<{ id: string; nama: string }>();
  const [calonHapus, setCalonHapus] = useState<Kategori>();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const [keteranganId, setKeteranganId] = useState<string>();
  const awalanDeskripsi = useId();
  const keterangan = data?.find((k) => k.id === keteranganId && k.dipakai);
  const alasanHapus = (k: Kategori) =>
    "Dipakai " + formatNumber(k.dipakai) + " " + jenis + ". Pindahkan dulu ke kategori lain.";

  async function jalankan(aksi: () => Promise<void>) {
    if (sibuk) return;
    setSibuk(true);
    setGalat("");
    try {
      await aksi();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Kategori gagal diperbarui.");
    } finally {
      setSibuk(false);
    }
  }

  function tambahBaru() {
    if (!baru.trim()) return;
    void jalankan(async () => {
      await tambah(baru.trim());
      setBaru("");
    });
  }

  function simpanNama() {
    if (!sunting?.nama.trim()) return;
    void jalankan(async () => {
      await ubah(sunting.id, sunting.nama.trim());
      setSunting(undefined);
    });
  }

  return (
    <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
      <DialogContent ref={namaiPenjagaFokus} className="max-h-[85dvh] min-w-0 overflow-y-auto">
        <div className="space-y-1">
          <DialogTitle>Atur Kategori</DialogTitle>
          <DialogDescription>Kategori untuk {jenis === "bahan" ? "Bahan Baku" : "Acuan Produksi"}.</DialogDescription>
        </div>
        {galat && <PesanInduk gagal>{galat}</PesanInduk>}
        {gagalMuat ? <div className="grid gap-2">
          <PesanInduk gagal>{gagalMuat}</PesanInduk>
          <Button type="button" variant="outline" className="w-fit" onClick={muat}>Coba lagi</Button>
        </div> : data === undefined ? <p role="status">Memuat kategori…</p> : <>
          <div className="flex min-w-0 items-center gap-2">
            <Input aria-label="Nama kategori baru" placeholder="Nama kategori baru" value={baru}
              maxLength={30} disabled={sibuk} onChange={(e) => setBaru(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); tambahBaru(); } }} />
            <Button type="button" variant="outline" disabled={sibuk || !baru.trim()} onClick={tambahBaru}>
              <Plus /> Tambah
            </Button>
          </div>
          <div className="min-w-0 overflow-hidden rounded-lg border">
            <Table aria-label="Kategori" tabIndex={0} className="table-fixed">
              <TableHeader className="bg-muted"><TableRow>
                <TableHead scope="col">Nama kategori</TableHead>
                <TableHead scope="col" angka className="w-16">Dipakai</TableHead>
                <TableHead scope="col" className="w-24 text-right">Aksi</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {data.map((k) => (
                  <TableRow key={k.id}>
                    <TableCell>
                      {sunting?.id === k.id ?
                        <Input aria-label={"Nama kategori " + k.nama} value={sunting.nama} maxLength={30}
                          disabled={sibuk} onChange={(e) => setSunting({ id: k.id, nama: e.target.value })}
                          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); simpanNama(); } }} />
                        : <TeksSel className="block max-w-full">{k.nama}</TeksSel>}
                    </TableCell>
                    <TableCell angka>{k.dipakai ? formatNumber(k.dipakai) : "—"}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        {sunting?.id === k.id ? (
                          <Button type="button" size="sm" variant="outline" disabled={sibuk || !sunting.nama.trim()} onClick={simpanNama}>Simpan</Button>
                        ) : <>
                          <Button type="button" variant="ghost" size="icon" className="size-8"
                            aria-label={"Ubah " + k.nama} disabled={sibuk} onClick={() => setSunting(k)}>
                            <Pencil />
                          </Button>
                          {k.dipakai ? (
                            <>
                              <Button type="button" variant="ghost" size="icon" className="size-8 opacity-50"
                                aria-disabled="true" aria-label={"Hapus " + k.nama}
                                aria-describedby={awalanDeskripsi + k.id}
                                onFocus={() => setKeteranganId(k.id)}
                                onPointerEnter={() => setKeteranganId(k.id)}>
                                <Trash2 />
                              </Button>
                              <span id={awalanDeskripsi + k.id} hidden>{alasanHapus(k)}</span>
                            </>
                          ) : (
                            <Button type="button" variant="ghost" size="icon" className="size-8 text-destructive"
                              aria-label={"Hapus " + k.nama} disabled={sibuk} onClick={() => setCalonHapus(k)}>
                              <Trash2 />
                            </Button>
                          )}
                        </>}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {!data.length && <TableRow><TableCell colSpan={3}>Belum ada kategori.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
          {keterangan && <p role="status" className="rounded-md bg-muted p-2 text-sm">{alasanHapus(keterangan)}</p>}
          {sunting && <p className="text-sm text-muted-foreground">Nama baru langsung berlaku di semua {jenis} yang memakainya.</p>}
        </>}
        <Button type="button" className="justify-self-end" disabled={sibuk} onClick={tutup}>Selesai</Button>
      </DialogContent>
      <AlertDialog open={!!calonHapus} onOpenChange={(buka) => { if (!buka && !sibuk) setCalonHapus(undefined); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus kategori “{calonHapus?.nama}”?</AlertDialogTitle>
            <AlertDialogDescription>Tidak ada {jenis} yang memakai kategori ini.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={sibuk}>Batal</AlertDialogCancel>
            <Button type="button" variant="destructive" disabled={sibuk}
              onClick={() => {
                if (!calonHapus) return;
                const { id } = calonHapus;
                setCalonHapus(undefined);
                void jalankan(() => hapus(id));
              }}>Hapus</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
