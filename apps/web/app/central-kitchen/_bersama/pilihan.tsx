"use client";

import { useState } from "react";
import { cn } from "@ssn/ui/utils";
import * as Select from "../../gaya/b/_ui/select";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "../../gaya/b/_ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "../../gaya/b/_ui/popover";
import { Button } from "@ssn/ui/components/button";

export const pilihanSatuan = "w-44";

export function Pilihan({
  id,
  name,
  label,
  value,
  ubah,
  opsi,
  disabled,
  placeholder,
  labelledBy,
  className,
  pesanKosong,
  cari = false,
}: {
  id?: string;
  name?: string;
  label?: string;
  value: string;
  ubah: (nilai: string) => void;
  opsi: { label: string; value: string; disabled?: boolean }[];
  disabled?: boolean;
  placeholder?: string;
  labelledBy?: string;
  className?: string;
  pesanKosong?: string;
  cari?: boolean;
}) {
  const items = opsi.length || !pesanKosong ? opsi : [{ value: "__kosong__", label: pesanKosong, disabled: true }];
  const [buka, setBuka] = useState(false);
  if (cari) {
    const terpilih = items.find((o) => o.value === value);
    return (
      <Popover open={buka} onOpenChange={setBuka}>
        {name && <input type="hidden" name={name} value={value} />}
        <PopoverTrigger
          render={<Button id={id} type="button" variant="outline" disabled={disabled} aria-label={label} aria-labelledby={labelledBy}
            className={cn("w-full min-w-0 justify-between bg-background text-left dark:bg-background", className)} />}
        >
          <span className="min-w-0 truncate">{terpilih?.label ?? placeholder}</span>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[min(20rem,calc(100vw-1rem))] p-1">
          <Command
            label={label ? "Cari " + label : "Cari pilihan"}
            filter={(_nilai, kata, keywords) => {
              const cariTeks = kata.trim().toLocaleLowerCase();
              if (!cariTeks) return 1;
              return (keywords ?? []).some((k) => k.toLocaleLowerCase().includes(cariTeks)) ? 1 : 0;
            }}
          >
            <CommandInput aria-label={label ? "Cari " + label : "Cari pilihan"} placeholder="Cari…" />
            <CommandList>
              <CommandEmpty>Tidak ada hasil</CommandEmpty>
              {items.map((o) => (
                <CommandItem key={o.value} value={o.value || "__pilihan_kosong__"} keywords={[o.label]} data-checked={o.value === value || undefined} disabled={o.disabled}
                  onSelect={() => { ubah(o.value); setBuka(false); }}>
                  {o.label}
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    );
  }
  return (
    <Select.Select name={name} items={items} value={value === "" && !items.some((o) => o.value === "") ? null : value} disabled={disabled}
      onValueChange={(nilai) => ubah(nilai ?? "")}>
      <Select.SelectTrigger id={id} aria-label={label} aria-labelledby={labelledBy}
        className={cn("w-full min-w-0 *:data-[slot=select-value]:block *:data-[slot=select-value]:line-clamp-none bg-background dark:bg-background dark:hover:bg-background", className)}>
        <Select.SelectValue placeholder={placeholder} title={items.find((o) => o.value === value)?.label}
          className="block! min-w-0 overflow-hidden! text-ellipsis! whitespace-nowrap!" />
      </Select.SelectTrigger>
      <Select.SelectContent alignItemWithTrigger={false}>
        {items.map((o) => (
          <Select.SelectItem key={o.value} value={o.value} disabled={o.disabled}>{o.label}</Select.SelectItem>
        ))}
      </Select.SelectContent>
    </Select.Select>
  );
}
