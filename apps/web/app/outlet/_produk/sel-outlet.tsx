"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";
import { useState } from "react";
import type { OutletLayak } from "../_bersama/data-produk";
import { kodeDijualOutlet } from "../_bersama/produk-logika";

export function SelOutletProduk({
  jualSemua,
  outletIds,
  tersedia,
}: {
  jualSemua: boolean;
  outletIds: string[];
  tersedia: OutletLayak[];
}) {
  const [buka, setBuka] = useState(false);
  const kode = kodeDijualOutlet(jualSemua, outletIds, tersedia);
  if (!kode.length) return <span className="text-muted-foreground">—</span>;
  const ringkas = jualSemua ? "Semua outlet" : `${kode.length} outlet`;
  const lengkap = tersedia
    .filter((o) => kode.includes(o.id))
    .map((o) => `${o.id} ${o.nama}`)
    .join(", ");

  return (
    <Tooltip open={buka} onOpenChange={setBuka}>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="max-w-36 truncate text-left underline-offset-4 hover:underline focus-visible:underline"
          onClick={() => setBuka((v) => !v)}
        >
          {ringkas}
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-64 whitespace-normal">
        {jualSemua ? `Semua outlet (${lengkap}). Outlet baru otomatis ikut.` : lengkap}
      </TooltipContent>
    </Tooltip>
  );
}

