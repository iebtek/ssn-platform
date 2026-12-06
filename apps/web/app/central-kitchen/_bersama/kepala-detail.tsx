import type { ReactNode } from "react";
import { Status } from "./status";
import { TeksSel } from "./tabel-dasar";

export const nomorOtomatis = "Nomor otomatis saat disimpan";

export function KepalaDetail({ kembali, judul, status, statusTambahan, identitas }: {
  kembali?: ReactNode;
  judul: string;
  status?: string;
  statusTambahan?: ReactNode;
  identitas?: string;
}) {
  return (
    <header className="grid min-w-0 gap-2" data-kepala-detail>
      {kembali}
      <div className="min-w-0">
        <div className={"flex items-center gap-2 " + (statusTambahan ? "flex-wrap" : "whitespace-nowrap")}>
          <h1 className="text-2xl font-bold tracking-tight">{judul}</h1>
          {status && <Status nilai={status} />}{statusTambahan}
        </div>
        {identitas && <p className="text-base text-muted-foreground"><TeksSel className="block max-w-full">{identitas}</TeksSel></p>}
      </div>
    </header>
  );
}
