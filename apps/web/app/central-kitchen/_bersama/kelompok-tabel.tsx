import type { ReactNode } from "react";
import { TableCell, TableRow } from "./tabel-dasar";

export type KelompokTabel = {
  id: string;
  judul: ReactNode;
  keterangan?: ReactNode;
};

export function JudulKelompok({ kelompok, kolom, lanjutan }: {
  kelompok: KelompokTabel;
  kolom: number;
  lanjutan?: boolean;
}) {
  return (
    <TableRow className="bg-muted hover:bg-muted">
      <TableCell colSpan={kolom} className="font-semibold">
        <div data-geser-lebar>
          {kelompok.judul}{lanjutan && " (lanjutan)"}
          {kelompok.keterangan && <span className="ml-2 text-xs font-normal text-muted-foreground md:ml-0 md:block">{kelompok.keterangan}</span>}
        </div>
      </TableCell>
    </TableRow>
  );
}
