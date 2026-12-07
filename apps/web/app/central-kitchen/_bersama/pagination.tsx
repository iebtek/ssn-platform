"use client";

import { Button } from "@ssn/ui/components/button";
import { cn } from "@ssn/ui/utils";
import { formatNumber } from "@ssn/domain";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { Pilihan } from "./pilihan";

export function Pagination({ totalBaris, halaman, jumlah, ukuran, setHalaman, setUkuran, className, pilihanUkuran = [25, 50, 75, 100] }: {
  totalBaris: number;
  halaman: number;
  jumlah: number;
  ukuran: number;
  setHalaman: (nilai: number) => void;
  setUkuran: (nilai: number) => void;
  className?: string;
  pilihanUkuran?: readonly number[];
}) {
  if (totalBaris <= Math.min(...pilihanUkuran)) return null;
  const tombol = [
    { label: "Halaman pertama", tujuan: 1, Ikon: ChevronsLeft, luar: true },
    { label: "Halaman sebelumnya", tujuan: halaman - 1, Ikon: ChevronLeft },
    { label: "Halaman berikutnya", tujuan: halaman + 1, Ikon: ChevronRight },
    { label: "Halaman terakhir", tujuan: jumlah, Ikon: ChevronsRight, luar: true },
  ];
  const posisi = formatNumber(halaman) + " dari " + formatNumber(jumlah);

  return (
    <nav aria-label="Pagination tabel" className={cn("flex min-w-0 items-center justify-between gap-1 px-1 text-sm sm:gap-2 sm:px-2", className)}>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <span className="whitespace-nowrap">Baris per halaman</span>
        <Pilihan label="Baris per halaman" className="w-auto gap-1 px-1 sm:px-2" value={String(ukuran)}
          ubah={(nilai) => {
            setUkuran(Number(nilai));
            setHalaman(1);
          }}
          opsi={pilihanUkuran.map((n) => ({ value: String(n), label: String(n) }))} />
      </div>
      <div className="flex min-w-0 items-center gap-1 sm:gap-2">
        <span className="truncate font-medium" title={posisi}>{posisi}</span>
        {tombol.map(({ label, tujuan, Ikon, luar }) => (
          <Button key={label} variant="outline" size="icon"
            className={luar ? "hidden size-8 shrink-0 lg:flex" : "size-8 shrink-0"}
            aria-label={label} disabled={tujuan < 1 || tujuan > jumlah || tujuan === halaman}
            onClick={() => setHalaman(tujuan)}>
            <Ikon />
          </Button>
        ))}
      </div>
    </nav>
  );
}
