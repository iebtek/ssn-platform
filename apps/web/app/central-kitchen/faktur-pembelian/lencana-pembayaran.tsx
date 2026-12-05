import { CircleCheck, LoaderCircle, TriangleAlert } from "lucide-react";
import { pembayaran, type StatusBayar } from "./data-nota";

export function LencanaPembayaran({ nilai }: { nilai: StatusBayar }) {
  const selesai = nilai === "siap_bayar" || nilai === "lunas";
  const Ikon = selesai ? CircleCheck : nilai === "perlu_cek" ? TriangleAlert : LoaderCircle;
  return <span className={"inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium " +
    (selesai ? "bg-success text-success-foreground" : nilai === "perlu_cek" ? "bg-destructive/10 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]" : "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200")}>
    <Ikon aria-hidden="true" className={"size-3 shrink-0" + (nilai === "menunggu_baca" ? " motion-safe:animate-spin" : "")} />
    {pembayaran[nilai]}
  </span>;
}

export function LencanaTanpaNota() {
  return <span className="inline-flex whitespace-nowrap rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground">Tanpa nota</span>;
}
