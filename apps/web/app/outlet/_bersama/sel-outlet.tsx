"use client";

import { useState } from "react";
import { labelOutlet } from "@ssn/domain";
import { Popover, PopoverContent, PopoverTrigger } from "@ssn/ui/components/popover";

type ItemOutlet = { outlet_id: string; outlet_nama: string };

/** Daftar outlet pada tabel: satu baris ringkas, terbuka penuh saat diketuk. */
export function SelOutlet({ daftar, semua }: { daftar: ItemOutlet[]; semua: boolean }) {
  const [buka, setBuka] = useState(false);
  if (!daftar.length) return <span className="whitespace-nowrap text-muted-foreground">Belum dipilih</span>;
  const ringkas = semua ? "Semua outlet" : daftar.map((o) => o.outlet_id).join(", ");
  const lengkap = daftar.map((o) => labelOutlet(o.outlet_id, o.outlet_nama));
  return (
    <Popover open={buka} onOpenChange={setBuka}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={(semua ? "Semua outlet: " : "Outlet berlaku: ") + lengkap.join(", ")}
          className="block max-w-44 truncate text-left whitespace-nowrap hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {ringkas}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 max-w-[calc(100vw-2rem)] p-3 text-sm">
        <p className="mb-1.5 font-semibold">{semua ? "Berlaku di semua outlet" : `Berlaku di ${daftar.length} outlet`}</p>
        <ul className="space-y-1 text-muted-foreground">
          {lengkap.map((nama) => <li key={nama}>{nama}</li>)}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
