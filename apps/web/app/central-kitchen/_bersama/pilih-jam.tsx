"use client";

import { useRef, useState } from "react";
import { Clock3 } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "../../gaya/b/_ui/popover";

const duaDigit = (angka: number) => String(angka).padStart(2, "0");
const pilihanJam = Array.from({ length: 24 }, (_, i) => duaDigit(i));
const pilihanMenit = Array.from({ length: 12 }, (_, i) => duaDigit(i * 5));
export const jamSah = (nilai: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(nilai);

export function PilihJam({ value, ubah, disabled, required, id, label, deskripsi, tidakValid }: {
  value: string; ubah: (nilai: string) => void; disabled?: boolean; required?: boolean;
  id?: string; label?: string; deskripsi?: string; tidakValid?: boolean;
}) {
  const [buka, setBuka] = useState(false);
  const [jam, setJam] = useState("00");
  const [menit, setMenit] = useState("00");
  const popup = useRef<HTMLDivElement>(null);
  function gulirPilihan() {
    for (const grup of popup.current?.querySelectorAll<HTMLElement>('[role="group"]') ?? []) {
      const pilih = grup.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!pilih) continue;
      const bidang = grup.getBoundingClientRect();
      const tombol = pilih.getBoundingClientRect();
      grup.scrollTop += tombol.top - bidang.top - (grup.clientHeight - tombol.height) / 2;
    }
  }
  return <Popover open={buka} onOpenChangeComplete={(aktif) => { if (aktif) gulirPilihan(); }} onOpenChange={(aktif) => {
    if (aktif) {
      setJam(jamSah(value) ? value.slice(0, 2) : "00");
      setMenit(jamSah(value) ? value.slice(3) : "00");
    }
    setBuka(aktif);
  }}>
    <span className="relative block min-w-0">
      <Input id={id} aria-label={label} aria-describedby={deskripsi}
        aria-invalid={tidakValid || (!!value && !jamSah(value)) || undefined}
        placeholder="HH:MM" className="pr-10"
        autoComplete="off" disabled={disabled} value={value} required={required}
        pattern="([01][0-9]|2[0-3]):[0-5][0-9]" maxLength={5}
        onChange={(e) => {
          const teks = e.target.value.replace(/[^0-9:.]/g, "").replace(".", ":");
          ubah(/^\d{4}$/.test(teks) ? teks.slice(0, 2) + ":" + teks.slice(2) : teks);
        }} />
      <PopoverTrigger render={<Button type="button" variant="ghost" size="icon-sm" disabled={disabled}
        className="absolute right-1 top-1/2 -translate-y-1/2" aria-label={label ? "Pilih " + label.toLowerCase() : "Pilih jam"} />}>
        <Clock3 aria-hidden />
      </PopoverTrigger>
    </span>
    <PopoverContent ref={popup} align="end" aria-label="Pemilih jam" className="w-56">
      <div className="grid grid-cols-2 gap-3">
        {([{ judul: "Jam", nilai: jam, opsi: pilihanJam, ubah: setJam },
          { judul: "Menit", nilai: menit, opsi: pilihanMenit, ubah: setMenit }]).map((kolom) =>
          <div key={kolom.judul}>
            <p className="mb-1 text-sm font-medium">{kolom.judul}</p>
            <div role="group" aria-label={kolom.judul} className="grid max-h-40 gap-1 overflow-y-auto">
              {kolom.opsi.map((angka) => <Button key={angka} type="button" size="sm"
                aria-label={kolom.judul + " " + angka} aria-pressed={kolom.nilai === angka}
                variant={kolom.nilai === angka ? "default" : "ghost"} onClick={() => kolom.ubah(angka)}>{angka}</Button>)}
            </div>
          </div>)}
      </div>
      <Button type="button" className="mt-3 w-full" onClick={() => {
        ubah(jam + ":" + menit);
        setBuka(false);
      }}>Terapkan jam</Button>
    </PopoverContent>
  </Popover>;
}
