"use client";

import { useContext, useRef, useState, type ComponentProps } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";
import { cn } from "@ssn/ui/utils";
import {
  Table as TablePrototipe, TableCell as SelPrototipe, TableHead as KepalaPrototipe,
  TableBody as IsiPrototipe, TableHeader as JudulPrototipe, TableRow as BarisPrototipe,
} from "../../gaya/b/_ui/table";
import { dalamKartuBarangHP, paddingKartuBarangHP } from "./kartu-barang-hp";

export function TableBody(props: ComponentProps<typeof IsiPrototipe>) {
  return <IsiPrototipe role={useContext(dalamKartuBarangHP) ? "rowgroup" : undefined} {...props} />;
}

export function TableHeader({ className, ...props }: ComponentProps<typeof JudulPrototipe>) {
  const kartuHP = useContext(dalamKartuBarangHP);
  return <JudulPrototipe role={kartuHP ? "rowgroup" : undefined} className={cn(className, kartuHP && "max-sm:sr-only")} {...props} />;
}

export function TableRow(props: ComponentProps<typeof BarisPrototipe>) {
  return <BarisPrototipe role={useContext(dalamKartuBarangHP) ? "row" : undefined} {...props} />;
}

// Jarak biasa 12 px, dengan ruang tambahan selepas angka. Kepala bertingkat hanya punya
// tepi luar pada baris pertamanya karena kolom di tepi memakai rowSpan.
export const jarakTabel =
  "[&>*>tr>:is(th,td)]:px-1.5! " +
  "[&>*>tr>[data-angka]:has(+_:is(th,td):not([data-angka],[scope=colgroup],.hidden))]:pe-6! " +
  "sm:[&>*>tr>[data-angka]:has(+_[class~='sm:table-cell']:not([data-angka]))]:pe-6! " +
  "[&>thead>tr:first-child>:first-child]:ps-4! [&>thead>tr:first-child>:last-child]:pe-4! " +
  "[&>:is(tbody,tfoot)>tr>:first-child]:ps-4! [&>:is(tbody,tfoot)>tr>:last-child]:pe-4!";

export function Table({ className, ...props }: ComponentProps<typeof TablePrototipe>) {
  const kartuHP = useContext(dalamKartuBarangHP);
  const isian = "[&_td_input:not([type=checkbox]):not([type=radio]):not([type=file])]:h-9! [&_td_[data-slot=select-trigger]]:h-9!";
  return <TablePrototipe role={kartuHP ? "table" : undefined} className={cn(jarakTabel, isian, kartuHP && paddingKartuBarangHP, className)} {...props} />;
}

export function TeksKetuk({ teks, className, onClick, ...props }: {
  teks: string;
} & Pick<ComponentProps<typeof TooltipTrigger>, "className" | "onClick" | "aria-current" | "disabled">) {
  const pemicu = useRef<HTMLButtonElement>(null);
  const [buka, aturBuka] = useState(false);
  const terpotong = () => pemicu.current != null && pemicu.current.scrollWidth > pemicu.current.clientWidth;
  return <Tooltip open={buka} onOpenChange={(nilai) => aturBuka(nilai && terpotong())}>
    <TooltipTrigger {...props} ref={pemicu} type="button" className={cn("text-left", className)}
      onClick={(e) => {
        e.preventDefault();
        onClick?.(e);
        aturBuka(!!onClick || terpotong());
      }}>{teks}</TooltipTrigger>
    <TooltipContent className={cn("max-w-64 whitespace-normal wrap-break-word",
      onClick && "[[data-radix-popper-content-wrapper]:has(>&)]:pointer-events-none")}>{teks}</TooltipContent>
  </Tooltip>;
}

export function TeksSel({ children, className, bukaSaatDiketuk }: { children: string; className?: string; bukaSaatDiketuk?: boolean }) {
  const gaya = cn("inline-block max-w-44 truncate align-middle", className);
  return bukaSaatDiketuk
    ? <TeksKetuk teks={children} className={gaya} />
    : <span title={children} className={gaya}>{children}</span>;
}

export const kolomNamaBarang = "w-36 min-w-36 max-w-36 lg:w-90 lg:min-w-72 lg:max-w-90";

const perataanAngka = "text-right tabular-nums";

export function TableHead({ angka, className, ...props }: ComponentProps<typeof KepalaPrototipe> & { angka?: boolean }) {
  return <KepalaPrototipe role={useContext(dalamKartuBarangHP) ? "columnheader" : undefined} data-angka={angka || undefined} className={cn(className, angka && perataanAngka)} {...props} />;
}

export function TableCell({ children, angka, className, ...props }: ComponentProps<typeof SelPrototipe> & { angka?: boolean }) {
  return <SelPrototipe role={useContext(dalamKartuBarangHP) ? "cell" : undefined} data-angka={angka || undefined} className={cn(className, angka && perataanAngka)} {...props}>{typeof children === "string" ? <TeksSel>{children}</TeksSel> : children}</SelPrototipe>;
}
