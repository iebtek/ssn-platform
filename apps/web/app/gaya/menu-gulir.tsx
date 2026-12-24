"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { SidebarContent, useSidebar } from "@ssn/ui/components/sidebar";

export const tampilkanMenuAktif = "ssn-menu-tampilkan-aktif";
const tinggiPetunjuk = 48;

export function DaftarMenu({ kunci, children }: { kunci: string; children: ReactNode }) {
  const { state } = useSidebar();
  const wadah = useRef<HTMLDivElement>(null);
  const [adaLagi, setAdaLagi] = useState(false);

  useEffect(() => {
    const kotak = wadah.current;
    if (!kotak) return;
    const periksa = () => setAdaLagi(kotak.scrollHeight - kotak.scrollTop - kotak.clientHeight > 1);
    const pengamat = new ResizeObserver(periksa);
    [kotak, ...kotak.children].forEach((elemen) => pengamat.observe(elemen));
    kotak.addEventListener("scroll", periksa, { passive: true });
    return () => {
      pengamat.disconnect();
      kotak.removeEventListener("scroll", periksa);
    };
  }, []);

  useEffect(() => {
    const tampilkan = () => {
      const kotak = wadah.current;
      const aktif = kotak?.querySelector('[aria-current="page"], [data-ikon-subgrup][aria-current="true"]');
      if (!kotak || !aktif) return;
      if (aktif === kotak.querySelector("a")) {
        kotak.scrollTop = 0;
        return;
      }
      const batas = kotak.getBoundingClientRect();
      const baris = aktif.getBoundingClientRect();
      const bawah = batas.bottom - tinggiPetunjuk;
      if (baris.bottom > bawah) kotak.scrollTop += baris.bottom - bawah;
      else if (baris.top < batas.top) kotak.scrollTop -= batas.top - baris.top + 8;
    };
    let jeda = window.setTimeout(tampilkan, 250);
    const ulangi = () => {
      window.clearTimeout(jeda);
      jeda = window.setTimeout(tampilkan, 250);
    };
    window.addEventListener(tampilkanMenuAktif, ulangi);
    return () => {
      window.clearTimeout(jeda);
      window.removeEventListener(tampilkanMenuAktif, ulangi);
    };
  }, [kunci, state]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <SidebarContent
        ref={wadah}
        className="scroll-pb-12 overflow-x-hidden [scrollbar-width:thin] group-data-[collapsible=icon]:overflow-y-auto"
      >
        {children}
      </SidebarContent>
      {adaLagi && (
        <div
          aria-hidden="true"
          data-petunjuk-lagi
          className="pointer-events-none absolute inset-x-0 bottom-0 flex h-12 items-end justify-center bg-linear-to-t from-sidebar from-25% to-transparent"
        >
          <ChevronDown className="size-4 text-muted-foreground" />
        </div>
      )}
    </div>
  );
}
