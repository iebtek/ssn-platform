import type { ReactNode } from "react";

export function DuaKolom({ kepala, ringkasan, children, bilah }: {
  kepala: ReactNode;
  ringkasan: ReactNode;
  children: ReactNode;
  bilah?: ReactNode;
}) {
  return (
    <section className="@container flex min-w-0 flex-1 flex-col gap-4">
      {kepala}
      <div className="grid min-w-0 items-start gap-4 @min-[1000px]:grid-cols-[minmax(0,1fr)_17rem]">
        <aside className="min-w-0 @min-[1000px]:sticky @min-[1000px]:top-2 @min-[1000px]:col-start-2 @min-[1000px]:row-start-1">
          {ringkasan}
        </aside>
        <div className="grid min-w-0 gap-4 @min-[1000px]:col-start-1 @min-[1000px]:row-start-1">{children}</div>
      </div>
      {bilah}
    </section>
  );
}

export function BilahAcuan({ label, nilai, children }: {
  label: string; nilai: string; children: ReactNode;
}) {
  return (
    <footer aria-label="Aksi acuan"
      className="sticky bottom-0 z-10 -mx-4 -mb-4 mt-auto grid gap-2 border-t bg-card px-4 pt-3 pb-[calc(--spacing(3)+env(safe-area-inset-bottom))] md:-mx-6 md:px-6">
      <div className="flex justify-between gap-2 text-sm @min-[1000px]:hidden"><span>{label}</span><strong>{nilai}</strong></div>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">{children}</div>
    </footer>
  );
}
