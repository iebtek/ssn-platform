"use client";
import { BarisKerangka, GarisMemuat } from "./muat";
import { Fragment, useState, type ReactNode } from "react";
import { TabsContent } from "@ssn/ui/components/tabs";
import { CornerDownRight } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "./tabel-dasar";
import { BilahFilter } from "./bilah-filter";
import { Pagination } from "./pagination";
import { ProductFilter } from "./filter";
import { JudulKelompok, type KelompokTabel } from "./kelompok-tabel";
import { BilahPilihanTabel, CentangTabel, type PilihanBanyakTabel } from "./tabel-pilihan";
import { statusPilihSemua } from "./tabel-status-pilihan";
import { potongKelompok } from "./paging-kelompok";
import { siapkanKolomTab } from "./kolom-per-tab";

export { tombolUtamaHP, judulHalaman, formHalaman } from "./kelas-tabel";
export { Status } from "./status";
export function TabelCK({
  judul,
  kolom,
  kolomAngka = [],
  sembunyiHP = [],
  rows,
  toolbar,
  cari,
  pesan,
  memuat,
  menyegarkan,
  aksi,
  page,
  setPage,
  kolomTersembunyiAwal,
  pilihan,
  tab,
}: {
  judul: string;
  kolom: string[];
  kolomAngka?: string[];
  sembunyiHP?: string[];
  rows: { id: string; sel: ReactNode[]; aksi?: ReactNode; berubah?: boolean; kelompok?: KelompokTabel; pilihan?: { label: string; alasan?: string } }[];
  toolbar: ReactNode;
  cari?: ReactNode;
  pesan?: ReactNode;
  memuat?: boolean;
  menyegarkan?: boolean;
  aksi?: boolean;
  page: number;
  setPage: (n: number) => void;
  kolomTersembunyiAwal?: string[];
  pilihan?: PilihanBanyakTabel;
  tab?: { aktif: string; navigasi: ReactNode };
}) {
  const kodeTab = tab?.aktif ?? "";
  const [kolomPerTab, sembunyikan] = useState(() => siapkanKolomTab(new Map(), kodeTab, kolomTersembunyiAwal));
  const [ukuranPerTab, aturUkuran] = useState<Record<string, number>>({});
  const [tergulir, setTergulir] = useState(false);
  const kolomTabAktif = siapkanKolomTab(kolomPerTab, kodeTab, kolomTersembunyiAwal);
  if (kolomTabAktif !== kolomPerTab) sembunyikan(kolomTabAktif);
  const disembunyikan = kolomTabAktif.get(kodeTab) ?? [];
  const ukuran = ukuranPerTab[kodeTab] ?? 25;
  const beku =
    "sticky left-0 z-[1] " +
    (tergulir
      ? "after:absolute after:inset-y-0 after:left-full after:w-1 after:bg-linear-to-r after:from-foreground/15 after:to-transparent"
      : "");
  const sorotBeku = "bg-[color-mix(in_oklab,var(--warning)_30%,var(--background))] group-hover:bg-[color-mix(in_oklab,var(--warning)_40%,var(--background))]";
  const tampil = kolom.filter((k) => !disembunyikan.includes(k));
  const tersedia = pilihan && !memuat ? rows.filter((baris) => baris.pilihan && !baris.pilihan.alasan).map((baris) => baris.id) : [];
  const dipilih = pilihan ? tersedia.filter((id) => pilihan.ids.includes(id)) : [];
  const semua = tersedia.length > 0 && tersedia.length === dipilih.length;
  const pages = Math.max(1, Math.ceil(rows.length / ukuran)),
    current = Math.min(page, pages);
  const awal = (current - 1) * ukuran;
  const pilihKolom = (
    <ProductFilter
      columns
      label="Kolom"
      values={kolom.slice(1)}
      selected={tampil.slice(1)}
      onChange={(v) => sembunyikan((lama) => new Map(lama).set(kodeTab, kolom.slice(1).filter((k) => !v.includes(k))))}
    />
  );
  const isi = <>
      {pilihan && <BilahPilihanTabel pilihan={pilihan} ids={dipilih} tersedia={tersedia.length} />}
      <div
        onScrollCapture={(e) => setTergulir((e.target as HTMLElement).scrollLeft > 0)}
        className="relative min-h-0 flex-1 overflow-hidden rounded-lg border [&>[data-slot=table-container]]:max-h-[65dvh]"
      >
        {(memuat || menyegarkan) && <GarisMemuat />}
        <Table aria-busy={memuat || menyegarkan || undefined} aria-label={judul}
          tabIndex={memuat || !rows.length ? 0 : undefined} className="w-full">
          <TableHeader className="sticky top-0 z-10 bg-muted">
            <TableRow>
              {tampil.map((k, i) => (
                <TableHead key={k} scope="col" angka={kolomAngka.includes(k)}
                  className={(i === 0 ? beku + " bg-muted " : "") + (sembunyiHP.includes(k) ? "hidden md:table-cell" : "")}>
                  {pilihan && i === 0 ? <span className="inline-flex items-center gap-2">
                    <CentangTabel label="Pilih semua hasil yang memenuhi syarat" terpilih={semua}
                      sebagian={!semua && dipilih.length > 0} {...statusPilihSemua(memuat, tersedia.length)}
                      ubah={(nilai) => pilihan.onChange(nilai ? tersedia : [])} />{k}
                  </span> : k}
                </TableHead>
              ))}
              {aksi && <TableHead className="sticky right-0 bg-muted">Aksi</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {potongKelompok(rows, awal, ukuran).map(({ baris: r, judul, lanjutan }) => (
              <Fragment key={r.id}>
                {r.kelompok && judul && (
                  <JudulKelompok kelompok={r.kelompok} kolom={tampil.length + Number(!!aksi)}
                    lanjutan={lanjutan} />
                )}
                <TableRow className={r.berubah ? "group bg-warning/30 hover:bg-warning/40" : "group hover:bg-muted"}>
                  {kolom.map((k, i) => {
                    if (disembunyikan.includes(k)) return null;
                    const isi = i === 0 && r.kelompok ? <div className="flex items-start gap-1.5">
                      <CornerDownRight aria-hidden className="mt-0.5 size-3 shrink-0 text-border" />
                      {r.sel[i]}
                    </div> : k === "Nama" && typeof r.sel[i] === "string"
                      ? <TeksSel>{String(r.sel[i])}</TeksSel> : r.sel[i];
                    return (
                      <TableCell
                        key={k}
                        angka={kolomAngka.includes(k)}
                        className={
                          (i === 0 ? `${beku} ${r.berubah ? sorotBeku : "bg-background group-hover:bg-muted"} ` : "") +
                          (k === "Nama" || k === "Nomor" ? "font-medium " : "") +
                          (sembunyiHP.includes(k) ? "hidden md:table-cell" : "")
                        }
                      >
                      {pilihan && i === 0 && r.pilihan ? <div className="flex items-center gap-2">
                        <CentangTabel label={"Pilih " + r.pilihan.label} terpilih={dipilih.includes(r.id)}
                          alasan={r.pilihan.alasan || (memuat ? "Data sedang dimuat" : undefined)}
                          ubah={(nilai) => pilihan.onChange(nilai ? [...dipilih, r.id] : dipilih.filter((id) => id !== r.id))} />
                        {isi}
                      </div> : isi}
                      </TableCell>
                    );
                  })}
                  {aksi && <TableCell className={`sticky right-0 ${r.berubah ? sorotBeku : "bg-background"}`}>{r.aksi}</TableCell>}
                </TableRow>
              </Fragment>
            ))}
            {memuat ? <BarisKerangka kolom={[...tampil, ...(aksi ? ["Aksi"] : [])]} /> : !rows.length && (
              <TableRow>
                <TableCell className="h-24 text-center" colSpan={tampil.length + Number(!!aksi)}>
                  {pesan || <span role="status">Belum ada data yang sesuai.</span>}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Pagination totalBaris={rows.length} halaman={current} jumlah={pages} ukuran={ukuran} setHalaman={setPage} setUkuran={(nilai) => aturUkuran((lama) => ({ ...lama, [kodeTab]: nilai }))} />
  </>;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {cari ? (
        <BilahFilter label={"Pencarian dan filter " + judul} cari={cari} filter={toolbar} kolom={pilihKolom} />
      ) : (
        <div
          role="toolbar"
          aria-label={"Pencarian dan filter " + judul}
          className="flex flex-wrap items-start justify-between gap-2"
        >
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{toolbar}</div>
          <div className="flex items-center gap-2">
            {pilihKolom}
          </div>
        </div>
      )}
      {tab ? <>
        {tab.navigasi}
        <TabsContent key={tab.aktif} value={tab.aktif} className="flex min-h-0 flex-col gap-4">{isi}</TabsContent>
      </> : isi}
    </div>
  );
}
