"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Pilihan } from "./pilihan";

export function usePagingDetail<T>(baris: T[]) {
  const [halaman, aturHalaman] = useState(1);
  const [ukuran, aturUkuran] = useState(10);
  const jumlah = Math.max(1, Math.ceil(baris.length / ukuran));
  const aktif = Math.min(halaman, jumlah);
  return {
    baris: baris.slice((aktif - 1) * ukuran, aktif * ukuran),
    paging: baris.length > 10 && (
      <div className="flex flex-wrap items-center justify-between gap-2 px-2 text-sm">
        <div className="flex items-center gap-2 whitespace-nowrap">
          <span>Baris per halaman</span>
          <Pilihan label="Baris per halaman" className="w-auto" value={String(ukuran)}
            opsi={[10, 25, 50, 100].map((n) => ({ value: String(n), label: String(n) }))}
            ubah={(nilai) => { aturUkuran(Number(nilai)); aturHalaman(1); }} />
        </div>
        <div className="flex items-center gap-1">
          <span>{aktif} dari {jumlah}</span>
          {([
            ["Halaman pertama", 1, ChevronsLeft],
            ["Halaman sebelumnya", aktif - 1, ChevronLeft],
            ["Halaman berikutnya", aktif + 1, ChevronRight],
            ["Halaman terakhir", jumlah, ChevronsRight],
          ] as const).map(([label, tujuan, Ikon]) => (
            <Button key={label} variant="outline" size="icon" aria-label={label}
              disabled={tujuan < 1 || tujuan > jumlah || tujuan === aktif} onClick={() => aturHalaman(tujuan)}>
              <Ikon />
            </Button>
          ))}
        </div>
      </div>
    ),
  };
}
