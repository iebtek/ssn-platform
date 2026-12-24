import { Ban, Clock, ClipboardCheck, Flame, Package, CircleCheck } from "lucide-react";

export const badge = {
  "Belum dicatat": [Clock, "bg-muted text-muted-foreground"],
  Dimasak: [Flame, "text-blue-900 dark:text-blue-200", "bg-blue-100 dark:bg-blue-950"],
  Dipacking: [Package, "text-warning-foreground", "bg-warning"],
  Periksa: [ClipboardCheck, "text-violet-900 dark:text-violet-200", "bg-violet-100 dark:bg-violet-950"],
  Selesai: [CircleCheck, "text-success-foreground", "bg-success"],
  Void: [Ban, "bg-destructive/10 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]"],
} as const;
export type StatusLog = keyof typeof badge;
export function LencanaLog({ status, ukuran = "biasa" }: {
  status: StatusLog; ukuran?: "biasa" | "tahap";
}) {
  const [Ikon, warna, latar = ""] = badge[status];
  const ukuranLencana = ukuran === "tahap" ? "px-2.5 py-1 text-sm" : "px-2 py-0.5 text-xs";
  const ukuranIkon = ukuran === "tahap" ? "size-4" : "size-3";
  return <span className={"inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-full font-medium " +
    ukuranLencana + " " + warna + " " + latar}>
    <Ikon aria-hidden="true" className={ukuranIkon} />{status}
  </span>;
}
