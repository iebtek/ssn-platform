"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@ssn/ui/components/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@ssn/ui/components/table";
import { kelasPilih } from "../_bersama/isian";
export const kartu = "min-w-0 space-y-4 rounded-lg border bg-card p-4";
export const judul = "text-2xl font-semibold tracking-tight";
export function useMuat<T>(ambil: () => Promise<T>): {
  data?: T;
  galat?: string;
} {
  const [hasil, set] = useState<{
    ambil: typeof ambil;
    data?: T;
    galat?: string;
  }>();
  useEffect(() => {
    let aktif = true;
    ambil().then(
      (data) => {
        if (aktif) set({ ambil, data });
      },
      (e) => {
        if (aktif) set({ ambil, galat: e?.message || "Gagal memuat data." });
      },
    );
    return () => {
      aktif = false;
    };
  }, [ambil]);
  return hasil?.ambil === ambil ? hasil : {};
}
export function Tabel({
  kolom,
  baris,
  grup,
  beku = false,
}: {
  kolom: string[];
  baris: { id: string; sel: ReactNode[] }[];
  grup?: { nama: string; n: number }[];
  beku?: boolean;
}) {
  const [halaman, setHalaman] = useState(0),
    [ukuran, setUkuran] = useState(25);
  const maks = Math.max(0, Math.ceil(baris.length / ukuran) - 1),
    h = Math.min(halaman, maks);
  const kiri = beku ? "sticky left-0 z-10 bg-card" : "";
  if (!baris.length) return <p role="status">Data kosong.</p>;
  return (
    <>
      <Table tabIndex={0} aria-label={kolom.join(", ")}>
        <TableHeader>
          {grup && (
            <TableRow>
              {grup.map((g) => (
                <TableHead key={g.nama} scope="colgroup" colSpan={g.n}>
                  {g.nama}
                </TableHead>
              ))}
            </TableRow>
          )}
          <TableRow>
            {kolom.map((k, i) => (
              <TableHead key={k} scope="col" className={i === 0 ? kiri : ""}>
                {k}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {baris.slice(h * ukuran, (h + 1) * ukuran).map((row) => (
            <TableRow key={row.id}>
              {row.sel.map((s, i) => (
                <TableCell key={kolom[i]} className={i === 0 ? kiri : ""}>
                  {s}
                </TableCell>
              ))}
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
              setHalaman(0);
            }}
          >
            {[25, 50, 75, 100].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <Button
          variant="outline"
          disabled={!h}
          onClick={() => setHalaman(h - 1)}
        >
          Sebelumnya
        </Button>
        <span>
          {h + 1} / {maks + 1}
        </span>
        <Button
          variant="outline"
          disabled={h >= maks}
          onClick={() => setHalaman(h + 1)}
        >
          Selanjutnya
        </Button>
      </div>
    </>
  );
}
