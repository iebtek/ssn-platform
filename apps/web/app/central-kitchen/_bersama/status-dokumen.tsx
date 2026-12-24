import { Check, Minus, X } from "lucide-react";
import { warnaLangkah } from "../../_kerangka/warna-langkah";

export type TahapDokumen = {
  nama: string;
  keadaan: "selesai" | "sekarang" | "belum" | "dilewati" | "dilalui" | "batal";
  kini?: boolean;
  suara?: string;
};

const suaraBawaan = {
  selesai: "selesai", sekarang: "posisi sekarang", belum: "belum",
  dilewati: "dilewati", dilalui: "sudah dilalui", batal: "dibatalkan",
};
const ikon = { selesai: Check, dilalui: Check, dilewati: Minus, batal: X };
const abu = "bg-muted text-muted-foreground";
const warnaTitik = {
  selesai: warnaLangkah.selesai,
  sekarang: warnaLangkah.sekarang,
  belum: warnaLangkah.belum,
  dilewati: "border-2 border-dashed border-muted-foreground bg-card text-muted-foreground",
  dilalui: abu,
  batal: "bg-destructive/10 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]",
};
const warnaTeks = {
  selesai: "text-foreground", sekarang: "text-foreground", belum: "text-muted-foreground",
  dilewati: "text-muted-foreground", dilalui: "text-muted-foreground",
  batal: "text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]",
};

export function StatusDokumen({ label, tahap }: { label: string; tahap: TahapDokumen[] }) {
  const padat = tahap.length > 3;
  const jarak = padat ? " max-md:gap-0.5" : " max-md:gap-1";
  // Ruang sempit: tahap yang tidak aktif tinggal bulatan; namanya tetap dibaca pembaca layar.
  const sembunyi = tahap.length > 4 ? "@max-[480px]:sr-only" : padat ? "@max-[400px]:sr-only" : undefined;
  return <ol aria-label={label} className={"flex items-center gap-1.5 whitespace-nowrap py-1 text-[13px]" + jarak}>
    {tahap.map(({ nama, keadaan, kini, suara }, i) => {
      const aktif = kini || keadaan === "sekarang" || keadaan === "batal";
      const Ikon = keadaan === "sekarang" || keadaan === "belum" ? null : ikon[keadaan];
      const sebelumnya = tahap[i - 1]?.keadaan;
      const garis = !sebelumnya ? "" : "before:w-4 before:content-[''] " + (padat ? "max-md:before:w-1.5 " : "max-md:before:w-2.5 ") +
        (keadaan === "dilewati" || sebelumnya === "dilewati" ? "before:border-t-2 before:border-dashed before:border-border"
          : "before:h-0.5 before:rounded-full " + (sebelumnya === "selesai" ? "before:bg-success-foreground" : "before:bg-border"));
      return <li key={nama} data-keadaan={keadaan} aria-current={aktif ? "step" : undefined}
        className={"relative flex items-center gap-1.5" + jarak + " " + warnaTeks[keadaan] + (aktif ? " font-bold " : " ") + garis}>
        <span aria-hidden="true" data-titik className={"flex size-5 flex-none items-center justify-center rounded-full text-[11px] font-bold " + warnaTitik[keadaan]}>
          {Ikon ? <Ikon className="size-3 stroke-[3]" /> : i + 1}
        </span>
        <span className={aktif ? undefined : sembunyi}>{nama}<span className="sr-only">, {suara ?? suaraBawaan[keadaan]}</span></span>
      </li>;
    })}
  </ol>;
}
