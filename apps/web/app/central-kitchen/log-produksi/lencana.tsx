import { Ban, Clock, Flame, Package, CircleCheck } from "lucide-react";

export const badge = {
  "Belum dicatat": [Clock, "bg-muted text-muted-foreground"],
  Dimasak: [Flame, "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200"],
  Dipacking: [Package, "bg-warning text-warning-foreground"],
  Selesai: [CircleCheck, "bg-success text-success-foreground"],
  Void: [Ban, "bg-destructive/10 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]"],
} as const;
export type StatusLog = keyof typeof badge;
export function LencanaLog({ status }: { status: StatusLog }) {
  const [Ikon, warna] = badge[status];
  return <span className={"inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium " + warna}>
    <Ikon aria-hidden="true" className="size-3" />{status}
  </span>;
}
