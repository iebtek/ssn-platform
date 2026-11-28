"use client";

import { useId, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Input } from "../../gaya/b/_ui/input";
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "../../gaya/b/_ui/select";
import { latarIsian } from "./kartu-catatan";
import { namaiPenjagaFokus } from "./fokus";
import { formatNumber } from "./isian";
import { PesanInduk } from "./induk";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "./tabel-dasar";

export type Kategori = { id: string; nama: string; dipakai: number };

export function PilihanKategori({ id, nilai, daftar, pilih, atur, jenis = "bahan" }: {
  id?: string;
  nilai: string;
  daftar: Pick<Kategori, "id" | "nama">[];
  pilih: (id: string) => void;
  atur: () => void;
  jenis?: "bahan" | "produk";
}) {
  const itemAtur = { value: "atur-kategori", label: "Atur kategori…" };
  const pilihan = [{ value: "", label: "Pilih kategori" }, ...daftar.map(({ id, nama }) => ({ value: id, label: nama }))];

  return <Select items={[...pilihan, itemAtur]} value={nilai} onValueChange={(value) => {
    if (value === itemAtur.value) atur();
    else pilih(value ?? "");
  }}>
    <SelectTrigger id={id} className={"w-full min-w-0 " + latarIsian}>
      <SelectValue className="block! min-w-0 truncate" title={pilihan.find(({ value }) => value === nilai)?.label} />
    </SelectTrigger>
    <SelectContent alignItemWithTrigger={false}>
      {pilihan.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
      <SelectSeparator />
      <SelectItem value={itemAtur.value} className={jenis === "bahan" ? "font-medium" : undefined}>
        <Pencil aria-hidden="true" />{itemAtur.label}
      </SelectItem>
    </SelectContent>
  </Select>;
}

export function AturKategori({ data, jenis, tutup, gagalMuat, muat, tambah, ubah, hapus }: {
  data: Kategori[] | undefined;
  jenis: "bahan" | "produk";
  tutup: () => void;
  gagalMuat?: string;
  muat?: () => void;
  tambah: (nama: string) => void | Promise<void>;
  ubah: (id: string, nama: string) => void | Promise<void>;
  hapus: (id: string) => void | Promise<void>;
}) {
  const [baru, setBaru] = useState("");
  const [sunting, setSunting] = useState<{ id: string; nama: string }>();
  const [calonHapus, setCalonHapus] = useState<Kategori>();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const [keteranganId, setKeteranganId] = useState<string>();
  const produk = jenis === "produk";
  const awalanDeskripsi = useId();
  const keterangan = data?.find((k) => k.id === keteranganId && k.dipakai);
  const alasanHapus = (k: Kategori) =>
    "Dipakai " + formatNumber(k.dipakai) + " " + jenis + ". Pindahkan dulu " +
    (produk ? "produknya " : "") + "ke kategori lain.";

  async function jalankan(aksi: () => void | Promise<void>) {
    if (sibuk) return;
    setSibuk(true);
    setGalat("");
    try {
      await aksi();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : produk ? "Kategori gagal disimpan." : "Kategori gagal diperbarui.");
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
    <Dialog open onOpenChange={(buka) => {
      if (buka || sibuk) return;
      if (calonHapus) setCalonHapus(undefined);
      else tutup();
    }}>
      <DialogContent ref={namaiPenjagaFokus} className="max-h-[85dvh] min-w-0 overflow-y-auto sm:max-w-[460px]"
        showCloseButton={false} role={calonHapus && !produk ? "alertdialog" : "dialog"}>
        <DialogHeader>
          <DialogTitle>{calonHapus ? 'Hapus kategori "' + calonHapus.nama + '"?' : "Atur Kategori"}</DialogTitle>
          <DialogDescription>{calonHapus ? "Tidak ada " + jenis + " yang memakai kategori ini."
            : "Kategori untuk " + (jenis === "bahan" ? "Bahan Baku" : "Acuan Produksi") + "."}</DialogDescription>
        </DialogHeader>
        {galat && <PesanInduk gagal>{galat}</PesanInduk>}
        {calonHapus ? <DialogFooter>
          <Button type="button" variant="outline" ref={produk ? undefined : (tombol) => tombol?.focus()}
            onClick={() => setCalonHapus(undefined)}>Batal</Button>
          <Button type="button" variant="outline"
            className={produk ? "text-red-900 dark:text-red-200" : "text-destructive hover:text-destructive"}
            onClick={() => {
              if (!produk) setCalonHapus(undefined);
              void jalankan(async () => {
                await hapus(calonHapus.id);
                if (produk) setCalonHapus(undefined);
              });
            }}>Hapus</Button>
        </DialogFooter> : <>
          {gagalMuat ? <div className="grid gap-2">
            <PesanInduk gagal>{gagalMuat}</PesanInduk>
            <Button type="button" variant="outline" className="w-fit" onClick={muat}>Coba lagi</Button>
          </div> : data === undefined ? <p role="status">Memuat kategori…</p> : <>
            <div className="flex min-w-0 items-center gap-2">
              <Input className={"min-w-0 flex-1 " + latarIsian} aria-label="Nama kategori baru" placeholder="Nama kategori baru" value={baru}
                maxLength={30} disabled={sibuk} onChange={(e) => setBaru(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); tambahBaru(); } }} />
              <Button type="button" variant="outline" disabled={sibuk || !baru.trim()} onClick={tambahBaru}>
                <Plus /> Tambah
              </Button>
            </div>
            <div className="min-w-0 overflow-hidden rounded-lg border bg-card [&>[data-slot=table-container]]:max-h-[40dvh]">
              <Table aria-label={produk ? "Kategori produk" : "Kategori"} tabIndex={0} className="table-fixed">
                <TableHeader className="sticky top-0 z-10 bg-muted"><TableRow>
                  <TableHead scope="col">Nama kategori</TableHead>
                  <TableHead scope="col" angka className="w-16">Dipakai</TableHead>
                  <TableHead scope="col" angka className="w-24">Aksi</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {data.map((k) => (
                    <TableRow key={k.id}>
                      <TableCell>
                        {sunting?.id === k.id ?
                          <Input className={"min-w-0 w-full " + latarIsian} aria-label={produk ? "Nama kategori" : "Nama kategori " + k.nama} value={sunting.nama} maxLength={30}
                            disabled={sibuk} onChange={(e) => setSunting({ id: k.id, nama: e.target.value })}
                            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); simpanNama(); } }} />
                          : <TeksSel className="block max-w-full">{k.nama}</TeksSel>}
                      </TableCell>
                      <TableCell angka>{k.dipakai ? formatNumber(k.dipakai) : "—"}</TableCell>
                      <TableCell angka>
                        <div className="flex justify-end gap-1">
                          {sunting?.id === k.id ? (
                            <Button type="button" size="sm" variant="outline" className="px-2" disabled={sibuk || !sunting.nama.trim()} onClick={simpanNama}>Simpan</Button>
                          ) : <>
                            <Button type="button" variant="ghost" size="icon-sm" title="Ubah"
                              aria-label={"Ubah " + k.nama} disabled={sibuk} onClick={() => {
                                setSunting(k);
                                setKeteranganId(undefined);
                                setGalat("");
                              }}>
                              <Pencil />
                            </Button>
                            {k.dipakai ? produk ? (
                              <span role="group" tabIndex={0} className="inline-flex rounded-md" aria-label={"Keterangan hapus " + k.nama}
                                onFocus={() => setKeteranganId(k.id)} onPointerEnter={() => setKeteranganId(k.id)} onClick={() => setKeteranganId(k.id)}>
                                <Button type="button" variant="ghost" size="icon-sm" disabled className="disabled:opacity-35"
                                  aria-label={"Hapus " + k.nama}><Trash2 /></Button>
                              </span>
                            ) : (
                              <>
                                <Button type="button" variant="ghost" size="icon-sm" className="opacity-35"
                                  aria-disabled="true" aria-label={"Hapus " + k.nama}
                                  aria-describedby={awalanDeskripsi + k.id}
                                  onFocus={() => setKeteranganId(k.id)}
                                  onPointerEnter={() => setKeteranganId(k.id)}>
                                  <Trash2 />
                                </Button>
                                <span id={awalanDeskripsi + k.id} hidden>{alasanHapus(k)}</span>
                              </>
                            ) : (
                              <Button type="button" variant="ghost" size="icon-sm" className="text-destructive hover:text-destructive"
                                aria-label={"Hapus " + k.nama} title="Hapus" disabled={sibuk} onClick={() => {
                                  setCalonHapus(k);
                                  setKeteranganId(undefined);
                                  setGalat("");
                                }}>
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
            {sunting && <p className="text-xs text-muted-foreground">Nama baru langsung berlaku di semua {jenis} yang memakainya.</p>}
            {keterangan && <p role="status" className="justify-self-end rounded-md bg-foreground px-2 py-1 text-xs text-background">{alasanHapus(keterangan)}</p>}
          </>}
          <DialogFooter><Button type="button" disabled={sibuk} onClick={tutup}>Selesai</Button></DialogFooter>
        </>}
      </DialogContent>
    </Dialog>
  );
}
