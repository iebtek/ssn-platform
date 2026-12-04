"use client";

import { AngkaBilah } from "./angka-bilah";
import { DialogVoid } from "./dialog-konfirmasi";
import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Card } from "../../gaya/b/_ui/card";
import { Input } from "../../gaya/b/_ui/input";
import { ProductFilter } from "./filter";
import { formatTanggal } from "./isian";
import { BilahAksi } from "./bilah-aksi";
import { TabelCK, Status, judulHalaman, formHalaman } from "./tabel";
import { RentangTanggal } from "./rentang-tanggal";
import { PilihTanggal } from "./pilih-tanggal";
import { Isian, kartu } from "./induk";
export { Status };
export type BarisDaftar = { id: string; nomor: string; tanggal: string; status: string; sel?: ReactNode[] };
export function DaftarDokumen({
  judul,
  buat,
  daftar,
  status,
  kolom = [],
  memuat,
  galat,
}: {
  judul: string;
  buat: () => void;
  daftar: BarisDaftar[];
  status: string[];
  kolom?: string[];
  memuat?: boolean;
  galat?: string;
}) {
  const [mulai, dari] = useState("");
  const [akhir, sampai] = useState("");
  const [pilihan, pilih] = useState<string[]>([]),
    [cari, setCari] = useState(""),
    [page, setPage] = useState(1);
  const dasar = daftar.filter(
    (d) =>
      (!mulai || d.tanggal >= mulai) &&
      (!akhir || d.tanggal <= akhir) &&
      d.nomor.toLowerCase().includes(cari.trim().toLowerCase()),
  );
  const rows = dasar.filter((d) => !pilihan.length || pilihan.includes(d.status));
  const error = galat || (akhir && mulai > akhir && "Periksa urutan tanggal.");
  return (
    <section className="flex min-h-0 flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className={judulHalaman}>{judul}</h1>
          <p className="text-muted-foreground">Dokumen Central Kitchen</p>
        </div>
        <Button onClick={buat}>
          <Plus />
          Buat dokumen
        </Button>
      </header>
      <TabelCK
        judul={judul}
        memuat={memuat && !error}
        page={page}
        setPage={setPage}
        kolom={["Nomor", "Tanggal", "Status", ...kolom]}
        rows={
          memuat || error
            ? []
            : rows.map((d) => ({
                id: d.id,
                sel: [
                  d.nomor,
                  formatTanggal(d.tanggal),
                  <Status key="status" nilai={d.status} />,
                  ...(d.sel ?? []),
                ],
              }))
        }
        pesan={
          error ? (
            <p role="alert">{error}</p>
          ) : (
            <p role="status">Belum ada dokumen untuk pilihan ini.</p>
          )
        }
        cari={
          <Input
            aria-label="Cari dokumen"
            placeholder="Cari dokumen…"
            value={cari}
            onChange={(e) => {
              setCari(e.target.value);
              setPage(1);
            }}
          />
        }
        toolbar={
          <>
            <RentangTanggal nilai={[mulai, akhir]} semuaTanggal ubah={(a, b) => {
              dari(a);
              sampai(b);
              setPage(1);
            }} />
            <ProductFilter
              label="Status"
              statusBaris={dasar.map((d) => d.status)}
              values={status}
              selected={pilihan}
              onChange={(v) => {
                pilih(v);
                setPage(1);
              }}
            />
          </>
        }
      />
    </section>
  );
}

export function FormDokumen({
  judul,
  tanggal,
  ubahTanggal,
  nomor,
  status,
  kepala,
  children,
  ringkasan,
  peringatan = [],
  simpan,
  batalkan,
  sibuk,
}: {
  judul: string;
  tanggal: string;
  ubahTanggal: (s: string) => void;
  nomor?: string;
  status: string;
  kepala?: ReactNode;
  children: ReactNode;
  ringkasan?: { label: string; nilai: string };
  peringatan?: string[];
  simpan?: (draf: boolean) => void;
  batalkan?: (alasan: string) => void;
  sibuk?: boolean;
}) {
  const [alasan, isi] = useState("");
  const [dialogVoid, setDialogVoid] = useState(false);
  return (
    <section className={formHalaman}>
      <h1 className={judulHalaman}>{judul}</h1>
      <Card className={kartu}>
        <fieldset disabled={sibuk || !simpan} className="grid min-w-0 gap-4">
          <legend className="text-base font-semibold">Informasi dokumen</legend>
          <div className="flex flex-wrap items-center gap-4">
            <Isian label="Tanggal">
              <PilihTanggal nilai={tanggal} ubah={ubahTanggal} disabled={sibuk || !simpan} />
            </Isian>
            <span>Nomor · {nomor || "Otomatis saat disimpan"}</span>
            <Status nilai={status} />
          </div>
          {kepala}
        </fieldset>
      </Card>
      <Card className={kartu}>
        <fieldset disabled={sibuk || !simpan} className="grid min-w-0 gap-4">
          <legend className="text-base font-semibold">Baris barang</legend>
          {children}
        </fieldset>
      </Card>
      {peringatan.map((p, i) => (
        <p key={i} role="status" className="rounded-md bg-warning p-3 text-warning-foreground">
          {p}
        </p>
      ))}
      {batalkan && <>
        <Button variant="outline" className="justify-self-start max-sm:hidden" disabled={sibuk}
          onClick={() => { isi(""); setDialogVoid(true); }}>Void dokumen</Button>
        <DialogVoid open={dialogVoid} nama={judul} deskripsi="Pembatalan dicatat di riwayat dokumen."
          alasan={alasan} isiAlasan={isi} sibuk={sibuk} tutup={() => setDialogVoid(false)}
          konfirmasi={() => { setDialogVoid(false); batalkan(alasan.trim()); }} />
      </>}
      <BilahAksi jenis="peraga" classNameAksi="sm:flex sm:flex-wrap md:justify-start"
        ringkasan={ringkasan && <AngkaBilah {...ringkasan} />}
        sekunder={[
          !!batalkan && { aksi: "void", label: "Void dokumen", merusak: true, disabled: sibuk,
            jalankan: () => { isi(""); setDialogVoid(true); }, tombol: <Button type="button" hidden /> },
          !!simpan && { aksi: "draf", label: "Simpan Draf", disabled: sibuk, jalankan: () => simpan(true),
            tombol: <Button variant="outline" disabled={sibuk} onClick={() => simpan(true)}>Simpan Draf</Button> },
        ]}
        utama={!!simpan && <Button disabled={sibuk} onClick={() => simpan(false)}>Simpan Final</Button>} />
    </section>
  );
}
