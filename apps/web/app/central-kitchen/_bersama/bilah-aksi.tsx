"use client";

import { cloneElement, useEffect, useState, type CSSProperties, type ReactElement, type ReactNode, type Ref } from "react";
import { Ellipsis } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@ssn/ui/components/dropdown-menu";
import { cn } from "@ssn/ui/utils";
import { tombolUtamaHP } from "./kelas-tabel";
import { ikonAksi, TombolAksi, type JenisTombolAksi } from "./tombol-aksi";

type Tombol = ReactElement<{ className?: string }>;
export type AksiSekunderBilah = {
  aksi: JenisTombolAksi | "putuskan";
  label: string;
  jalankan: () => void;
  disabled?: boolean;
  merusak?: boolean;
  prioritas?: number;
  tombol?: Tombol;
};
type Pilihan = AksiSekunderBilah | false | null | undefined;

export type TindakanBilah = {
  sekunder?: readonly Pilihan[];
  utama?: Tombol | false | null;
};

const dasar =
  "sticky bottom-0 z-10 -mx-4 mt-auto grid gap-2 border-t bg-card px-4 pt-3 pb-[calc(--spacing(3)+env(safe-area-inset-bottom))]";
const ringkasLaptop = "md:mx-0 md:grid-cols-[1fr_auto] md:items-center md:px-6";
const barisHP = "max-sm:col-span-2";

function MenuBilahHP({ aksi, penuh }: { aksi: AksiSekunderBilah[]; penuh: boolean }) {
  const [terbuka, setTerbuka] = useState(false);
  useEffect(() => {
    if (!terbuka) return;
    // Isi menu dirender di portal. Menyembunyikan pemicu di sm tidak menutup isinya.
    const laptop = window.matchMedia("(min-width: 40rem)");
    const tutupDiLaptop = () => { if (laptop.matches) setTerbuka(false); };
    laptop.addEventListener("change", tutupDiLaptop);
    tutupDiLaptop();
    return () => laptop.removeEventListener("change", tutupDiLaptop);
  }, [terbuka]);

  return <DropdownMenu modal={false} open={terbuka} onOpenChange={setTerbuka}>
    <DropdownMenuTrigger asChild>
      <Button type="button" variant="outline" className={cn(tombolUtamaHP, "sm:hidden", penuh && barisHP)}>
        <Ellipsis aria-hidden="true" />Lainnya
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      {aksi.map((item) => {
        const Ikon = item.aksi === "putuskan" ? undefined : ikonAksi[item.aksi];
        return <DropdownMenuItem key={item.aksi} data-aksi={item.aksi}
          variant={item.merusak ? "destructive" : "default"} disabled={item.disabled} onSelect={item.jalankan}>
          {Ikon && <Ikon aria-hidden="true" />}{item.label}
        </DropdownMenuItem>;
      })}
    </DropdownMenuContent>
  </DropdownMenu>;
}

export function BilahAksi({
  sekunder = [], utama, ringkasan, ekor, label = "Ringkasan", jenis = "ringkasan", className,
  classNameAksi, sejajarBawah, ref, tabIndex, pisahkanAksi, style, id,
}: TindakanBilah & {
  ringkasan?: ReactNode;
  ekor?: ReactNode;
  label?: string;
  jenis?: "ringkasan" | "acuan" | "produksi" | "peraga";
  className?: string;
  classNameAksi?: string;
  sejajarBawah?: boolean;
  pisahkanAksi?: boolean;
  ref?: Ref<HTMLElement>;
  tabIndex?: number;
  style?: CSSProperties;
  id?: string;
}) {
  const aksi = sekunder.filter((item): item is AksiSekunderBilah => !!item);
  const langsung = aksi.filter((item) => !item.merusak)
    .sort((a, b) => (b.prioritas ?? 0) - (a.prioritas ?? 0)).slice(0, 2);
  const menu = aksi.filter((item) => !langsung.includes(item));
  const jumlah = langsung.length + Number(menu.length > 0);
  const sebaris = !!utama && jumlah === 1;
  const sendiri = jumlah % 2 === 1 && !sebaris;
  const isi = <div data-tombol-bilah className={cn(
    "grid grid-cols-2 gap-2 md:flex md:justify-end",
    jenis !== "peraga" && "md:flex-wrap sm:max-md:[&>[data-utama]]:col-span-2",
    jenis !== "peraga" && !utama && aksi.length === 1 && aksi[0].aksi === "void" && "md:col-span-full md:justify-start",
    jenis === "produksi" && "md:col-span-full",
    pisahkanAksi && "md:col-span-full md:[&>[data-utama]]:ml-auto",
    classNameAksi,
  )}>
    {aksi.map((item) => {
      const kelas = !langsung.includes(item) ? "max-sm:hidden" : !menu.length && sendiri && item === langsung.at(-1) ? barisHP : undefined;
      return item.tombol
        ? cloneElement(item.tombol, { key: item.aksi, className: cn(item.tombol.props.className, kelas) })
        : <TombolAksi key={item.aksi} type="button" aksi={item.aksi} className={kelas} disabled={item.disabled}
          onClick={item.jalankan}>{item.label}</TombolAksi>;
    })}
    {menu.length > 0 && <MenuBilahHP aksi={menu} penuh={sendiri} />}
    {utama && cloneElement(utama, { className: cn(utama.props.className, !sebaris && barisHP) })}
  </div>;

  const wadah = {
    "data-bilah-aksi": "",
    id,
    className: cn(dasar, jenis === "acuan" ? "-mb-4 md:-mx-6 md:px-6" : ringkasLaptop, sejajarBawah && "md:items-end", className),
    style,
  };
  const konten = <>{ringkasan}{isi}{ekor}</>;
  if (jenis === "produksi") return <div data-bilah="" {...wadah}>{konten}</div>;
  if (jenis === "acuan") return <footer aria-label={label} ref={ref} {...wadah}>{konten}</footer>;
  return <section aria-label={label} ref={ref} tabIndex={tabIndex} {...wadah}>{konten}</section>;
}
