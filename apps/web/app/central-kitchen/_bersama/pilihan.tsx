"use client";

import { cn } from "@ssn/ui/utils";
import * as Select from "../../gaya/b/_ui/select";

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
}) {
  const items = opsi.length || !pesanKosong ? opsi : [{ value: "__kosong__", label: pesanKosong, disabled: true }];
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
