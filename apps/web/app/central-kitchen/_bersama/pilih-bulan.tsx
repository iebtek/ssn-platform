"use client";

import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Popover, PopoverContent, PopoverTrigger } from "../../gaya/b/_ui/popover";

const lengkap = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const singkat = new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" });
const tanggalBulan = (nilai: string) => new Date(nilai + "T00:00:00Z");

export function opsiBulanKalender(awal: string, akhir: string) {
  const pertama = Number(awal.slice(0, 4)) * 12 + Number(awal.slice(5, 7)) - 1;
  const terakhir = Number(akhir.slice(0, 4)) * 12 + Number(akhir.slice(5, 7)) - 1;
  return Array.from({ length: terakhir - pertama + 1 }, (_, i) => {
    const bulan = pertama + i;
    return Math.floor(bulan / 12) + "-" + String(bulan % 12 + 1).padStart(2, "0") + "-01";
  });
}

export function PilihBulan({ label, nilai, opsi, ubah, disabled, semuaBulan = false, align = "start" }: {
  label: string; nilai: string; opsi: readonly string[]; ubah: (nilai: string) => void; disabled?: boolean;
  semuaBulan?: boolean; align?: "start" | "end";
}) {
  const tahunOpsi = [...new Set(opsi.map((bulan) => bulan.slice(0, 4)))].sort();
  const tahunNilai = nilai.slice(0, 4);
  const tahunTerpilih = tahunOpsi.includes(tahunNilai) ? tahunNilai : tahunOpsi.at(-1) ?? "";
  const [terbuka, buka] = useState(false);
  const [tahunDibuka, aturTahun] = useState(tahunTerpilih);
  const tahun = tahunOpsi.includes(tahunDibuka) ? tahunDibuka : tahunTerpilih;
  const tersedia = new Set(opsi);
  const indeksTahun = tahunOpsi.indexOf(tahun);
  const sebelumnya = tahunOpsi[indeksTahun - 1];
  const berikutnya = tahunOpsi[indeksTahun + 1];

  return <Popover open={terbuka} onOpenChange={(aktif) => {
    if (aktif) aturTahun(tahunTerpilih);
    buka(aktif);
  }}>
    <PopoverTrigger render={<Button type="button" variant="outline" className="rupa-isian gap-1.5 px-2.5 [--ukuran-kontrol:0.8125rem]" disabled={disabled || (!opsi.length && !semuaBulan)} aria-label={label}>
      <CalendarDays aria-hidden className="size-3.5" />{nilai ? lengkap.format(tanggalBulan(nilai)) : semuaBulan ? "Semua bulan" : label}
    </Button>} />
    <PopoverContent align={align} aria-label={label} className="w-60 max-w-[calc(100vw-2rem)]">
      {semuaBulan && <Button type="button" variant={nilai ? "outline" : "default"} className="w-full"
        aria-pressed={!nilai} onClick={() => { buka(false); ubah(""); }}>Semua bulan</Button>}
      {tahun && <>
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
      </>}
    </PopoverContent>
  </Popover>;
}
