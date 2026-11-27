import type { ComponentProps } from "react";
import { cn } from "@ssn/ui/utils";
import { Table as TablePrototipe } from "../../gaya/b/_ui/table";

export { TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../gaya/b/_ui/table";

// Dua sel bersebelahan memberi jarak 12 px. Kepala bertingkat hanya punya
// tepi luar pada baris pertamanya karena kolom di tepi memakai rowSpan.
export const jarakTabel =
  "[&>*>tr>:is(th,td)]:px-1.5! " +
  "[&>thead>tr:first-child>:first-child]:ps-4! [&>thead>tr:first-child>:last-child]:pe-4! " +
  "[&>:is(tbody,tfoot)>tr>:first-child]:ps-4! [&>:is(tbody,tfoot)>tr>:last-child]:pe-4!";

export function Table({ className, ...props }: ComponentProps<typeof TablePrototipe>) {
  return <TablePrototipe className={cn(jarakTabel, className)} {...props} />;
}
