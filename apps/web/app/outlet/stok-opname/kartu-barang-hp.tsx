import { Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Card } from "../../gaya/b/_ui/card";
import { Input } from "../../gaya/b/_ui/input";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { usePagingDetail } from "../../central-kitchen/_bersama/paging-detail";
import { IsiTabelKosong } from "../../central-kitchen/_bersama/tabel";
import type { Barang } from "../../central-kitchen/inventori-stok/data";
import { angka } from "../../central-kitchen/inventori-stok/tampilan";
import { fisik, type Isian } from "../../central-kitchen/stok-opname/transaksi";

export function KartuBarangHP({ barang, rows, saldo, stokAwal, galat, sembunyikanSistem, ubah, hapus }: {
  barang: Map<string, Barang>; rows: Isian[]; saldo?: Map<string, number>; stokAwal?: ReadonlySet<string>;
  galat: Record<string, string>; sembunyikanSistem: boolean;
  ubah: (id: string, patch: Partial<Isian>) => void; hapus: (id: string) => void;
}) {
  const halaman = usePagingDetail(rows);
  if (!rows.length) return <div className="@container"><IsiTabelKosong catatan="Pilih barang untuk mulai mengisi stok opname." /></div>;
  return <>
    {halaman.baris.map((row) => {
      const b = barang.get(row.id)!;
      let hitungan: number | null = null;
      try { hitungan = fisik(row,b); } catch { /* Isian belum valid. */ }
      const awal = stokAwal?.has(b.id);
      const sistem = saldo?.get(row.id) ?? null;
      const selisih = sistem === null || hitungan === null ? null : hitungan - sistem;
      const tampil = (nilai: number | null) => nilai === null ? "—" : angka(nilai) + " " + b.dasar;
      return <Card key={b.id} role="region" aria-label={b.nama} className="min-w-0 gap-3 p-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="min-w-0 wrap-anywhere font-semibold">{b.nama}</h3>
          <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0" aria-label={"Hapus " + b.nama}
            onClick={() => hapus(b.id)}><Trash2 className="text-action-bahaya" /></Button>
        </div>
        {galat[b.id] && <p className="border-l-2 border-destructive pl-2 text-xs">{galat[b.id]}</p>}
        <div className="grid grid-cols-2 gap-3">
          {b.satuan.map((u) => <label key={u.nama} className="grid min-w-0 gap-1 text-sm">
            <span className="wrap-anywhere">{u.nama}{u.nama !== b.dasar && <span className="text-muted-foreground"> · {tampil(u.faktor)}</span>}</span>
            <InputAngka aria-label={u.nama + " · " + b.nama} className="h-11 bg-background text-right"
              value={row.rincian[u.nama] ?? ""} ubah={(nilai) => ubah(b.id,{ rincian: { ...row.rincian,[u.nama]: nilai } })} />
          </label>)}
        </div>
        <dl className="grid grid-cols-3 gap-2 text-sm">
          <div><dt>Stok Fisik</dt><dd className="wrap-anywhere font-semibold">{tampil(hitungan)}</dd></div>
          {!sembunyikanSistem && (awal
            ? <div><dt>Awal</dt><dd className="wrap-anywhere font-semibold">{tampil(hitungan)}</dd></div>
            : <>
            <div><dt>Stok Sistem</dt><dd className="wrap-anywhere font-semibold">{tampil(sistem)}</dd></div>
            <div><dt>Selisih</dt><dd className="wrap-anywhere font-semibold">{tampil(selisih)}</dd></div>
          </>)}
        </dl>
        <label className="grid gap-1 text-sm">Catatan
          <Input aria-label={"Catatan " + b.nama} className="h-11 bg-background" value={row.catatan}
            onChange={(e) => ubah(b.id,{ catatan: e.target.value })} />
        </label>
      </Card>;
    })}
    {halaman.paging}
  </>;
}
