"use client";

import { Ellipsis, type LucideIcon } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@ssn/ui/components/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";

type IsiAksi = { nama: string; ikon: LucideIcon; disabled?: boolean };
export type TindakanBaris = IsiAksi & { jalankan: () => void };
type TautanBaris = IsiAksi & { href: string };

export function AksiBaris({
  nama,
  tindakan,
  jumlahMaks,
  disabled,
  judulMenu,
}: {
  nama: string;
  tindakan: (TindakanBaris | TautanBaris)[];
  jumlahMaks: number;
  disabled?: boolean;
  judulMenu?: string;
}) {
  if (!tindakan.length) return null;
  if (jumlahMaks > 2) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon" aria-label={"Aksi " + nama} title={judulMenu} disabled={disabled}>
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {tindakan.map((aksi) => {
            const { nama: label, ikon: Ikon, disabled: mati } = aksi;
            const isi = <><Ikon aria-hidden="true" />{label}</>;
            return "href" in aksi && !mati
              ? <DropdownMenuItem key={label} asChild><a href={aksi.href} aria-label={label}>{isi}</a></DropdownMenuItem>
              : <DropdownMenuItem key={label} disabled={mati} onSelect={"jalankan" in aksi ? aksi.jalankan : undefined}>
                  {isi}
                </DropdownMenuItem>;
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }
  return (
    <div className="flex gap-1">
      {tindakan.map((aksi) => {
        const { nama: label, ikon: Ikon, disabled: mati } = aksi;
        const tombol = { variant: "ghost", size: "icon", className: "size-8", "aria-label": label + " " + nama } as const;
        return <Tooltip key={label}>
          <TooltipTrigger asChild>
            {"href" in aksi && !disabled && !mati
              ? <Button {...tombol} asChild><a href={aksi.href}><Ikon /></a></Button>
              : <Button {...tombol} type="button" disabled={disabled || mati}
                  onClick={"jalankan" in aksi ? aksi.jalankan : undefined}><Ikon /></Button>}
          </TooltipTrigger>
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>;
      })}
    </div>
  );
}
