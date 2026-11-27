"use client";

import * as Select from "../../gaya/b/_ui/select";

export function Pilihan({
  id,
  name,
  label,
  value,
  ubah,
  opsi,
  disabled,
}: {
  id?: string;
  name?: string;
  label?: string;
  value: string;
  ubah: (nilai: string) => void;
  opsi: { label: string; value: string }[];
  disabled?: boolean;
}) {
  return (
    <Select.Select name={name} items={opsi} value={value} disabled={disabled}
      onValueChange={(nilai) => ubah(nilai ?? "")}>
      <Select.SelectTrigger id={id} aria-label={label}
        className="w-full min-w-0 bg-background dark:bg-background dark:hover:bg-background">
        <Select.SelectValue className="min-w-0" />
      </Select.SelectTrigger>
      <Select.SelectContent alignItemWithTrigger={false}>
        {opsi.map((o) => (
          <Select.SelectItem key={o.value} value={o.value}>{o.label}</Select.SelectItem>
        ))}
      </Select.SelectContent>
    </Select.Select>
  );
}
