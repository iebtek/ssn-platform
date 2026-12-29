"use client";

import { useState } from "react";
import { PopupPilihBarang } from "../../central-kitchen/_bersama/popup-pilih-barang";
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
import { CentangHP } from "../../central-kitchen/_bersama/tabel-geser";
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
  const terpasang = daftarEkstra.filter((e) => nilai.includes(e.id));

  function selKelompok(e: EkstraItem) {
    const v = e.berlaku;
    const wajib = v.wajib ? "Wajib" : "Opsional";
    const jumlah = v.beberapa ? "Pilih beberapa" : "Pilih satu";
    return (
      <>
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
      </>
    );
  }

  const kolom = [
    { judul: "Kelompok", className: "sm:w-[32%]" },
    { judul: "Aturan", className: "w-[28%] max-sm:hidden" },
    { judul: "Pilihan & Harga Kasir", className: "w-[40%] max-sm:hidden" },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Ubah pilihan dan harga di Produk Ekstra.</p>
        {boleh && (
          <TombolAksi
            type="button"
            aksi="tambah"
            onClick={() => setBuka(true)}
          >
            Pilih kelompok ekstra
          </TombolAksi>
        )}
      </div>
      <div className="min-w-0 overflow-auto rounded-lg border bg-background">
        <Table aria-label="Ekstra terpasang" className={tabelPutih}>
          <TableHeader className="bg-muted">
            <TableRow>
              {kolom.map(({ judul, className }) => <TableHead key={judul} className={className}>{judul}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {terpasang.map((e) => <TableRow key={e.id}>{selKelompok(e)}</TableRow>)}
            {!terpasang.length && <TableRow><TableCell colSpan={3}>Belum ada kelompok ekstra.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <PopupPilihBarang
        buka={buka}
        ubahBuka={setBuka}
        judul="Pilih kelompok ekstra"
        deskripsi="Centang kelompok yang sudah tampil untuk dipasang di produk ini."
        labelCari="Cari kelompok ekstra"
        placeholderCari="Cari nama kelompok atau pilihan"
        labelTabel="Kelompok ekstra"
        kolom={[{ judul: "Pilih", className: "w-12" }, ...kolom]}
        baris={daftarEkstra.map((e) => ({
          id: e.id, isi: e, teksCari: [e.berlaku.nama, ...e.berlaku.pilihan.map((p) => p.nama)].join("\n"),
        }))}
        pesanKosong={(cari, resetCari) => cari ? <IsiTabelKosong reset={resetCari} /> : "Belum ada kelompok ekstra."}
        terpilih={nilai}
        ubahTerpilih={ubah}
        render={({ isi: e }, pilih, ubahPilih) => (
          <TableRow>
            <TableCell>
              <CentangHP>
                <CentangTabel label={"Pilih " + e.berlaku.nama} terpilih={pilih}
                  disabled={e.status !== "aktif" && !nilai.includes(e.id)} ubah={ubahPilih} />
              </CentangHP>
            </TableCell>
            {selKelompok(e)}
          </TableRow>
        )}
      />
    </div>
  );
}
