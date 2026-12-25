"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Angka } from "../../central-kitchen/bahan-baku/angka";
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
import type { MasterResepItem } from "../_bersama/data-produk";
import type { ResepData } from "../_bersama/produk-logika";

const tabelPutih = "bg-background [&_tbody_td]:bg-background [&_thead_th]:bg-muted";

export function PenyuntingResep({
  nilai,
  ubah,
  boleh,
  daftarMaster,
  terhubungBahan,
  tampilkanMaster = true,
  judulBahan = "Resep dasar",
}: {
  nilai: ResepData;
  ubah: (baru: ResepData) => void;
  boleh: boolean;
  daftarMaster: MasterResepItem[];
  terhubungBahan: boolean;
  tampilkanMaster?: boolean;
  judulBahan?: string;
}) {
  const [pilihMaster, setPilihMaster] = useState("");
  const opsiMaster = daftarMaster
    .filter((m) => !nilai.master.some((row) => row.id === m.id))
    .map((m) => ({
      value: m.id,
      label: `${m.berlaku.kode} · ${m.berlaku.nama} (${m.berlaku.satuan_nama || "—"})`,
    }));

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">{judulBahan}</p>
        {boleh && tampilkanMaster && (
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Pilihan
              label="Tambah Master Resep"
              value={pilihMaster}
              opsi={opsiMaster}
              ubah={setPilihMaster}
              placeholder="Pilih Master Resep"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!pilihMaster}
              onClick={() => {
                if (!pilihMaster) return;
                ubah({
                  ...nilai,
                  master: [...nilai.master, { id: pilihMaster, jumlah: 1 }],
                });
                setPilihMaster("");
              }}
            >
              <Plus aria-hidden="true" /> Tambah
            </Button>
          </div>
        )}
      </div>

      {!terhubungBahan && (
        <p className="rounded-lg border border-dashed bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          Baris bahan baku outlet dan perhitungan HPP otomatis tersambung setelah P146-1b digabung ke main. Saat ini harga modal tampil Belum ada harga dan margin kotor tampil —.
        </p>
      )}

      {(tampilkanMaster && nilai.master.length > 0) || nilai.bahan.length > 0 ? (
        <div className="min-w-0 overflow-hidden rounded-lg border bg-background">
          <Table aria-label={judulBahan} className={tabelPutih}>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead className="w-full">Nama</TableHead>
                <TableHead angka className="w-32">Takaran</TableHead>
                <TableHead className="w-24">Satuan</TableHead>
                {boleh && <TableHead className="w-14"><span className="sr-only">Aksi</span></TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {tampilkanMaster &&
                nilai.master.map((row) => {
                  const mr = daftarMaster.find((m) => m.id === row.id);
                  return (
                    <TableRow key={row.id}>
                      <TableCell>
                        <TeksSel bukaSaatDiketuk>{mr ? mr.berlaku.nama : "Master Resep"}</TeksSel>
                        <span className="block text-xs text-muted-foreground">
                          Master Resep{mr ? ` · ${mr.berlaku.kode}` : ""}
                        </span>
                      </TableCell>
                      <TableCell angka>
                        <Angka
                          positif
                          desimal={6}
                          value={String(row.jumlah)}
                          disabled={!boleh}
                          ubah={(v) => {
                            const angka = Number(v);
                            ubah({
                              ...nilai,
                              master: nilai.master.map((m) =>
                                m.id === row.id ? { ...m, jumlah: Number.isFinite(angka) && angka > 0 ? angka : 1 } : m,
                              ),
                            });
                          }}
                        />
                      </TableCell>
                      <TableCell>{mr?.berlaku.satuan_nama || "—"}</TableCell>
                      {boleh && (
                        <TableCell angka>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            aria-label={`Hapus ${mr?.berlaku.nama ?? "Master Resep"}`}
                            onClick={() =>
                              ubah({
                                ...nilai,
                                master: nilai.master.filter((m) => m.id !== row.id),
                              })
                            }
                          >
                            <Trash2 aria-hidden="true" />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Belum ada baris resep.</p>
      )}
    </div>
  );
}

