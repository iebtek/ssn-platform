"use client";

import { useRef } from "react";
import { Ellipsis, type LucideIcon } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@ssn/ui/components/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";

type IsiAksi = { nama: string; ikon: LucideIcon; disabled?: boolean; teks?: string };
export type TindakanBaris = IsiAksi & { jalankan: (pemicu?: HTMLButtonElement) => void };
type TautanBaris = IsiAksi & { href: string };

export function AksiBaris({
  nama,
  tindakan,
  jumlahMaks,
  disabled,
  judulMenu,
  teksLaptop,
}: {
  nama: string;
  tindakan: (TindakanBaris | TautanBaris)[];
  jumlahMaks: number;
  disabled?: boolean;
  judulMenu?: string;
  teksLaptop?: boolean;
}) {
  const pemicuMenu = useRef<HTMLButtonElement>(null);
  const jumlahDialog = useRef(0);
  if (!tindakan.length) return null;
  if (jumlahMaks > 2) {
    return (
      <DropdownMenu onOpenChange={(buka) => {
        if (buka) jumlahDialog.current = document.querySelectorAll('[role="dialog"], [role="alertdialog"]').length;
      }}>
        <DropdownMenuTrigger asChild>
          <Button ref={pemicuMenu} type="button" variant="ghost" size="icon" aria-label={"Aksi " + nama} title={judulMenu} disabled={disabled}>
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" onCloseAutoFocus={(event) => {
          if (document.querySelectorAll('[role="dialog"], [role="alertdialog"]').length > jumlahDialog.current) {
            event.preventDefault();
          }
        }}>
          {tindakan.map((aksi) => {
            const { nama: label, ikon: Ikon, disabled: mati } = aksi;
            const isi = <><Ikon aria-hidden="true" />{label}</>;
            return "href" in aksi && !mati
              ? <DropdownMenuItem key={label} asChild><a href={aksi.href} aria-label={label}>{isi}</a></DropdownMenuItem>
              : <DropdownMenuItem key={label} disabled={mati} onSelect={"jalankan" in aksi ? () => aksi.jalankan(pemicuMenu.current ?? undefined) : undefined}>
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
        const { nama: label, ikon: Ikon, disabled: mati, teks = label } = aksi;
        const tombol = { variant: "ghost", size: "icon",
          className: teksLaptop ? "size-9 md:w-auto md:gap-1 md:px-2" : "size-8", "aria-label": label + " " + nama } as const;
        const isi = <><Ikon aria-hidden />{teksLaptop && <span className="hidden md:inline">{teks}</span>}</>;
        return <Tooltip key={label}>
          <TooltipTrigger asChild>
            {"href" in aksi && !disabled && !mati
              ? <Button {...tombol} asChild><a href={aksi.href}>{isi}</a></Button>
              : <Button {...tombol} type="button" disabled={disabled || mati}
                  onClick={"jalankan" in aksi ? (event) => aksi.jalankan(event.currentTarget) : undefined}>{isi}</Button>}
          </TooltipTrigger>
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>;
      })}
    </div>
  );
}
