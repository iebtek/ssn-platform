"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../gaya/b/_ui/dialog";
import { Input } from "../../gaya/b/_ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "../../gaya/b/_ui/select";
import { AturKategori, PilihanKategori } from "../../central-kitchen/_bersama/atur-kategori";
import { DialogHapus } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { namaiPenjagaFokus } from "../../central-kitchen/_bersama/fokus";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { latarIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TeksSel,
} from "../../central-kitchen/_bersama/tabel-dasar";
import { rpcProduk, type MasterItem } from "../_bersama/data-produk";

const tabelPutih = "bg-background [&_tbody_td]:bg-background [&_thead_th]:bg-muted";

export function KategoriProduk({
  daftar,
  nilai,
  pilih,
  boleh,
  muatUlang,
}: {
  daftar: MasterItem[];
  nilai: string;
  pilih: (id: string) => void;
  boleh: boolean;
  muatUlang: () => Promise<void> | void;
}) {
  const [atur, setAtur] = useState(false);

  if (!boleh) {
    return (
      <Pilihan
        label="Kategori"
        disabled
        value={nilai}
        opsi={daftar.map((item) => ({ value: item.id, label: item.nama }))}
        ubah={pilih}
      />
    );
  }

  return (
    <>
      <PilihanKategori
        id="kategori-produk-outlet"
        jenis="produk"
        nilai={nilai}
        daftar={daftar}
        pilih={pilih}
        atur={() => setAtur(true)}
      />
      {atur && (
        <AturKategori
          data={daftar}
          jenis="produk"
          deskripsi="Kategori untuk Produk Utama dan Produk Paket."
          tutup={() => setAtur(false)}
          tambah={async (nama) => {
            const hasil = await rpcProduk("outlet_kategori_simpan", { nama });
            await muatUlang();
            if (!nilai) pilih(hasil.id);
          }}
          ubah={async (id, nama) => {
            await rpcProduk("outlet_kategori_simpan", { id, nama });
            await muatUlang();
          }}
          hapus={async (id) => {
            await rpcProduk("outlet_kategori_hapus", { id });
            if (nilai === id) pilih("");
            await muatUlang();
          }}
        />
      )}
    </>
  );
}

const aksiAturSatuan = "atur-satuan";

export function SatuanProduk({
  daftar,
  label,
  nilai,
  pilih,
  boleh,
  muatUlang,
}: {
  daftar: MasterItem[];
  label: string;
  nilai: string;
  pilih: (id: string) => void;
  boleh: boolean;
  muatUlang: () => Promise<void> | void;
}) {
  const [buka, setBuka] = useState(false);
  const opsi = daftar.map((s) => ({ value: s.id, label: s.nama }));

  if (!boleh) {
    return <Pilihan label={label} disabled value={nilai} opsi={opsi} ubah={pilih} />;
  }

  return (
    <>
      <Select
        items={[{ value: "", label: "Pilih satuan" }, ...opsi, { value: aksiAturSatuan, label: "Atur satuan…" }]}
        value={nilai}
        onValueChange={(value) => {
          if (value === aksiAturSatuan) setBuka(true);
          else pilih(value ?? "");
        }}
      >
        <SelectTrigger aria-label={label} className={"w-full min-w-0 " + latarIsian}>
          <SelectValue className="block! min-w-0 truncate" />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {opsi.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
          <SelectSeparator />
          <SelectItem value={aksiAturSatuan}>
            <Pencil aria-hidden="true" />
            Atur satuan…
          </SelectItem>
        </SelectContent>
      </Select>
      {buka && (
        <AturSatuanDialog
          daftar={daftar}
          tutup={() => setBuka(false)}
          muatUlang={muatUlang}
          terpilih={(id) => {
            if (!nilai) pilih(id);
          }}
          terhapus={(id) => {
            if (nilai === id) pilih("");
          }}
        />
      )}
    </>
  );
}

function AturSatuanDialog({
  daftar,
  tutup,
  muatUlang,
  terpilih,
  terhapus,
}: {
  daftar: MasterItem[];
  tutup: () => void;
  muatUlang: () => Promise<void> | void;
  terpilih: (id: string) => void;
  terhapus: (id: string) => void;
}) {
  const [baru, setBaru] = useState("");
  const [sunting, setSunting] = useState<{ id: string; nama: string }>();
  const [calonHapus, setCalonHapus] = useState<MasterItem>();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");

  async function jalankan(aksi: () => Promise<void>) {
    if (sibuk) return;
    setSibuk(true);
    setGalat("");
    try {
      await aksi();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Satuan gagal disimpan.");
    } finally {
      setSibuk(false);
    }
  }

  if (calonHapus) {
    return (
      <DialogHapus
        open
        nama={`satuan "${calonHapus.nama}"`}
        deskripsi="Tidak ada resep atau produk yang memakai satuan ini."
        labelAksi="Hapus"
        sibuk={sibuk}
        tutup={() => setCalonHapus(undefined)}
        konfirmasi={async () => {
          await jalankan(async () => {
            await rpcProduk("outlet_satuan_hapus", { id: calonHapus.id });
            terhapus(calonHapus.id);
            await muatUlang();
            setCalonHapus(undefined);
          });
        }}
      />
    );
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) tutup(); }}>
      <DialogContent ref={namaiPenjagaFokus} className="max-h-[85dvh] min-w-0 overflow-y-auto sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Atur Satuan</DialogTitle>
          <DialogDescription>Satuan hasil untuk Master Resep dan Produk Utama.</DialogDescription>
        </DialogHeader>
        {galat && <PesanInduk gagal>{galat}</PesanInduk>}
        <div className="flex min-w-0 items-center gap-2">
          <Input
            className={"min-w-0 flex-1 " + latarIsian}
            aria-label="Nama satuan baru"
            placeholder="Nama satuan baru"
            value={baru}
            maxLength={30}
            onChange={(e) => setBaru(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && baru.trim()) {
                e.preventDefault();
                void jalankan(async () => {
                  const res = await rpcProduk("outlet_satuan_simpan", { nama: baru.trim() });
                  setBaru("");
                  await muatUlang();
                  terpilih(res.id);
                });
              }
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={!baru.trim() || sibuk}
            onClick={() =>
              void jalankan(async () => {
                const res = await rpcProduk("outlet_satuan_simpan", { nama: baru.trim() });
                setBaru("");
                await muatUlang();
                terpilih(res.id);
              })
            }
          >
            <Plus /> Tambah
          </Button>
        </div>
        <div className="min-w-0 overflow-hidden rounded-lg border bg-card [&>[data-slot=table-container]]:max-h-[40dvh]">
          <Table aria-label="Satuan hasil" className={"table-fixed " + tabelPutih}>
            <TableHeader className="sticky top-0 z-10 bg-muted">
              <TableRow>
                <TableHead scope="col">Nama satuan</TableHead>
                <TableHead scope="col" angka className="w-16">Dipakai</TableHead>
                <TableHead scope="col" angka className="w-24">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {daftar.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    {sunting?.id === item.id ? (
                      <Input
                        className={"w-full min-w-0 " + latarIsian}
                        aria-label="Nama satuan"
                        value={sunting.nama}
                        maxLength={30}
                        onChange={(e) => setSunting({ id: item.id, nama: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && sunting.nama.trim()) {
                            e.preventDefault();
                            void jalankan(async () => {
                              await rpcProduk("outlet_satuan_simpan", { id: item.id, nama: sunting.nama.trim() });
                              setSunting(undefined);
                              await muatUlang();
                            });
                          }
                        }}
                      />
                    ) : (
                      <TeksSel className="block max-w-full">{item.nama}</TeksSel>
                    )}
                  </TableCell>
                  <TableCell angka>{item.dipakai || "—"}</TableCell>
                  <TableCell angka>
                    <div className="flex justify-end gap-1">
                      {sunting?.id === item.id ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={!sunting.nama.trim() || sibuk}
                          onClick={() =>
                            void jalankan(async () => {
                              await rpcProduk("outlet_satuan_simpan", { id: item.id, nama: sunting.nama.trim() });
                              setSunting(undefined);
                              await muatUlang();
                            })
                          }
                        >
                          Simpan
                        </Button>
                      ) : (
                        <>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Ubah ${item.nama}`}
                            onClick={() => { setSunting({ id: item.id, nama: item.nama }); setGalat(""); }}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={item.dipakai > 0}
                            aria-label={`Hapus ${item.nama}`}
                            title={item.dipakai > 0 ? "Masih dipakai produk atau resep." : "Hapus"}
                            className="text-action-primary hover:text-action-primary disabled:opacity-35"
                            onClick={() => setCalonHapus(item)}
                          >
                            <Trash2 />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!daftar.length && (
                <TableRow>
                  <TableCell colSpan={3}>Belum ada satuan.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <DialogFooter>
          <Button type="button" onClick={tutup}>Selesai</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

