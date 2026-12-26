"use client";

import { useState } from "react";
import { Button } from "@ssn/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../gaya/b/_ui/dialog";
import { KotakCari } from "../../central-kitchen/_bersama/kotak-cari";
import { IsiTabelKosong } from "../../central-kitchen/_bersama/tabel";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TeksSel,
} from "../../central-kitchen/_bersama/tabel-dasar";
import { CentangTabel } from "../../central-kitchen/_bersama/tabel-pilihan";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import type { EkstraItem } from "../_bersama/data-produk";
import { formatHargaTeks } from "../_bersama/produk-logika";

const tabelPutih = "bg-background [&_tbody_td]:bg-background [&_thead_th]:bg-muted";

export function KelompokEkstra({
  nilai,
  ubah,
  daftarEkstra,
  boleh,
}: {
  nilai: string[];
  ubah: (ids: string[]) => void;
  daftarEkstra: EkstraItem[];
  boleh: boolean;
}) {
  const [buka, setBuka] = useState(false);
  const [pilih, setPilih] = useState<string[]>([]);
  const [cari, setCari] = useState("");
  const kata = cari.trim().toLocaleLowerCase("id-ID");
  const cocok = (teks: string) => teks.toLocaleLowerCase("id-ID").includes(kata);

  function renderTabel(popup: boolean) {
    const baris = popup
      ? daftarEkstra.filter(
          (e) =>
            cocok(e.berlaku.nama) ||
            e.berlaku.pilihan.some((p) => cocok(p.nama)),
        )
      : daftarEkstra.filter((e) => nilai.includes(e.id));

    return (
      <div className={"min-w-0 overflow-auto rounded-lg border bg-background" + (popup ? " min-h-0" : "")}>
        <Table aria-label={popup ? "Kelompok ekstra" : "Ekstra terpasang"} className={tabelPutih}>
          <TableHeader className="bg-muted">
            <TableRow>
              {popup && <TableHead className="w-12">Pilih</TableHead>}
              <TableHead className="sm:w-[32%]">Kelompok</TableHead>
              <TableHead className="w-[28%] max-sm:hidden">Aturan</TableHead>
              <TableHead className="w-[40%] max-sm:hidden">Pilihan & Harga Kasir</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {baris.map((e) => {
              const v = e.berlaku;
              const wajib = v.wajib ? "Wajib" : "Opsional";
              const jumlah = v.beberapa ? "Pilih beberapa" : "Pilih satu";
              return (
                <TableRow key={e.id}>
                  {popup && (
                    <TableCell>
                      <CentangTabel
                        label={`Pilih ${v.nama}`}
                        terpilih={pilih.includes(e.id)}
                        disabled={e.status !== "aktif" && !nilai.includes(e.id)}
                        ubah={(ya) =>
                          setPilih(ya ? [...pilih, e.id] : pilih.filter((id) => id !== e.id))
                        }
                      />
                    </TableCell>
                  )}
                  <TableCell className="font-semibold whitespace-normal">
                    <TeksSel bukaSaatDiketuk>{v.nama}</TeksSel>
                    {e.status !== "aktif" && (
                      <span className="block text-xs font-normal text-muted-foreground">Belum tampil</span>
                    )}
                    <span className="block text-xs font-normal text-muted-foreground sm:hidden">
                      {wajib} · {jumlah.toLowerCase()}
                    </span>
                  </TableCell>
                  <TableCell className="max-sm:hidden">
                    <span className="block font-medium">{wajib}</span>
                    <span className="block text-xs text-muted-foreground">{jumlah}</span>
                  </TableCell>
                  <TableCell className="whitespace-normal max-sm:hidden">
                    <ul className="space-y-1">
                      {v.pilihan.map((p) => (
                        <li key={p.id} className="flex items-baseline justify-between gap-3">
                          <span className="min-w-0 wrap-anywhere">{p.nama}</span>
                          <span className="shrink-0 font-medium tabular-nums">
                            {formatHargaTeks(p.harga.kasir, true)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </TableCell>
                </TableRow>
              );
            })}
            {!baris.length && (
              <TableRow>
                <TableCell colSpan={popup ? 4 : 3}>
                  {popup && kata ? <IsiTabelKosong reset={() => setCari("")} /> : "Belum ada kelompok ekstra."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Ubah pilihan dan harga di Produk Ekstra.</p>
        {boleh && (
          <TombolAksi
            type="button"
            aksi="tambah"
            onClick={() => {
              setPilih(nilai);
              setCari("");
              setBuka(true);
            }}
          >
            Pilih kelompok ekstra
          </TombolAksi>
        )}
      </div>
      {renderTabel(false)}
      <Dialog open={buka} onOpenChange={setBuka}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] min-w-0 grid-rows-[auto_auto_minmax(0,1fr)_auto] sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Pilih kelompok ekstra</DialogTitle>
            <DialogDescription>Centang kelompok yang sudah tampil untuk dipasang di produk ini.</DialogDescription>
          </DialogHeader>
          <KotakCari
            aria-label="Cari kelompok ekstra"
            placeholder="Cari nama kelompok atau pilihan"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
          />
          {renderTabel(true)}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setBuka(false)}>
              Batal
            </Button>
            <Button
              type="button"
              onClick={() => {
                ubah(pilih);
                setBuka(false);
              }}
            >
              Terapkan ({pilih.length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

