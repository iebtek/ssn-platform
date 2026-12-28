import { CircleCheck, LoaderCircle, TriangleAlert } from "lucide-react";
import { LencanaTanpaNota } from "../../central-kitchen/faktur-pembelian/lencana-pembayaran";
import { labelCek, type Ringkas } from "./data";

export function LencanaPemeriksaan({ d }: { d: Pick<Ringkas, "status" | "cek" | "alasan_tanpa_nota"> }) {
  const sudah = d.cek === "Harga sudah dicek", dibaca = d.cek === "Menunggu baca";
  const Ikon = sudah ? CircleCheck : dibaca ? LoaderCircle : TriangleAlert;
  return <span className="inline-flex flex-wrap items-center gap-1">
    {d.status === "Diterima" && d.cek && <span className={"inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs " +
      (sudah ? "bg-success text-success-foreground" : dibaca ? "bg-muted text-muted-foreground" : "bg-destructive/10 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]")}>
      <Ikon aria-hidden className={"size-3 shrink-0" + (dibaca ? " animate-spin motion-reduce:animate-none" : "")} />{labelCek(d.cek)}</span>}
    {d.alasan_tanpa_nota ? <LencanaTanpaNota /> : d.status !== "Diterima" && "—"}
  </span>;
}
