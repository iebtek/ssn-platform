import { Search } from "lucide-react";
import type { ReactNode } from "react";

export function BilahFilter({ label, cari, filter, kolom }: {
  label: string;
  cari: ReactNode;
  filter: ReactNode;
  kolom: ReactNode;
}) {
  return (
    <div role="toolbar" aria-label={label}
      className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-2 md:flex md:justify-between">
      <div className="contents md:flex md:min-w-0 md:flex-1 md:flex-wrap md:items-center md:gap-2 lg:flex-nowrap">
        <div className="relative col-start-1 row-start-1 w-40 min-w-0 max-w-full md:shrink-0 lg:w-56 [&_input]:pl-8">
          {cari && <Search data-ikon-cari aria-hidden className="pointer-events-none absolute inset-s-2.5 top-1/2 z-10 size-3.5 -translate-y-1/2 text-muted-foreground" />}
          {cari}
        </div>
        <div className="col-span-2 col-start-1 row-start-2 flex min-w-0 items-center gap-2 overflow-x-auto max-md:has-[[data-status-aktif]]:flex-wrap [&>*]:shrink-0 md:flex-wrap md:overflow-visible lg:flex-nowrap lg:overflow-x-auto">
          {filter}
        </div>
      </div>
      <div className="col-start-2 row-start-1 justify-self-end">{kolom}</div>
    </div>
  );
}
