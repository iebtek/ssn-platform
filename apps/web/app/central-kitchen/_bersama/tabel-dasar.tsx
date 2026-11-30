"use client";

import { useContext, type ComponentProps } from "react";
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

export function TeksSel({ children, className }: { children: string; className?: string }) {
  return <span title={children} className={cn("inline-block max-w-44 truncate align-middle", className)}>{children}</span>;
}

export const kolomNamaBarang = "w-36 min-w-36 max-w-36 lg:w-90 lg:min-w-72 lg:max-w-90";

const perataanAngka = "text-right tabular-nums";

export function TableHead({ angka, className, ...props }: ComponentProps<typeof KepalaPrototipe> & { angka?: boolean }) {
  return <KepalaPrototipe role={useContext(dalamKartuBarangHP) ? "columnheader" : undefined} data-angka={angka || undefined} className={cn(className, angka && perataanAngka)} {...props} />;
}

export function TableCell({ children, angka, className, ...props }: ComponentProps<typeof SelPrototipe> & { angka?: boolean }) {
  return <SelPrototipe role={useContext(dalamKartuBarangHP) ? "cell" : undefined} data-angka={angka || undefined} className={cn(className, angka && perataanAngka)} {...props}>{typeof children === "string" ? <TeksSel>{children}</TeksSel> : children}</SelPrototipe>;
}
