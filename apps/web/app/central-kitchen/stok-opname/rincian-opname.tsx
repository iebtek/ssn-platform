"use client";

import { createPortal } from "react-dom";
import { CornerDownRight, Trash2 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { InputAngka } from "../_bersama/input-angka";
import { KopCetak } from "../_bersama/kop-cetak";
import { usePagingDetail } from "../_bersama/paging-detail";
import { angka, tanggalTabel } from "../inventori-stok/tampilan";
import type { Barang } from "../inventori-stok/data";
import { kelompokOpname } from "./kelompok-opname";
import { fisik, jumlah, type detail, type Isian } from "./transaksi";
import "./rincian-opname.css";

type Baris = Awaited<ReturnType<typeof detail>>["baris"][number];
type Nilai = { row: Isian; sistem: number | null; total: number | null; selisih: number | null; telat?: number; jumlahDokumen?: number; awal?: boolean };

const isian = "h-9 w-full min-w-0 bg-background";
const angkaSel = "text-right tabular-nums";
const merah = "text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]";
const namaAnak = (b: Barang | undefined, curah: boolean) => curah ? "Belum dikemas" : b?.kemasan ?? b?.nama ?? "Barang terhapus";
const qty = (n: number | null, satuan: string) => n === null ? "—" : angka(n) + (satuan ? " " + satuan : "");
const selisihKelas = (n: number | null) => n != null && n < 0 ? merah : "";

function hitung(row: Isian, barang?: Barang) {
  try { return barang ? fisik(row, barang) : null; } catch { return null; }
}

export function RincianOpname({ barang, baris, rows, saldo, galat, hapus, ubah, cari = "", cetak }: {
  barang: Map<string, Barang>;
  baris?: Baris[];
  rows?: Isian[];
  saldo?: Map<string, number>;
  galat?: Record<string, string>;
  hapus?: (id: string) => void;
  ubah?: (id: string, patch: Partial<Isian>) => void;
  cari?: string;
  cetak?: { nomor: string; tanggal: string; status: string; catatan?: string | null };
}) {
  const edit = !!rows;
  const data: Nilai[] = baris ?? (rows ?? []).map((row) => {
    const sistem = saldo ? saldo.get(row.id) ?? 0 : null;
    const total = hitung(row, barang.get(row.id));
    return { row, sistem, total, selisih: sistem !== null && total !== null ? total - sistem : null };
  });
  const kelompok = kelompokOpname(data, barang).filter((g) =>
    [g.barang?.nama, ...g.anggota.map(({ row }) => barang.get(row.id)?.nama)]
      .some((nama) => (nama ?? "").toLowerCase().includes(cari.trim().toLowerCase())));
  const halaman = usePagingDetail(kelompok);
  const tampil = cetak ? kelompok : halaman.baris;
  const kolom = edit ? ["Barang", "Stok Sistem", "Stok Fisik", "Selisih", "Catatan", "Aksi"]
    : ["Barang", "Stok Sistem", "Stok Fisik", "Selisih saat hitung", "Telat Input", "Total", "Catatan"];

  function fisikInput(row: Isian, unit: string, label: string, tampil: string) {
    return edit
      ? <div className="flex min-w-0 items-center gap-1">
          <InputAngka aria-label={label} className={isian + " text-right"} value={row.rincian[unit] ?? ""}
            ubah={(nilai) => ubah?.(row.id, { rincian: { ...row.rincian, [unit]: nilai } })} />
          <span className="hidden text-xs text-muted-foreground sm:inline">{unit}</span>
        </div>
      : cetak ? tampil : <Input aria-label={label} value={tampil} disabled className={isian + " text-right"} />;
  }
  function catatan(row: Isian, label: string) {
    if (cetak) return row.catatan || "—";
    return <Input aria-label={"Catatan " + label} className={isian} value={row.catatan || (edit ? "" : "—")}
      disabled={!edit} onChange={(e) => ubah?.(row.id, { catatan: e.target.value })} />;
  }
  function aksi(id: string, nama: string) {
    return edit ? <Button variant="ghost" size="icon" aria-label={"Hapus " + nama} onClick={() => hapus?.(id)}>
      <Trash2 className="text-destructive" />
    </Button> : null;
  }
  const telat = (nilai: Nilai, dasar: string) => !edit && <>
    <td role="cell" className={"opname-telat " + angkaSel}>{qty(nilai.telat ?? null, dasar)}</td>
    <td role="cell" className={"opname-total " + angkaSel}>{qty(nilai.selisih === null ? null : (nilai.awal ? 0 : nilai.selisih) + (nilai.telat ?? 0), dasar)}</td>
  </>;
  const ringkasTelat = (nilai: Nilai, dasar: string) => !edit && nilai.selisih !== null &&
    <span className="block text-xs text-muted-foreground"><span>Telat input · {angka(nilai.jumlahDokumen ?? 0)} dokumen</span>
      <span className="sm:hidden"> · <span className="opname-telat-hp">{qty(nilai.telat ?? 0, dasar)}</span> · Total <span>{qty((nilai.awal ? 0 : nilai.selisih) + (nilai.telat ?? 0), dasar)}</span></span>
    </span>;
  const beda = (nilai: Nilai, dasar: string) => nilai.awal ? "Awal · " + qty(nilai.selisih, dasar)
    : nilai.selisih === null && nilai.total === null ? "belum dihitung" : qty(nilai.selisih, dasar);
  const peringatan = (id: string) => galat?.[id] && <p className="mt-1 border-l-2 border-destructive pl-2 text-xs whitespace-normal wrap-anywhere">{galat[id]}</p>;
  const indentasi = <CornerDownRight aria-hidden className="inline size-3.5 shrink-0 text-muted-foreground" />;

  const tabel = <div className="opname-tabel">
    <table role="table" aria-label={edit ? "Rincian Barang" : kolom.join(", ")}>
      <thead><tr role="row">{kolom.map((judul, i) => <th key={judul} scope="col" className={i > 0 && i < kolom.length - (edit ? 2 : 1) ? angkaSel : undefined}>{judul}</th>)}</tr></thead>
      {!tampil.length && <tbody role="rowgroup"><tr role="row"><td role="cell" colSpan={kolom.length} className="text-center">Data kosong.</td></tr></tbody>}
      {tampil.map(({ id, barang: b, anggota }) => {
        const nama = b?.nama ?? "Barang tidak tersedia";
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
            <tr role="row" className="opname-kepala opname-produk">
              <td role="cell" colSpan={kolom.length - (edit ? 1 : 0)}>
                <strong>{nama}</strong>
                <span className="opname-keterangan">Produk · Belum dikemas + {varian} varian kemasan · setara {sistemSetara == null ? "—" : angka(sistemSetara)} → {qty(fisikSetara, b.dasar)}</span>
              </td>
              {edit && <td role="cell" className="opname-aksi">{aksi(id, nama)}</td>}
            </tr>
            {anggota.map((item) => {
              const { row, sistem, total } = item;
              const unit = barang.get(row.id)?.dasar ?? Object.keys(row.rincian)[0] ?? "";
              const label = namaAnak(barang.get(row.id), row.id === id);
              return <tr role="row" key={row.id} className="opname-anak">
                <th scope="row">{indentasi} {label}<span className="opname-sistem-hp">sistem {qty(sistem, unit)}</span>{ringkasTelat(item, unit)}{peringatan(row.id)}</th>
                <td role="cell" className={"opname-sistem " + angkaSel}>{qty(sistem, unit)}</td>
                <td role="cell" className={angkaSel}>{fisikInput(row, unit, "Stok fisik " + label + " · " + nama, total === null ? "—" : angka(total))}</td>
                <td role="cell" className={angkaSel + " " + selisihKelas(item.selisih)}>{beda(item, unit)}</td>
                {telat(item, unit)}
                <td role="cell" className="opname-catatan">{catatan(row, label + " · " + nama)}</td>
                {edit && <td role="cell" className="opname-aksi" />}
              </tr>;
            })}
            {!cetak && <tr role="row" className="opname-catatan-hp"><td role="cell" colSpan={kolom.length}>
              <details><summary>Catatan per varian</summary>
                {anggota.map(({ row }) => {
                  const label = namaAnak(barang.get(row.id), row.id === id);
                  return <label key={row.id} className="mt-2 block">{label}{catatan(row, label + " · " + nama)}</label>;
                })}
              </details>
            </td></tr>}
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
          <tr role="row" className="opname-kepala opname-bahan">
            <td role="cell"><strong>{nama}</strong>{b && <span className="opname-keterangan">{b.jenis === "bahan" ? "Bahan" : "Sub Produk"} · {unit.length} satuan{unit.length > 1 && " · hitung campur satuan"}</span>}{ringkasTelat(item, dasar)}{peringatan(id)}</td>
            <td role="cell" className={"opname-sistem " + angkaSel}>{jumlahDasar(sistem)}</td>
            <td role="cell" className={"opname-fisik " + angkaSel}>{(campur ? "= " : "") + jumlahDasar(total)}</td>
            <td role="cell" className={"opname-selisih " + angkaSel + " " + selisihKelas(item.selisih)}>{item.awal && "Awal · "}{jumlahDasar(item.selisih)}</td>
            {telat(item, dasar)}
            <td role="cell" className="opname-catatan">{catatan(row, nama)}</td>
            {edit && <td role="cell" className="opname-aksi">{aksi(id, nama)}</td>}
          </tr>
          {unit.map(({ nama: u, faktor }) => {
            let nilai = null;
            try { const n = jumlah(row.rincian[u] ?? ""); if (n !== null && faktor) nilai = n * faktor; } catch { /* Isian belum valid. */ }
            return <tr role="row" key={u} className="opname-anak">
              <th scope="row">{indentasi} {u}{faktor > 1 && <span className="opname-konversi"> (isi {jumlahDasar(faktor)})</span>}</th>
              <td role="cell" className={"opname-sistem " + angkaSel}>—</td>
              <td role="cell" className={angkaSel}>{fisikInput(row, u, edit ? u : u + " · " + nama, row.rincian[u] || "—")}</td>
              <td role="cell" className={angkaSel}>{u !== dasar || unit.length > 1 ? jumlahDasar(nilai) : "—"}</td>
              <td role="cell" colSpan={kolom.length - 4} className="opname-kosong" />
            </tr>;
          })}
          {!cetak && <tr role="row" className="opname-ringkas-hp"><td role="cell" colSpan={kolom.length}>
            <div className="grid grid-cols-3 gap-2">
              <span>Sistem <strong>{jumlahDasar(sistem)}</strong></span>
              <span>Fisik <strong>{jumlahDasar(total)}</strong></span>
              <span className="text-right">Selisih <strong className={selisihKelas(item.selisih)}>{item.awal && "Awal · "}{jumlahDasar(item.selisih)}</strong></span>
            </div>
            <label className="mt-2 block">Catatan{catatan(row, nama)}</label>
          </td></tr>}
        </tbody>;
      })}
    </table>
  </div>;
  if (!cetak || typeof document === "undefined") return <>{tabel}{halaman.paging}</>;
  return createPortal(<section className="opname-cetak">
    <KopCetak judul="Stok Opname" />
    <p>{cetak.nomor} · {tanggalTabel(cetak.tanggal)} · {cetak.status}</p>
    {tabel}
    {cetak.catatan && <p>Catatan · {cetak.catatan}</p>}
  </section>, document.body);
}
