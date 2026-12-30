"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { IconSelector } from "@tabler/icons-react";
import { cn } from "@ssn/ui/utils";
import * as Select from "../../gaya/b/_ui/select";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "../../gaya/b/_ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "../../gaya/b/_ui/popover";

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
  ikon,
}: {
  id?: string;
  name?: string;
  label?: string;
  value: string;
  ubah: (nilai: string) => void;
  opsi: { label: string; value: string; disabled?: boolean; selaluTampil?: boolean }[];
  disabled?: boolean;
  placeholder?: string;
  labelledBy?: string;
  className?: string;
  pesanKosong?: string;
  cari?: boolean;
  ikon?: ReactNode;
}) {
  const items = opsi.length || !pesanKosong ? opsi : [{ value: "__kosong__", label: pesanKosong, disabled: true }];
  const [buka, setBuka] = useState(false);
  const [kata, setKata] = useState("");
  const inputCari = useRef<HTMLInputElement>(null);
  const idTeks = useId();
  if (cari) {
    const terpilih = items.find((o) => o.value === value);
    const teksTampil = terpilih?.label || placeholder;
    const labelCari = "Cari " + (label?.replace(/^Pilih /i, "") ?? "pilihan");
    const teks = kata.trim().toLocaleLowerCase("id");
    const cocok = new Set(items.filter((o) => o.label.toLocaleLowerCase("id").includes(teks)));
    const hasil = items.filter((o) => o.selaluTampil || cocok.has(o));
    function ubahBuka(terbuka: boolean) {
      setBuka(terbuka);
      if (!terbuka) setKata("");
    }
    return (
      <Popover open={buka} onOpenChange={ubahBuka}>
        {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
        <PopoverTrigger
          id={id} type="button" disabled={disabled} data-slot="select-trigger"
          aria-label={label && teksTampil ? label + ": " + teksTampil : label}
          aria-labelledby={labelledBy ? labelledBy + " " + idTeks : undefined}
          className={cn("rupa-isian flex h-9 w-full min-w-0 items-center gap-1.5 bg-background py-2 pr-2 pl-2.5 text-left disabled:cursor-not-allowed disabled:opacity-50 dark:bg-background", className)}
        >
          {ikon}
          <span id={idTeks} data-slot="select-value" className="min-w-0 flex-1 truncate" title={terpilih?.label}>{teksTampil}</span>
          <IconSelector aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </PopoverTrigger>
        <PopoverContent align="start" initialFocus={inputCari} className="max-h-(--available-height) w-80 max-w-(--available-width) p-1">
          <Command label={labelCari} shouldFilter={false} className="min-h-0">
            <CommandInput ref={inputCari} aria-label={labelCari} placeholder={labelCari + "…"} value={kata} onValueChange={setKata} />
            <CommandList label={label ?? "Pilihan"}>
              {hasil.length === 0 && <CommandEmpty>Tidak ada hasil</CommandEmpty>}
              {hasil.length > 0 && cocok.size === 0 && <div role="status" className="py-6 text-center text-sm">Tidak ada hasil</div>}
              {hasil.map((o) => (
                <CommandItem key={o.value} value={"opsi:" + o.value} data-checked={o.value === value || undefined} disabled={o.disabled}
                  onSelect={() => { ubahBuka(false); ubah(o.value); }}>
                  <span className="min-w-0 truncate" title={o.label}>{o.label}</span>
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
