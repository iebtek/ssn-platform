import { Ban, Clock, Flame, Package, CircleCheck } from "lucide-react";

export const badge = {
  "Belum dicatat": [Clock, "bg-muted text-muted-foreground"],
  Dimasak: [Flame, "text-blue-900 dark:text-blue-200", "bg-blue-100 dark:bg-blue-950", "bg-blue-100/40 dark:bg-blue-950/40"],
  Dipacking: [Package, "text-warning-foreground", "bg-warning", "bg-warning/40"],
  Selesai: [CircleCheck, "text-success-foreground", "bg-success", "bg-success/40"],
  Void: [Ban, "bg-destructive/10 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]"],
} as const;
export type StatusLog = keyof typeof badge;
export function LencanaLog({ status, pudar = false, ukuran = "biasa" }: {
  status: StatusLog; pudar?: boolean; ukuran?: "biasa" | "tahap";
}) {
  const [Ikon, warna, latar = "", latarPudar = latar] = badge[status];
  const ukuranLencana = ukuran === "tahap" ? "px-2.5 py-1 text-sm" : "px-2 py-0.5 text-xs";
  const ukuranIkon = ukuran === "tahap" ? "size-4" : "size-3";
  return <span className={"inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-full font-medium " +
    ukuranLencana + " " + warna + " " + (pudar ? latarPudar : latar)}>
    <Ikon aria-hidden="true" className={ukuranIkon + (pudar ? " opacity-40" : "")} />{status}
  </span>;
}
