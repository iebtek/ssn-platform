"use client";
import { BarisKerangka, GarisMemuat } from "./muat";
import { Fragment, useState, type ReactNode } from "react";
import { TabsContent } from "@ssn/ui/components/tabs";
import { cn } from "@ssn/ui/utils";
import { CornerDownRight } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TeksSel } from "./tabel-dasar";
import { BilahFilter } from "./bilah-filter";
import { Pagination, ukuranHalamanAwal } from "./pagination";
import { ProductFilter } from "./filter";
import { JudulKelompok, type KelompokTabel } from "./kelompok-tabel";
import { BilahPilihanTabel, CentangTabel, type PilihanBanyakTabel } from "./tabel-pilihan";
import { statusPilihSemua } from "./tabel-status-pilihan";
import { TombolAksi } from "./tombol-aksi";
import { potongKelompok } from "./paging-kelompok";
import { wadahTabelDaftar } from "./kelas-tabel";
import { siapkanKolomTab } from "./kolom-per-tab";

export { tombolUtamaHP, judulHalaman, formHalaman } from "./kelas-tabel";
export { Status } from "./status";
export type KosongTabel = {
  judul?: string;
  catatan?: string;
  aksi?: ReactNode;
  reset?: false | (() => void);
};

export function IsiTabelKosong({ judul = "Belum ada data", catatan, aksi, reset }: KosongTabel) {
  // Sel tabel punya padding 4 di kedua sisi. Pertahankan inset yang sama
  // saat tabel digeser supaya titik tengah mengikuti area yang terlihat.
  return <div className="sticky start-4 grid w-[calc(100cqw_-_var(--spacing)*8)] min-w-0 justify-items-center gap-2 py-6 text-center whitespace-normal wrap-break-word">
    <svg aria-hidden viewBox="0 0 104 64" className="h-16 w-26 text-primary">
      <ellipse cx="52" cy="35" rx="43" ry="24" className="fill-primary/10" />
      <path d="M25 17h-6m3-3v6m61 21h8m-4-4v8" fill="none" stroke="currentColor" strokeOpacity=".45" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="32" y="16" width="36" height="34" rx="5" className="fill-card" stroke="currentColor" strokeOpacity=".36" transform="rotate(-11 50 33)" />
      <rect x="40" y="12" width="34" height="39" rx="5" className="fill-card" stroke="currentColor" strokeWidth="1.5" />
      <path d="M48 23h18m-18 7h18m-18 7h11" fill="none" stroke="currentColor" strokeOpacity=".55" strokeWidth="1.5" strokeLinecap="round" />
      {reset && <>
        <circle cx="73" cy="43" r="9" className="fill-card" stroke="currentColor" strokeWidth="2" />
        <path d="m80 50 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </>}
    </svg>
    <div role="status">
      <p className="font-semibold">{reset ? "Tidak ada hasil yang cocok" : judul}</p>
      {(reset || catatan) && <p className="text-sm text-muted-foreground">
        {reset ? "Ubah kata kunci atau filter untuk melihat hasil." : catatan}
      </p>}
    </div>
    {reset ? <TombolAksi type="button" aksi="batal" onClick={reset}>Hapus pencarian dan filter</TombolAksi> : aksi}
  </div>;
}

export function TabelCK({
  judul,
  kolom,
  kolomAngka = [],
  sembunyiHP = [],
  rows,
  toolbar,
  cari,
  pesan,
  kosong,
  memuat,
  menyegarkan,
  aksi,
  page,
  setPage,
  paginationServer,
  kolomTersembunyiAwal,
  pilihan,
  tab,
  tampilkanKolom = true,
}: {
  judul: string;
  kolom: string[];
  kolomAngka?: string[];
  sembunyiHP?: string[];
  rows: { id: string; sel: ReactNode[]; aksi?: ReactNode; berubah?: boolean; kelompok?: KelompokTabel; pilihan?: { label: string; alasan?: string } }[];
  toolbar: ReactNode;
  cari?: ReactNode;
  pesan?: ReactNode;
  kosong?: KosongTabel;
  memuat?: boolean;
  menyegarkan?: boolean;
  aksi?: boolean;
  page: number;
  setPage: (n: number) => void;
  paginationServer?: { total: number; ukuran: number; setUkuran: (n: number) => void };
  kolomTersembunyiAwal?: string[];
  pilihan?: PilihanBanyakTabel;
  tab?: { aktif: string; navigasi: ReactNode; bungkusIsi?: (isi: ReactNode) => ReactNode };
  tampilkanKolom?: boolean;
}) {
  const kodeTab = tab?.aktif ?? "";
  const [kolomPerTab, sembunyikan] = useState(() => siapkanKolomTab(new Map(), kodeTab, kolomTersembunyiAwal));
  const [ukuranPerTab, aturUkuran] = useState<Record<string, number>>({});
  const [tergulir, setTergulir] = useState(false);
  const kolomTabAktif = siapkanKolomTab(kolomPerTab, kodeTab, kolomTersembunyiAwal);
  if (kolomTabAktif !== kolomPerTab) sembunyikan(kolomTabAktif);
  const disembunyikan = kolomTabAktif.get(kodeTab) ?? [];
  const ukuran = paginationServer?.ukuran ?? ukuranPerTab[kodeTab] ?? ukuranHalamanAwal;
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
  const jumlahBaris = paginationServer?.total ?? rows.length;
  const pages = Math.max(1, Math.ceil(jumlahBaris / ukuran)),
    current = Math.min(page, pages);
  const awal = (current - 1) * ukuran;
  const tampilIlustrasi = !memuat && rows.length === 0 && (!pesan || typeof pesan === "string");
  const pilihKolom = tampilkanKolom && (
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
        className={cn(wadahTabelDaftar, "@container", rows.length <= ukuranHalamanAwal && "min-h-0",
          tampilIlustrasi && "[&>[data-slot=table-container]]:max-h-none")}
      >
        {(memuat || menyegarkan) && <GarisMemuat />}
        <Table aria-busy={memuat || menyegarkan || undefined} aria-label={judul}
          tabIndex={memuat || !rows.length ? 0 : undefined} className={cn("w-full", tampilIlustrasi && "h-full")}>
          <TableHeader className={cn("sticky top-0 z-10 bg-muted", tampilIlustrasi && "h-10")}>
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
            {potongKelompok(rows, paginationServer ? 0 : awal, ukuran).map(({ baris: r, judul, lanjutan }) => (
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
                <TableCell className="h-24 text-center whitespace-normal" colSpan={tampil.length + Number(!!aksi)}>
                  {pesan && typeof pesan !== "string" ? pesan
                    : <IsiTabelKosong judul={typeof pesan === "string" ? pesan : undefined} {...kosong} />}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Pagination className="in-data-pagination-dalam-viewport:sticky in-data-pagination-dalam-viewport:bottom-[calc(--spacing(4)+var(--alas-pagination,0px))] in-data-pagination-dalam-viewport:z-10 in-data-pagination-dalam-viewport:rounded-md in-data-pagination-dalam-viewport:bg-background"
        totalBaris={jumlahBaris} halaman={current} jumlah={pages} ukuran={ukuran}
        setHalaman={setPage} setUkuran={paginationServer?.setUkuran ?? ((nilai) => aturUkuran((lama) => ({ ...lama, [kodeTab]: nilai })))} />
  </>;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {cari ? (
        <BilahFilter label={"Pencarian dan filter " + judul} cari={cari} filter={toolbar} kolom={pilihKolom} />
      ) : (toolbar || pilihKolom) && (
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
        <TabsContent key={tab.aktif} value={tab.aktif} className="flex min-h-0 flex-col gap-4">{tab.bungkusIsi ? tab.bungkusIsi(isi) : isi}</TabsContent>
      </> : isi}
    </div>
  );
}
