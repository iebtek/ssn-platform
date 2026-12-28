"use client";

import { CornerDownRight, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { InputAngka } from "../_bersama/input-angka";
import { usePagingDetail } from "../_bersama/paging-detail";
import { IsiTabelKosong } from "../_bersama/tabel";
import { angka } from "../inventori-stok/tampilan";
import type { Barang } from "../inventori-stok/data";
import { kelompokOpname } from "./kelompok-opname";
import { fisik, jumlah, type detail, type Isian } from "./transaksi";
import { TandaJadwal, type StatusJadwal } from "./kartu-opname-hari-ini";
import "./rincian-opname.css";
import { TabelGeser, useHP } from "../_bersama/tabel-geser";
import type { ReactNode } from "react";

type Baris = Awaited<ReturnType<typeof detail>>["baris"][number];
type Nilai = { row: Isian; sistem: number | null; total: number | null; selisih: number | null; telat?: number; jumlahDokumen?: number; awal?: boolean };

const isian = "h-9 w-full min-w-0 bg-background";
const isianFisik = isian + " text-right sm:w-32 sm:shrink-0";
const angkaSel = "text-right tabular-nums";
const merah = "text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]";
const namaAnak = (b: Barang | undefined, curah: boolean) => curah ? "Belum dikemas" : b?.kemasan ?? b?.nama ?? "Barang terhapus";
const qty = (n: number | null, satuan: string) => n === null ? "—" : angka(n) + (satuan ? " " + satuan : "");
const selisihKelas = (n: number | null) => n != null && n < 0 ? merah : "";

function hitung(row: Isian, barang?: Barang) {
  try { return barang ? fisik(row, barang) : null; } catch { return null; }
}

export function RincianOpname({ barang, baris, rows, saldo, stokAwal, galat, hapus, ubah, cari = "", resetCari, cetak, tandaJadwal, sembunyikanSistem }: {
  barang: Map<string, Barang>;
  baris?: Baris[];
  rows?: Isian[];
  saldo?: Map<string, number>;
  stokAwal?: ReadonlySet<string>;
  galat?: Record<string, string>;
  hapus?: (id: string) => void;
  ubah?: (id: string, patch: Partial<Isian>) => void;
  cari?: string;
  resetCari?: () => void;
  cetak?: boolean;
  sembunyikanSistem?: boolean;
  tandaJadwal?: Map<string, StatusJadwal>;
}) {
  const edit = !!rows;
  const hp = useHP();
  const fisikDulu = hp && !cetak;
  const sebelahSistem = (sistem: ReactNode, fisik: ReactNode) => sembunyikanSistem ? fisik : fisikDulu ? [fisik, sistem] : [sistem, fisik];
  const data: Nilai[] = baris ?? (rows ?? []).map((row) => {
    const awal = stokAwal?.has(row.id);
    const sistem = awal ? null : saldo?.get(row.id) ?? (saldo && !stokAwal ? 0 : null);
    const total = hitung(row, barang.get(row.id));
    return { row, sistem, total, awal, selisih: awal ? total : sistem !== null && total !== null ? total - sistem : null };
  });
  const kelompok = kelompokOpname(data, barang).filter((g) =>
    [g.barang?.nama, ...g.anggota.map(({ row }) => barang.get(row.id)?.nama)]
      .some((nama) => (nama ?? "").toLowerCase().includes(cari.trim().toLowerCase())));
  const halaman = usePagingDetail(kelompok);
  const tampil = cetak ? kelompok : halaman.baris;
  const urutStok = fisikDulu ? ["Stok Fisik", "Stok Sistem"] : ["Stok Sistem", "Stok Fisik"];
  const kolom = sembunyikanSistem ? ["Barang", "Stok Fisik", "Catatan", ...(edit ? ["Aksi"] : [])]
    : edit ? ["Barang", ...urutStok, "Selisih", "Catatan", "Aksi"]
    : ["Barang", ...urutStok, "Selisih saat hitung", "Telat Input", "Total", "Catatan"];

  function fisikInput(row: Isian, unit: string, label: string, tampil: string) {
    return edit
      ? <div className="flex min-w-0 items-center justify-end gap-1">
          <InputAngka aria-label={label} className={isianFisik} value={row.rincian[unit] ?? ""}
            ubah={(nilai) => ubah?.(row.id, { rincian: { ...row.rincian, [unit]: nilai } })} />
          <span className="hidden w-14 shrink-0 text-left text-xs whitespace-nowrap text-muted-foreground sm:inline">{unit}</span>
        </div>
      : cetak ? tampil : <div className="flex min-w-0 items-center justify-end">
          <Input aria-label={label} value={tampil} disabled className={isianFisik} />
        </div>;
  }
  function catatan(row: Isian, label: string) {
    if (cetak) return row.catatan || "—";
    return <Input aria-label={"Catatan " + label} className={isian} value={row.catatan || (edit ? "" : "—")}
      disabled={!edit} onChange={(e) => ubah?.(row.id, { catatan: e.target.value })} />;
  }
  function aksi(id: string, nama: string) {
    return edit ? <Button variant="ghost" size="icon" aria-label={"Hapus " + nama} onClick={() => hapus?.(id)}>
      <Trash2 className="text-action-bahaya" />
    </Button> : null;
  }
  const telat = (nilai: Nilai, dasar: string) => !edit && !sembunyikanSistem && <>
    <td role="cell" data-angka className={"opname-telat " + angkaSel}>{qty(nilai.telat ?? null, dasar)}</td>
    <td role="cell" data-angka className={"opname-total " + angkaSel}>{qty(nilai.selisih === null ? null : (nilai.awal ? 0 : nilai.selisih) + (nilai.telat ?? 0), dasar)}</td>
  </>;
  const ringkasTelat = (nilai: Nilai) => !edit && !sembunyikanSistem && nilai.selisih !== null &&
    <span className="block text-xs text-muted-foreground">Telat input · {angka(nilai.jumlahDokumen ?? 0)} dokumen</span>;
  const beda = (nilai: Nilai, dasar: string) => nilai.awal ? "Awal · " + qty(nilai.selisih, dasar)
    : nilai.selisih === null && nilai.total === null ? "belum dihitung" : qty(nilai.selisih, dasar);
  const peringatan = (id: string) => galat?.[id] && <p className="mt-1 border-l-2 border-destructive pl-2 text-xs whitespace-normal wrap-anywhere">{galat[id]}</p>;
  const indentasi = <CornerDownRight aria-hidden className="inline size-3.5 shrink-0 text-muted-foreground" />;

  const tabel = <div className={cetak ? "opname-tabel" : "opname-tabel @container"} data-slot={cetak ? undefined : "table-container"}>
    <table role="table" tabIndex={!edit && !cetak && hp ? 0 : undefined} className="focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring" aria-label={edit ? "Rincian Barang" : kolom.join(", ")}>
      <thead><tr role="row">{kolom.map((judul, i) => <th key={judul} scope="col" data-angka={i > 0 && i < kolom.length - (edit ? 2 : 1) || undefined} className={i > 0 && i < kolom.length - (edit ? 2 : 1) ? angkaSel : undefined}>{judul}</th>)}</tr></thead>
      {!tampil.length && <tbody role="rowgroup"><tr role="row"><td role="cell" colSpan={kolom.length} className="text-center whitespace-normal">
        <IsiTabelKosong
          catatan={edit ? "Pilih barang untuk mulai mengisi stok opname." : "Belum ada barang pada dokumen ini."}
          reset={cari.trim() && resetCari ? resetCari : false}
        />
      </td></tr></tbody>}
      {tampil.map(({ id, barang: b, anggota }) => {
        const nama = b?.nama ?? "Barang tidak tersedia";
        const terjadwal = edit && tandaJadwal?.get(id);
        const tanda = terjadwal && <TandaJadwal status={terjadwal} />;
        const produk = b?.jenis === "produk" && (b.produkUtama || anggota.length > 1 || anggota[0].row.id !== id);
        if (produk) {
          const varian = anggota.filter(({ row }) => row.id !== id).length;
          const setara = (kolom: "sistem" | "total") => {
            let total = 0;
            for (const item of anggota) {
              const nilai = item[kolom] ?? (kolom === "total" ? item.sistem : null);
              const faktor = item.row.id === id ? 1 : barang.get(item.row.id)?.isiVarian;
              if (nilai === null || (!faktor && nilai !== 0)) return null;
              total += nilai * (faktor ?? 0);
            }
            return kolom === "total" && anggota.every((a) => a.total === null) ? null : total;
          };
          const sistemSetara = setara("sistem"), fisikSetara = setara("total");
          return <tbody role="rowgroup" key={id} data-opname-barang={nama} className="opname-kelompok">
            <tr role="row" className="opname-kepala opname-produk bg-muted">
              <td role="cell" colSpan={kolom.length - (edit ? 1 : 0)}><div data-geser-lebar>
                <strong>{nama}</strong>{tanda}
                <span className="opname-keterangan">Produk · Belum dikemas + {varian} varian kemasan · setara {sistemSetara == null ? "—" : angka(sistemSetara)} → {qty(fisikSetara, b.dasar)}</span>
              </div></td>
              {edit && <td role="cell" className="opname-aksi">{aksi(id, nama)}</td>}
            </tr>
            {anggota.map((item) => {
              const { row, sistem, total } = item;
              const unit = barang.get(row.id)?.dasar ?? Object.keys(row.rincian)[0] ?? "";
              const label = namaAnak(barang.get(row.id), row.id === id);
              return <tr role="row" key={row.id} className="opname-anak">
                <th scope="row">{indentasi} {label}{ringkasTelat(item)}{peringatan(row.id)}</th>
                {sebelahSistem(<td key="sistem" role="cell" data-angka className={"opname-sistem " + angkaSel}>{qty(sistem, unit)}</td>,
                  <td key="fisik" role="cell" data-angka className={angkaSel}>{fisikInput(row, unit, "Stok fisik " + label + " · " + nama, total === null ? "—" : angka(total))}</td>)}
                <td role="cell" data-angka className={angkaSel + " " + selisihKelas(item.selisih)}>{beda(item, unit)}</td>
                {telat(item, unit)}
                <td role="cell" className="opname-catatan">{catatan(row, label + " · " + nama)}</td>
                {edit && <td role="cell" className="opname-aksi" />}
              </tr>;
            })}
          </tbody>;
        }
        const item = anggota[0], { row, sistem, total } = item;
        const dasar = b?.dasar ?? Object.keys(row.rincian)[0] ?? "";
        const satuan = (b?.jenis === "produk" ? b.satuan.filter((s) => s.nama === dasar) : b?.satuan) ?? [];
        const unit = [...satuan, ...Object.keys(row.rincian).filter((u) => !satuan.some((s) => s.nama === u)).map((nama) => ({ nama, faktor: 0 }))];
        const kg = edit && dasar === "g" && unit.length > 1 && unit.some((u) => u.faktor >= 1000);
        const jumlahDasar = (n: number | null) => qty(n === null ? null : kg ? n / 1000 : n, kg ? "kg" : dasar);
        const campur = Object.entries(row.rincian).some(([u, v]) => u !== dasar && v.trim());
        return <tbody role="rowgroup" key={id} data-opname-barang={nama} className="opname-kelompok">
          <tr role="row" className="opname-kepala opname-bahan bg-muted">
            <td role="cell"><strong>{nama}</strong>{tanda}{b && <span className="opname-keterangan">{b.jenis === "bahan" ? "Bahan" : "Sub Produk"} · {unit.length} satuan{unit.length > 1 && " · hitung campur satuan"}</span>}{ringkasTelat(item)}{peringatan(id)}</td>
            {sebelahSistem(<td key="sistem" role="cell" data-angka className={"opname-sistem " + angkaSel}>{jumlahDasar(sistem)}</td>,
              <td key="fisik" role="cell" data-angka className={"opname-fisik " + angkaSel}>{(campur ? "= " : "") + jumlahDasar(total)}</td>)}
            {!sembunyikanSistem && <td role="cell" data-angka className={"opname-selisih " + angkaSel + " " + selisihKelas(item.selisih)}>{item.awal && "Awal · "}{jumlahDasar(item.selisih)}</td>}
            {telat(item, dasar)}
            <td role="cell" className="opname-catatan">{catatan(row, nama)}</td>
            {edit && <td role="cell" className="opname-aksi">{aksi(id, nama)}</td>}
          </tr>
          {unit.map(({ nama: u, faktor }) => {
            let nilai = null;
            try { const n = jumlah(row.rincian[u] ?? ""); if (n !== null && faktor) nilai = n * faktor; } catch { /* Isian belum valid. */ }
            return <tr role="row" key={u} className="opname-anak">
              <th scope="row">{indentasi} {u}{faktor > 1 && <span className="opname-konversi"> (isi {jumlahDasar(faktor)})</span>}</th>
              {sebelahSistem(<td key="sistem" role="cell" data-angka className={"opname-sistem " + angkaSel}>—</td>,
                <td key="fisik" role="cell" data-angka className={angkaSel}>{fisikInput(row, u, edit ? u : u + " · " + nama, row.rincian[u] || "—")}</td>)}
              {!sembunyikanSistem && <td role="cell" data-angka className={angkaSel}>{u !== dasar || unit.length > 1 ? jumlahDasar(nilai) : "—"}</td>}
              <td role="cell" colSpan={kolom.length - (sembunyikanSistem ? 2 : 4)} className="opname-kosong" />
            </tr>;
          })}
        </tbody>;
      })}
    </table>
  </div>;
  return <>{cetak ? tabel : <TabelGeser hapus={edit}>{tabel}</TabelGeser>}{!cetak && halaman.paging}</>;
}
