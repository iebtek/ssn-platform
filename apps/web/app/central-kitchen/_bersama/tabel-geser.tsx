"use client";

import { useSyncExternalStore, type ReactNode, type UIEvent } from "react";
import { cn } from "@ssn/ui/utils";
import "./tabel-geser.css";

const mediaHP = "(width < 40rem)";
function pantau(berubah: () => void) {
  const media = matchMedia(mediaHP);
  media.addEventListener("change", berubah);
  return () => media.removeEventListener("change", berubah);
}
export function useHP() {
  return useSyncExternalStore(pantau, () => matchMedia(mediaHP).matches, () => false);
}

function tandaiGeser(e: UIEvent<HTMLDivElement>) {
  const target = e.target as HTMLElement;
  if (target.matches("[data-slot=table-container]"))
    e.currentTarget.toggleAttribute("data-bergeser", target.scrollLeft > 0);
}

export function TabelGeser({ children, hapus, pemilih, className }: {
  children: ReactNode; hapus?: boolean; pemilih?: boolean; className?: string;
}) {
  return <div data-tabel-geser={pemilih ? "pemilih" : "isian"} data-hapus={hapus || undefined}
    className={cn("contents", className)} onScrollCapture={tandaiGeser}>{children}</div>;
}

export function CentangHP({ children }: { children: ReactNode }) {
  return <label className="max-sm:-my-2 max-sm:-ms-3 max-sm:flex max-sm:size-11 max-sm:items-center max-sm:justify-center sm:contents">{children}</label>;
}
