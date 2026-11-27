import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@ssn/ui/components/table";
import { formatRupiah, formatTanggal, kelasPilih } from "../_bersama/isian";
import { Status } from "../_bersama/dokumen";
import type { Katalog, Dok } from "./data";

export function Daftar({
  judul,
  data,
  status,
  sibuk,
  buat,
  buka,
}: {
  judul: string;
  data?: Katalog;
  status: string[];
  sibuk: boolean;
  buat: () => void;
  buka: (d: Dok) => void;
}) {
  const [supplier, setSupplier] = useState(""),
    [pilihStatus, setStatus] = useState("");
  const [awal, setAwal] = useState(""),
    [akhir, setAkhir] = useState("");
  const [ukuran, setUkuran] = useState(25),
    [nomor, setNomor] = useState(1);
  const daftar = (data?.daftar ?? []).filter(
    (d) =>
      (!awal || d.tanggal >= awal) &&
      (!akhir || d.tanggal <= akhir) &&
      (!supplier || supplier === d.supplier) &&
      (!pilihStatus || pilihStatus === d.status),
  );
  const halaman = Math.min(nomor, Math.max(1, Math.ceil(daftar.length / ukuran)));
  const potong = (halaman - 1) * ukuran;
  return (
    <section className="grid min-w-0 gap-4 rounded-lg border bg-card p-4 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">{judul}</h1>
        <Button className="transition-none hover:bg-primary" disabled={!data || sibuk} onClick={buat}>
          <Plus />
          Buat Dokumen
        </Button>
      </header>
      <div className="flex flex-wrap items-end gap-3">
        <label>
          Dari tanggal
          <Input
            type="date"
            value={awal}
            onChange={(e) => {
              setAwal(e.target.value);
              setNomor(1);
            }}
          />
        </label>
        <label>
          Sampai tanggal
          <Input
            type="date"
            value={akhir}
            onChange={(e) => {
              setAkhir(e.target.value);
              setNomor(1);
            }}
          />
        </label>
        <label className="grid">
          Status
          <select
            className={kelasPilih}
            value={pilihStatus}
            onChange={(e) => {
              setStatus(e.target.value);
              setNomor(1);
            }}
          >
            <option value="">Semua status</option>
            {status.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="grid min-w-0">
          Filter supplier
          <select
            className={kelasPilih}
            value={supplier}
            onChange={(e) => {
              setSupplier(e.target.value);
              setNomor(1);
            }}
          >
            <option value="">Semua supplier</option>
            {data?.supplier.map((s) => (
              <option value={s.id} key={s.id}>
                {s.nama}
              </option>
            ))}
          </select>
        </label>
      </div>
      {akhir && awal > akhir ? (
        <p role="alert">Periksa urutan tanggal.</p>
      ) : !data ? (
        <p role="status">Memuat dokumen…</p>
      ) : !daftar.length ? (
        <p role="status">Belum ada dokumen untuk pilihan ini.</p>
      ) : (
        <>
          <Table aria-label={judul}>
            <TableHeader>
              <TableRow>
                <TableHead className="sticky left-0 bg-card">Nomor</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Supplier</TableHead>
                {data.izin && <TableHead className="text-right">Total</TableHead>}
                <TableHead>Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {daftar.slice(potong, potong + ukuran).map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="sticky left-0 bg-card">{d.nomor}</TableCell>
                  <TableCell>{formatTanggal(d.tanggal)}</TableCell>
                  <TableCell>
                    <Status nilai={d.status} />
                  </TableCell>
                  <TableCell>
                    {data.supplier.find((s) => s.id === d.supplier)?.nama ?? "Supplier terhapus"}
                  </TableCell>
                  {data.izin && <TableCell className="text-right">{formatRupiah(d.total)}</TableCell>}
                  <TableCell>
                    <Button
                      variant="outline"
                      disabled={sibuk}
                      aria-label={"Detail " + d.nomor}
                      onClick={() => buka(d)}
                    >
                      Detail
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex flex-wrap items-center gap-2">
            <label>
              Baris per halaman{" "}
              <select
                className={kelasPilih}
                value={ukuran}
                onChange={(e) => {
                  setUkuran(Number(e.target.value));
                  setNomor(1);
                }}
              >
                {[25, 50, 75, 100].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <span>
              {potong + 1}–{Math.min(daftar.length, potong + ukuran)} dari {daftar.length}
            </span>
            <Button variant="outline" disabled={halaman === 1} onClick={() => setNomor(halaman - 1)}>
              Sebelumnya
            </Button>
            <Button
              variant="outline"
              disabled={potong + ukuran >= daftar.length}
              onClick={() => setNomor(halaman + 1)}
            >
              Berikutnya
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
