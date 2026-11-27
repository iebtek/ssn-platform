"use client";
import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Card } from "../../gaya/b/_ui/card";
import { Input } from "../../gaya/b/_ui/input";
import { ProductFilter } from "./filter";
import { formatTanggal } from "./isian";
import { TabelCK, Status, judulHalaman, formHalaman, ringkasanKelas } from "./tabel";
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
  const rows = daftar.filter(
    (d) =>
      (!mulai || d.tanggal >= mulai) &&
      (!akhir || d.tanggal <= akhir) &&
      (!pilihan.length || pilihan.includes(d.status)) &&
      d.nomor.toLowerCase().includes(cari.trim().toLowerCase()),
  );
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
            <p role="status">{memuat ? "Memuat dokumen…" : "Belum ada dokumen untuk pilihan ini."}</p>
          )
        }
        toolbar={
          <>
            <Input
              aria-label="Cari dokumen"
              placeholder="Cari dokumen…"
              className="h-8 w-40 lg:w-56"
              value={cari}
              onChange={(e) => {
                setCari(e.target.value);
                setPage(1);
              }}
            />
            <ProductFilter
              label="Status"
              values={status}
              selected={pilihan}
              onChange={(v) => {
                pilih(v);
                setPage(1);
              }}
            />
            <Isian label="Dari tanggal">
              <Input
                type="date"
                value={mulai}
                onChange={(e) => {
                  dari(e.target.value);
                  setPage(1);
                }}
              />
            </Isian>
            <Isian label="Sampai tanggal">
              <Input
                type="date"
                value={akhir}
                onChange={(e) => {
                  sampai(e.target.value);
                  setPage(1);
                }}
              />
            </Isian>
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
  ringkasan: ReactNode;
  peringatan?: string[];
  simpan?: (draf: boolean) => void;
  batalkan?: (alasan: string) => void;
  sibuk?: boolean;
}) {
  const [alasan, isi] = useState("");
  return (
    <section className={formHalaman}>
      <h1 className={judulHalaman}>{judul}</h1>
      <Card className={kartu}>
        <fieldset disabled={sibuk || !simpan} className="grid min-w-0 gap-4">
          <legend className="text-base font-semibold">Informasi dokumen</legend>
          <div className="flex flex-wrap items-center gap-4">
            <label>
              Tanggal
              <Input type="date" value={tanggal} onChange={(e) => ubahTanggal(e.target.value)} />
            </label>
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
      {batalkan && (
        <div className="grid gap-2">
          <label>
            Alasan Void
            <Input value={alasan} onChange={(e) => isi(e.target.value)} />
          </label>
          <Button
            variant="outline"
            className="justify-self-start"
            disabled={sibuk || !alasan.trim()}
            onClick={() => batalkan(alasan.trim())}
          >
            Void dokumen
          </Button>
        </div>
      )}
      <section aria-label="Ringkasan" className={ringkasanKelas}>
        {ringkasan}
        {simpan && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={sibuk} onClick={() => simpan(true)}>
              Simpan Draf
            </Button>
            <Button disabled={sibuk} onClick={() => simpan(false)}>
              Simpan Final
            </Button>
          </div>
        )}
      </section>
    </section>
  );
}
