"use client";

import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Popover, PopoverContent, PopoverTrigger } from "../../gaya/b/_ui/popover";

const lengkap = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const singkat = new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" });
const tanggalBulan = (nilai: string) => new Date(nilai + "T00:00:00Z");

export function PilihBulan({ label, nilai, opsi, ubah, disabled }: {
  label: string; nilai: string; opsi: readonly string[]; ubah: (nilai: string) => void; disabled?: boolean;
}) {
  const tahunTerpilih = nilai.slice(0, 4);
  const [terbuka, buka] = useState(false);
  const [tahun, aturTahun] = useState(tahunTerpilih);
  const tersedia = new Set(opsi);
  const tahunOpsi = [...new Set(opsi.map((bulan) => bulan.slice(0, 4)))].sort();
  const indeksTahun = tahunOpsi.indexOf(tahun);
  const sebelumnya = tahunOpsi[indeksTahun - 1];
  const berikutnya = tahunOpsi[indeksTahun + 1];

  return <Popover open={terbuka} onOpenChange={(aktif) => {
    if (aktif) aturTahun(tahunTerpilih);
    buka(aktif);
  }}>
    <PopoverTrigger render={<Button type="button" variant="outline" disabled={disabled} aria-label={label}>
      <CalendarDays aria-hidden />{lengkap.format(tanggalBulan(nilai))}
    </Button>} />
    <PopoverContent align="start" aria-label={label} className="w-60 max-w-[calc(100vw-2rem)]">
      <div className="flex items-center justify-between gap-2">
        <Button type="button" variant="ghost" size="icon" aria-label="Tahun sebelumnya"
          disabled={!sebelumnya} onClick={() => sebelumnya && aturTahun(sebelumnya)}><ChevronLeft /></Button>
        <span className="font-semibold" aria-live="polite">{tahun}</span>
        <Button type="button" variant="ghost" size="icon" aria-label="Tahun berikutnya"
          disabled={!berikutnya} onClick={() => berikutnya && aturTahun(berikutnya)}><ChevronRight /></Button>
      </div>
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={"Bulan " + tahun}>
        {Array.from({ length: 12 }, (_, i) => {
          const bulan = tahun + "-" + String(i + 1).padStart(2, "0") + "-01";
          const tanggal = tanggalBulan(bulan);
          return <Button key={i} type="button" variant={bulan === nilai ? "default" : "outline"}
            aria-label={lengkap.format(tanggal)} aria-pressed={bulan === nilai} disabled={!tersedia.has(bulan)}
            onClick={() => { buka(false); ubah(bulan); }}>{singkat.format(tanggal)}</Button>;
        })}
      </div>
    </PopoverContent>
  </Popover>;
}
