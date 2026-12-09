"use client";

import { Ellipsis, type LucideIcon } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@ssn/ui/components/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";

export type TindakanBaris = { nama: string; ikon: LucideIcon; jalankan: () => void; disabled?: boolean };

export function AksiBaris({
  nama,
  tindakan,
  jumlahMaks,
  disabled,
}: {
  nama: string;
  tindakan: TindakanBaris[];
  jumlahMaks: number;
  disabled?: boolean;
}) {
  if (!tindakan.length) return null;
  if (jumlahMaks > 2) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon" aria-label={"Aksi " + nama} disabled={disabled}>
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {tindakan.map(({ nama: label, ikon: Ikon, jalankan, disabled: tindakanMati }) => (
            <DropdownMenuItem key={label} disabled={tindakanMati} onSelect={jalankan}><Ikon aria-hidden="true" />{label}</DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }
  return (
    <div className="flex gap-1">
      {tindakan.map(({ nama: label, ikon: Ikon, jalankan, disabled: tindakanMati }) => (
        <Tooltip key={label}>
          <TooltipTrigger asChild>
            <Button type="button" variant="ghost" size="icon" className="size-8"
              aria-label={label + " " + nama} disabled={disabled || tindakanMati} onClick={jalankan}>
              <Ikon />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}
