"use client";

import { cn } from "@ssn/ui/utils";
import * as Select from "../../gaya/b/_ui/select";

export const pilihanSatuan = "min-h-8 w-28 whitespace-normal wrap-anywhere data-[size=default]:h-auto *:data-[slot=select-value]:line-clamp-none *:data-[slot=select-value]:block";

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
}: {
  id?: string;
  name?: string;
  label?: string;
  value: string;
  ubah: (nilai: string) => void;
  opsi: { label: string; value: string }[];
  disabled?: boolean;
  placeholder?: string;
  labelledBy?: string;
  className?: string;
}) {
  return (
    <Select.Select name={name} items={opsi} value={value === "" && !opsi.some((o) => o.value === "") ? null : value} disabled={disabled}
      onValueChange={(nilai) => ubah(nilai ?? "")}>
      <Select.SelectTrigger id={id} aria-label={label} aria-labelledby={labelledBy}
        className={cn("w-full min-w-0 bg-background dark:bg-background dark:hover:bg-background", className)}>
        <Select.SelectValue placeholder={placeholder} className="min-w-0" />
      </Select.SelectTrigger>
      <Select.SelectContent alignItemWithTrigger={false}>
        {opsi.map((o) => (
          <Select.SelectItem key={o.value} value={o.value}>{o.label}</Select.SelectItem>
        ))}
      </Select.SelectContent>
    </Select.Select>
  );
}
