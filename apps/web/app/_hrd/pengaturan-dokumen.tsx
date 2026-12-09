"use client";

import { useId, type ReactNode } from "react";
import { Switch } from "@ssn/ui/components/switch";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { labelKelompok } from "./onboarding-data";
import type { TargetDokumen } from "./komunikasi-data";

export const labelTargetDokumen = { semua: "Semua", ...labelKelompok };

export function BerlakuUntukDokumen({ nilai, ubah, disabled }: {
  nilai: TargetDokumen; ubah: (nilai: TargetDokumen) => void; disabled?: boolean;
}) {
  const id = useId();
  return <fieldset disabled={disabled} className="min-w-0">
    <legend id={id} className="mb-2 text-sm font-semibold">Berlaku untuk</legend>
    <ToggleGroup type="single" variant="outline" size="sm" role="radiogroup" aria-labelledby={id} value={nilai}
      className="grid w-full grid-cols-2 sm:grid-cols-4" onValueChange={(v) => { if (v) ubah(v as TargetDokumen); }}>
      {Object.entries(labelTargetDokumen).map(([kode, label]) => <ToggleGroupItem key={kode} value={kode}
        className="h-auto min-h-9 whitespace-normal px-2 data-[state=on]:bg-foreground data-[state=on]:text-background
          max-sm:data-[spacing=0]:nth-3:border-l max-sm:data-[spacing=0]:first:rounded-bl-none
          max-sm:data-[spacing=0]:nth-2:rounded-tr-md max-sm:data-[spacing=0]:nth-3:rounded-bl-md
          max-sm:data-[spacing=0]:last:rounded-tr-none max-sm:nth-[n+3]:border-t-0">
        {label}
      </ToggleGroupItem>)}
    </ToggleGroup>
  </fieldset>;
}

export function SaklarDokumen({ label, keterangan, aktif, ubah, disabled }: {
  label: string; keterangan?: ReactNode; aktif: boolean; ubah?: (v: boolean) => void; disabled?: boolean;
}) {
  const id = useId();
  return <div className="flex items-center justify-between gap-3">
    <div>
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      {keterangan && <p id={id + "-info"} className="text-sm text-muted-foreground">{keterangan}</p>}
    </div>
    <Switch id={id} aria-describedby={keterangan ? id + "-info" : undefined} checked={aktif} onCheckedChange={ubah} disabled={disabled} />
  </div>;
}
