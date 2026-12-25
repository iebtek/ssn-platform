import { Check } from "lucide-react";
import { cn } from "@ssn/ui/utils";
import { warnaLangkah } from "../../_kerangka/warna-langkah";

export function Stepper({ langkah, aktif }: {
  langkah: readonly { judul: string; keterangan?: string }[];
  aktif: number;
}) {
  return <ol aria-label="Langkah" className="flex w-full flex-col gap-3 md:flex-row">
    {langkah.map(({ judul, keterangan }, i) => {
      const selesai = i < aktif;
      const sekarang = i === aktif;
      return <li key={judul} aria-current={sekarang ? "step" : undefined} className={cn(
        "relative grid min-w-0 flex-1 grid-cols-[auto_1fr] items-start gap-x-3 md:grid-cols-1 md:gap-y-2",
        i < langkah.length - 1 && "before:absolute before:left-4 before:top-8 before:h-full before:w-px before:bg-border md:before:top-4 md:before:h-px md:before:w-full",
        selesai && "before:bg-success-foreground",
      )}>
        <span className={cn("relative grid size-8 place-items-center rounded-full text-sm font-semibold",
          warnaLangkah[selesai ? "selesai" : sekarang ? "sekarang" : "belum"])}>
          {selesai ? <Check aria-hidden className="size-4" /> : i + 1}
        </span>
        <div className="pb-2">
          <p className={cn("text-xs font-medium uppercase", selesai ? "font-bold text-success-foreground"
            : sekarang ? "font-bold text-warning-foreground" : "text-muted-foreground")}>
            {selesai ? "Selesai" : sekarang ? "Sekarang" : "Belum"}
          </p>
          <p className="font-semibold">{judul}</p>
          {keterangan && <p className="text-sm text-muted-foreground">{keterangan}</p>}
        </div>
      </li>;
    })}
  </ol>;
}
