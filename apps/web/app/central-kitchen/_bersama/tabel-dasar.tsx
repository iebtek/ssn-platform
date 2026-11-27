import type { ComponentProps } from "react";
import { cn } from "@ssn/ui/utils";
import { Table as TablePrototipe, TableCell as SelPrototipe } from "../../gaya/b/_ui/table";

export { TableBody, TableHead, TableHeader, TableRow } from "../../gaya/b/_ui/table";

// Dua sel bersebelahan memberi jarak 12 px. Kepala bertingkat hanya punya
// tepi luar pada baris pertamanya karena kolom di tepi memakai rowSpan.
export const jarakTabel =
  "[&>*>tr>:is(th,td)]:px-1.5! " +
  "[&>thead>tr:first-child>:first-child]:ps-4! [&>thead>tr:first-child>:last-child]:pe-4! " +
  "[&>:is(tbody,tfoot)>tr>:first-child]:ps-4! [&>:is(tbody,tfoot)>tr>:last-child]:pe-4!";

export function Table({ className, ...props }: ComponentProps<typeof TablePrototipe>) {
  const isian = "[&_td_input:not([type=checkbox]):not([type=radio]):not([type=file])]:h-9! [&_td_[data-slot=select-trigger]]:h-9!";
  return <TablePrototipe className={cn(jarakTabel, isian, className)} {...props} />;
}

export function TeksSel({ children, className }: { children: string; className?: string }) {
  return <span title={children} className={cn("inline-block max-w-44 truncate align-middle", className)}>{children}</span>;
}

export const kolomNamaBarang = "w-36 min-w-36 max-w-36 lg:w-90 lg:min-w-72 lg:max-w-90";

export function TableCell({ children, ...props }: ComponentProps<typeof SelPrototipe>) {
  return <SelPrototipe {...props}>{typeof children === "string" ? <TeksSel>{children}</TeksSel> : children}</SelPrototipe>;
}
