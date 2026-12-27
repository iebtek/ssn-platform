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
import type { BahanProduk, MasterResepItem } from "../_bersama/data-produk";
import { formatModalRentang, type ResepData } from "../_bersama/produk-logika";

const tabelPutih = "bg-background [&_tbody_td]:bg-background [&_thead_th]:bg-muted";

export function PenyuntingResep({
  nilai,
  ubah,
  boleh,
  daftarMaster,
  daftarBahan = [],
  outletIds = [],
  terhubungBahan,
  tampilkanMaster = true,
  judulBahan = "Resep dasar",
}: {
  nilai: ResepData;
  ubah: (baru: ResepData) => void;
  boleh: boolean;
  daftarMaster: MasterResepItem[];
  daftarBahan?: BahanProduk[];
  outletIds?: string[];
  terhubungBahan: boolean;
  tampilkanMaster?: boolean;
  judulBahan?: string;
}) {
  const [pilihMaster, setPilihMaster] = useState("");
  const [pilihBahan, setPilihBahan] = useState("");
  const opsiMaster = daftarMaster
    .filter((m) => !nilai.master.some((row) => row.id === m.id))
    .map((m) => ({
      value: m.id,
      label: `${m.berlaku.kode} · ${m.berlaku.nama} (${m.berlaku.satuan_nama || "—"})`,
    }));
  const opsiBahan = daftarBahan
    .filter((b) => b.status === "aktif" && !nilai.bahan.some((row) => row.bahan_id === b.id))
    .map((b) => ({
      value: b.id,
      label: `${b.sku} · ${b.nama} (${b.satuan[0]?.satuan ?? "—"})`,
    }));
  const pesanBahanKosong = daftarBahan.some((b) => b.status === "aktif")
    ? "Semua bahan baku sudah ditambahkan"
    : "Belum ada bahan baku. Tambah di menu Bahan Baku.";
  const pesanMasterKosong = daftarMaster.length
    ? "Semua Master Resep sudah ditambahkan"
    : "Belum ada Master Resep.";
  const modalBarisBahan = (bahanId: string, satuanId: string | null, jumlah: number) => {
    if (!outletIds.length) return "—";
    const b = daftarBahan.find((item) => item.id === bahanId);
    const sat = satuanId ? b?.satuan.find((s) => s.id === satuanId) : b?.satuan[0];
    if (!b || !sat) return "Belum ada harga";
    return formatModalRentang(
      outletIds.map((oid) => {
        const h = b.harga_modal[oid];
        return h === null || h === undefined ? null : jumlah * Number(sat.konversi_ke_dasar) * Number(h);
      }),
    );
  };

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">{judulBahan}</p>
        {boleh && (
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {terhubungBahan && (
              <>
                <Pilihan
                  label="Tambah Bahan"
                  value={pilihBahan}
                  opsi={opsiBahan}
                  ubah={setPilihBahan}
                  placeholder="Pilih Bahan Baku"
                  pesanKosong={pesanBahanKosong}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!pilihBahan}
                  onClick={() => {
                    const b = daftarBahan.find((item) => item.id === pilihBahan);
                    if (!b) return;
                    ubah({
                      ...nilai,
                      bahan: [
                        ...nilai.bahan,
                        { bahan_id: b.id, bahan_satuan_id: b.satuan[0]?.id ?? null, jumlah: 1 },
                      ],
                    });
                    setPilihBahan("");
                  }}
                >
                  <Plus aria-hidden="true" /> Tambah bahan
                </Button>
              </>
            )}
            {tampilkanMaster && (
              <>
                <Pilihan
                  label="Tambah Master Resep"
                  value={pilihMaster}
                  opsi={opsiMaster}
                  ubah={setPilihMaster}
                  placeholder="Pilih Master Resep"
                  pesanKosong={pesanMasterKosong}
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
              </>
            )}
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
                <TableHead className="w-32">Satuan</TableHead>
                {terhubungBahan && <TableHead angka className="w-36">Modal</TableHead>}
                {boleh && <TableHead className="w-14"><span className="sr-only">Aksi</span></TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {nilai.bahan.map((row) => {
                const b = daftarBahan.find((item) => item.id === row.bahan_id);
                const satAktif = b?.satuan.filter((s) => s.status === "aktif" || s.id === row.bahan_satuan_id) ?? [];
                const satDipilih = satAktif.find((s) => s.id === row.bahan_satuan_id) ?? satAktif[0];
                return (
                  <TableRow key={`b-${row.bahan_id}`}>
                    <TableCell>
                      <TeksSel bukaSaatDiketuk>{b ? b.nama : "Bahan tidak ditemukan"}</TeksSel>
                      <span className="block text-xs text-muted-foreground">
                        Bahan baku{b ? ` · ${b.sku}` : ""}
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
                            bahan: nilai.bahan.map((item) =>
                              item.bahan_id === row.bahan_id
                                ? { ...item, jumlah: Number.isFinite(angka) && angka > 0 ? angka : 1 }
                                : item,
                            ),
                          });
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      {boleh && satAktif.length > 1 ? (
                        <Pilihan
                          label={`Satuan ${b?.nama ?? "bahan"}`}
                          value={satDipilih?.id ?? ""}
                          opsi={satAktif.map((s) => ({ value: s.id, label: s.satuan }))}
                          ubah={(bahan_satuan_id) =>
                            ubah({
                              ...nilai,
                              bahan: nilai.bahan.map((item) =>
                                item.bahan_id === row.bahan_id ? { ...item, bahan_satuan_id } : item,
                              ),
                            })
                          }
                        />
                      ) : (
                        satDipilih?.satuan || "—"
                      )}
                    </TableCell>
                    {terhubungBahan && <TableCell angka>{modalBarisBahan(row.bahan_id, satDipilih?.id ?? null, row.jumlah)}</TableCell>}
                    {boleh && (
                      <TableCell angka>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          aria-label={`Hapus ${b?.nama ?? "bahan"}`}
                          onClick={() =>
                            ubah({
                              ...nilai,
                              bahan: nilai.bahan.filter((item) => item.bahan_id !== row.bahan_id),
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
                      {terhubungBahan && <TableCell angka>—</TableCell>}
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

