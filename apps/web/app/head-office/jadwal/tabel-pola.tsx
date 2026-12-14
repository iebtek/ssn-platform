"use client";

import type { ReactNode } from "react";
import { CircleAlert, Info } from "lucide-react";
import { formatNamaOrang, formatNumber } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Popover, PopoverContent, PopoverTrigger } from "@ssn/ui/components/popover";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { IsiTabelKosong } from "../../central-kitchen/_bersama/tabel";
import { TableFooter } from "../../gaya/b/_ui/table";
import { jumlahHariMasuk, statusPerbandinganJadwal, type AnggotaJadwal, type pekanDrafJadwal, type periksaJadwal } from "../../../../../packages/domain/src/hrd/jadwal";
import { HARI_JADWAL } from "../../../../../packages/domain/src/hrd/kebutuhan-jadwal";

const tanggalPendek = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });

export function labelPola(nilai: string) {
  return nilai === "1" ? "Masuk" : "Libur";
}

function gayaPola(nilai: string) {
  return nilai === "1" ? "border-success-foreground/25 bg-success text-success-foreground" : "bg-muted text-muted-foreground";
}

export function TandaHari({ nilai }: { nilai: string }) {
  return <span className={"inline-flex items-center justify-center rounded-md border px-2 py-1 text-xs " + gayaPola(nilai)}>
    {labelPola(nilai)}
  </span>;
}

function CatatanOrang({ nama, catatan }: {
  nama: string; catatan: ReturnType<typeof periksaJadwal>["perOrang"][number];
}) {
  const { peringatan, info } = catatan;
  if (!peringatan.length && !info.length) return <span className="text-muted-foreground">—</span>;
  const Ikon = peringatan.length ? CircleAlert : Info;
  const teks = peringatan.length ? formatNumber(peringatan.length) + " peringatan" : "Info";
  return <Popover>
    <PopoverTrigger asChild>
      <Button type="button" variant="ghost" size="sm" className={peringatan.length ? "bg-warning text-warning-foreground" : ""}
        aria-label={teks + " " + nama}><Ikon aria-hidden />{teks}</Button>
    </PopoverTrigger>
    <PopoverContent align="start" className="w-64">
      <p className="font-medium">{nama}</p>
      {peringatan.length > 0 && <ul className="mt-1 list-disc space-y-1 pl-4 text-sm">
        {peringatan.map((item) => <li key={item}>{item}</li>)}
      </ul>}
      {info.length > 0 && <ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-muted-foreground">
        {info.map((item) => <li key={item}>{item}</li>)}
      </ul>}
    </PopoverContent>
  </Popover>;
}

export function TabelPola({ anggota, aksiKosong, jumlah, pekan, catatan, butuh, ubah, keluarkan, sibuk }: {
  anggota: AnggotaJadwal[];
  aksiKosong?: ReactNode;
  jumlah: number[];
  pekan: ReturnType<typeof pekanDrafJadwal>;
  catatan: ReturnType<typeof periksaJadwal>["perOrang"];
  butuh?: readonly (number | null)[];
  ubah?: (index: number, hari: number) => void;
  keluarkan?: (index: number) => void;
  sibuk: boolean;
}) {
  return <div className="@container min-w-0 overflow-hidden rounded-lg border [&>[data-slot=table-container]]:max-h-[65dvh]">
    <Table aria-label="Pola kerja mingguan" className="w-full">
      <TableHeader className="sticky top-0 z-10 bg-muted">
        <TableRow>
          <TableHead scope="col" className="sticky left-0 z-[1] bg-muted">Nama</TableHead>
          <TableHead scope="col">Peringatan</TableHead>
          {pekan.map(({ hari, tanggal }) => <TableHead key={hari} scope="col" className="text-center">
            {hari}<span className="block text-xs font-normal text-muted-foreground">{tanggalPendek.format(new Date(tanggal + "T00:00:00Z"))}</span>
          </TableHead>)}
          <TableHead scope="col" angka>Hari</TableHead>
          {keluarkan && <TableHead scope="col" className="sticky right-0 bg-muted">Aksi</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {!anggota.length && <TableRow>
          <TableCell colSpan={10 + Number(!!keluarkan)} className="h-24 text-center">
            <IsiTabelKosong judul="Belum ada orang di jadwal" catatan="Tambah orang untuk mulai menyusun jadwal."
              aksi={aksiKosong} />
          </TableCell>
        </TableRow>}
        {anggota.map((orang, index) => {
          const nama = formatNamaOrang(orang.nama || "") || orang.id;
          return <TableRow key={orang.id + ":" + index} className="group">
            <TableCell className="sticky left-0 z-[1] bg-background group-hover:bg-muted">
              <TeksSel className="max-w-32 font-medium" bukaSaatDiketuk>{nama}</TeksSel>
              <span className="block text-xs text-muted-foreground">{orang.jabatan}</span>
            </TableCell>
            <TableCell><CatatanOrang nama={nama} catatan={catatan[index]} /></TableCell>
            {HARI_JADWAL.map((hari, h) => {
              const pola = orang.pola[h];
              return <TableCell key={hari} className="text-center">
                {ubah ? <Button type="button" size="sm" variant="outline" disabled={sibuk}
                  aria-label={nama + ", " + hari + ", " + labelPola(pola)} aria-pressed={pola === "1"}
                  className={"w-full justify-center " + gayaPola(pola)} onClick={() => ubah(index, h)}>{labelPola(pola)}</Button>
                  : <TandaHari nilai={pola} />}
              </TableCell>;
            })}
            <TableCell angka>{formatNumber(jumlahHariMasuk(orang.pola))}</TableCell>
            {keluarkan && <TableCell className="sticky right-0 bg-background group-hover:bg-muted">
              <AksiBaris nama={nama} jumlahMaks={1} tindakan={[{
                nama: "Keluarkan dari draf", ikon: ikonAksi.batal, disabled: sibuk, jalankan: () => keluarkan(index),
              }]} />
            </TableCell>}
          </TableRow>;
        })}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableHead scope="row" className="sticky left-0 z-[1] bg-muted font-medium">Terjadwal</TableHead>
          <TableCell />
          {HARI_JADWAL.map((hari, h) => <TableCell key={hari} className="text-center tabular-nums">{formatNumber(jumlah[h])}</TableCell>)}
          <TableCell colSpan={keluarkan ? 2 : 1} />
        </TableRow>
        {butuh && <TableRow>
          <TableHead scope="row" className="sticky left-0 z-[1] bg-muted font-medium">Kebutuhan</TableHead>
          <TableCell />
          {HARI_JADWAL.map((hari, h) => {
            const nilai = butuh[h] ?? null;
            const status = statusPerbandinganJadwal(jumlah[h], nilai);
            return <TableCell key={hari} className={"text-center tabular-nums " + (status === "Kurang" ? "bg-destructive/10 text-destructive"
              : status === "Lebih" ? "bg-warning text-warning-foreground" : "")}>
              {nilai === null ? <abbr title="Acuan kebutuhan belum tersedia" className="no-underline">—</abbr> : formatNumber(nilai)}
            </TableCell>;
          })}
          <TableCell colSpan={keluarkan ? 2 : 1} />
        </TableRow>}
      </TableFooter>
    </Table>
  </div>;
}
