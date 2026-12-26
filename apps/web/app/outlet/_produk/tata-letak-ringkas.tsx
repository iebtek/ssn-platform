"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { Check, ChevronDown, TriangleAlert } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { cn } from "@ssn/ui/utils";
import { KartuRingkasan } from "../../central-kitchen/rencana-produksi/kartu-ringkasan";

export type KeadaanLangkah = "Selesai" | "Belum" | "Perlu diisi" | "Perlu dicek";

/** Lebar HP (<= 767 px), untuk memilih bentuk tombol aksi daftar. */
export function useHp() {
  const [hp, setHp] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const sync = () => setHp(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return hp;
}

const merah = "text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]";
export const nadaLangkah: Record<KeadaanLangkah, { bulat: string; teks: string }> = {
  Selesai: { bulat: "border-success-foreground bg-success-foreground text-background", teks: "text-success-foreground" },
  Belum: { bulat: "border-muted bg-muted text-muted-foreground", teks: "text-muted-foreground" },
  "Perlu diisi": { bulat: "border-current bg-destructive/10 " + merah, teks: merah },
  "Perlu dicek": {
    bulat: "border-current bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200",
    teks: "text-violet-900 dark:text-violet-200",
  },
};
const berjalan = "border border-warning-foreground/40 bg-warning text-warning-foreground";

export function TitikLangkah({ nomor, keadaan, sekarang }: { nomor: number; keadaan: KeadaanLangkah; sekarang?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-5 flex-none items-center justify-center rounded-full border-2 text-[11px] leading-none font-bold",
        sekarang ? berjalan : nadaLangkah[keadaan].bulat,
      )}
    >
      {keadaan === "Perlu diisi" ? (
        "!"
      ) : keadaan === "Perlu dicek" ? (
        <TriangleAlert className="size-3" />
      ) : keadaan === "Selesai" && !sekarang ? (
        <Check className="size-3 stroke-[3]" />
      ) : (
        nomor
      )}
    </span>
  );
}

export type LangkahKecil = {
  judul: string;
  pendek?: string;
  keadaan: KeadaanLangkah;
  sekarang: boolean;
  suara?: string;
};

export function PenandaRingkas({ langkah, pilih }: { langkah: LangkahKecil[]; pilih: (i: number) => void }) {
  return (
    <ol aria-label="Bagian formulir" className="flex min-w-0 items-center text-[13px] whitespace-nowrap md:gap-1">
      {langkah.map((l, i) => (
        <li
          key={l.judul}
          aria-current={l.sekarang ? "step" : undefined}
          data-keadaan={l.keadaan}
          className={cn(
            "flex items-center md:gap-1",
            l.sekarang && "min-w-0",
            i > 0 && "before:h-0.5 before:w-2 before:flex-none before:rounded-full before:content-[''] md:before:w-3",
            i > 0 && (langkah[i - 1].keadaan === "Selesai" ? "before:bg-success-foreground" : "before:bg-border"),
          )}
        >
          <button
            type="button"
            onClick={() => pilih(i)}
            aria-label={"Buka " + l.judul + ", " + (l.suara ?? l.keadaan)}
            title={l.judul}
            className={cn(
              "flex min-h-11 min-w-0 cursor-pointer items-center gap-1.5 rounded-md px-1 hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring md:min-h-8",
              l.sekarang ? "font-bold" : l.keadaan === "Selesai" ? "text-foreground" : nadaLangkah[l.keadaan].teks,
            )}
          >
            <TitikLangkah nomor={i + 1} keadaan={l.keadaan} sekarang={l.sekarang} />
            <span className={cn("truncate", !l.sekarang && "@max-[520px]:hidden")}>
              <span className="@min-[520px]:hidden">{l.judul}</span>
              <span className="@max-[520px]:hidden">{l.pendek ?? l.judul}</span>
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}

export type IsiSamping = {
  judul?: string;
  baris: readonly (readonly [string, string])[];
  catatan?: string;
  angka?: "modal" | "margin";
  rugi?: boolean;
};

export const kelasBilahProduk = {
  angka: "min-w-0 @min-[880px]:hidden",
  wadah: "@max-[560px]:md:grid-cols-1",
  aksi: "@min-[880px]:col-span-full",
};

export function TataLetakRingkas({
  kepala,
  penanda,
  samping,
  children,
}: {
  kepala: ReactNode;
  penanda?: ReactNode;
  samping: IsiSamping;
  children: ReactNode;
}) {
  const [buka, setBuka] = useState(false);
  const id = useId();
  return (
    <>
      <div className="flex min-w-0 flex-wrap items-end gap-x-6 gap-y-2">
        <div className="min-w-0 flex-auto">{kepala}</div>
        {penanda && <div className="ms-auto max-w-full min-w-0 max-md:ms-0 max-md:w-full">{penanda}</div>}
      </div>
      <div className="grid min-w-0 grid-cols-1 items-start gap-4 @min-[880px]:grid-cols-[minmax(0,1fr)_--spacing(75)]">
        <div className="grid min-w-0 grid-cols-1 gap-4">{children}</div>
        <aside className="min-w-0 @min-[880px]:sticky @min-[880px]:top-4">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 w-full justify-between @min-[880px]:hidden"
            aria-expanded={buka}
            aria-controls={id}
            onClick={() => setBuka((v) => !v)}
          >
            {samping.judul ?? "Ringkasan"}
            <ChevronDown aria-hidden="true" className={cn("size-4", buka && "rotate-180")} />
          </Button>
          <div
            id={id}
            className={cn(
              "@min-[880px]:block",
              buka ? "mt-2 @min-[880px]:mt-0" : "hidden",
              samping.angka === "margin" && "[&_dl>div:last-child_dd]:whitespace-pre-line",
              samping.rugi && "[&_dl>div:last-child_dd]:text-destructive",
            )}
          >
            <KartuRingkasan
              judul={samping.judul ?? "Ringkasan"}
              baris={samping.baris}
              tambahan={samping.catatan && <p className="text-xs text-muted-foreground">{samping.catatan}</p>}
            />
          </div>
        </aside>
      </div>
    </>
  );
}

