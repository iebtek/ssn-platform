import { useId, useState } from "react";
import { CircleAlert } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "@ssn/ui/components/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";

const pesan = "Catatan wajib bila Bonus atau Potongan lain diisi.";

export function CatatanBaris({ nama, nilai, wajib, bacaSaja, sibuk, ubah }: {
  nama: string; nilai: string; wajib: boolean; bacaSaja: boolean; sibuk: boolean; ubah: (teks: string) => void;
}) {
  const deskripsi = useId();
  const [buka, aturBuka] = useState(false);
  const [tooltip, aturTooltip] = useState(false);
  if (bacaSaja) return <TeksSel className="max-w-48" bukaSaatDiketuk>{nilai || "—"}</TeksSel>;
  return <div className="flex w-52 items-center gap-1">
    <Input aria-label={"Catatan " + nama} aria-invalid={wajib || undefined}
      aria-describedby={wajib ? deskripsi : undefined} className="min-w-0 bg-background"
      disabled={sibuk} maxLength={500} value={nilai} onChange={(e) => ubah(e.target.value)} />
    {wajib && <>
      <span id={deskripsi} className="sr-only">{pesan}</span>
      <Popover open={buka} onOpenChange={aturBuka}>
        <Tooltip open={!buka && tooltip} onOpenChange={aturTooltip}>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <Button variant="ghost" type="button" size="icon-sm" aria-label={"Catatan wajib " + nama}
                className="shrink-0 text-destructive"><CircleAlert aria-hidden /></Button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent className="max-w-64 whitespace-normal">{pesan}</TooltipContent>
        </Tooltip>
        <PopoverContent aria-label="Alasan catatan wajib" className="w-auto max-w-64 text-sm"
          onOpenAutoFocus={(e) => e.preventDefault()}>{pesan}</PopoverContent>
      </Popover>
    </>}
  </div>;
}
