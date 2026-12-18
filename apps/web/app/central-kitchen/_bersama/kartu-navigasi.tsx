import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";

type Tujuan = { href: string; onClick?: never; disabled?: never } | { href?: never; onClick: () => void; disabled?: boolean };

export function KartuNavigasi({ judul, keterangan, ikon: Ikon, href, onClick, sekunder, disabled }: Tujuan & {
  judul: string; keterangan: string; ikon: LucideIcon; sekunder?: boolean;
}) {
  const kelas = "flex min-h-[4.625rem] w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left shadow-sm hover:border-primary disabled:opacity-50 disabled:hover:border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring " + (sekunder ? "bg-muted" : "bg-card");
  const isi = <>
    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-action-primary"><Ikon aria-hidden className="size-5" /></span>
    <span className="grid min-w-0 flex-1 gap-0.5">
      <span className="text-sm font-semibold">{judul}</span>
      <span className="text-xs text-muted-foreground">{keterangan}</span>
    </span>
    <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
  </>;
  return href !== undefined ? <Link href={href} className={kelas} aria-label={judul}>{isi}</Link>
    : <button type="button" onClick={onClick} disabled={disabled} className={kelas} aria-label={judul}>{isi}</button>;
}
