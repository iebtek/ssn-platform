"use client";

import { createContext, type ReactNode } from "react";
import "./kartu-barang-hp.css";

export const paddingKartuBarangHP = "max-sm:[&&>tbody>tr>td]:p-0!";
export const dalamKartuBarangHP = createContext(false);

export function KartuBarangHP({ children, className, pemilih }: { children: ReactNode; className?: string; pemilih?: boolean }) {
  return <dalamKartuBarangHP.Provider value>
    <div data-kartu-pemilih={pemilih || undefined} className={"kartu-barang-hp contents " + (className ?? "")}>{children}</div>
  </dalamKartuBarangHP.Provider>;
}

export function LabelBarangHP({ children }: { children: string }) {
  return <span aria-hidden="true" className="mb-1 hidden whitespace-normal text-left text-xs font-medium text-muted-foreground max-sm:block">{children}</span>;
}
