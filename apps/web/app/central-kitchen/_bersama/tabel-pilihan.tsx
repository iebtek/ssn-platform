"use client";

import type { ReactNode } from "react";
import { formatNumber } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";

export type PilihanBanyakTabel = {
  ids: readonly string[];
  onChange: (ids: string[]) => void;
  syarat: string;
  aksi: (ids: readonly string[]) => ReactNode;
};

export function CentangTabel({ label, terpilih, sebagian, alasan, disabled, ubah }: {
  label: string;
  terpilih: boolean;
  sebagian?: boolean;
  alasan?: string;
  disabled?: boolean;
  ubah: (nilai: boolean) => void;
}) {
  const input = <input type="checkbox" aria-label={label} checked={terpilih}
    disabled={disabled || !!alasan} className="size-4 shrink-0 accent-primary"
    ref={(el) => { if (el) el.indeterminate = sebagian ?? false; }}
    onChange={(e) => ubah(e.target.checked)} />;
  if (!alasan) return input;
  return <Tooltip>
    <TooltipTrigger asChild>
      <span tabIndex={0} className="inline-flex shrink-0">{input}</span>
    </TooltipTrigger>
    <TooltipContent>{alasan}</TooltipContent>
  </Tooltip>;
}

export function BilahPilihanTabel({ pilihan, ids, tersedia }: {
  pilihan: PilihanBanyakTabel;
  ids: readonly string[];
  tersedia: number;
}) {
  if (!ids.length) return null;
  return <div role="toolbar" aria-label="Aksi baris terpilih"
    className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted p-2 text-sm">
    <p role="status"><strong>{formatNumber(ids.length)} dipilih</strong>
      <span className="text-muted-foreground"> · dari {formatNumber(tersedia)} yang {pilihan.syarat}</span></p>
    <Button type="button" size="sm" variant="ghost" onClick={() => pilihan.onChange([])}>Batal pilih</Button>
    <div className="flex flex-1 flex-wrap justify-end gap-2">{pilihan.aksi(ids)}</div>
  </div>;
}
