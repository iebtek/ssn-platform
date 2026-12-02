import { Ban, Check, Eye, MessageCircle, Pencil, Plus, Printer, Receipt, Save, Settings2, Trash2, Upload } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { cn } from "@ssn/ui/utils";
import type { ComponentProps, ReactNode } from "react";
import { tombolUtamaHP } from "./kelas-tabel";

export const ikonAksi = {
  void: Ban, hapus: Trash2, ubah: Pencil, cetak: Printer, wa: MessageCircle, draf: Save,
  simpan: Check, tambah: Plus, faktur: Receipt, import: Upload, lihat: Eye, kolom: Settings2, batal: null,
};
export type JenisTombolAksi = keyof typeof ikonAksi;

const tombolBahaya = "border-destructive/35 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))] hover:bg-destructive/10";

export function TombolAksi({ aksi, utama, className, children, ...props }:
  Omit<ComponentProps<typeof Button>, "variant"> & { aksi: JenisTombolAksi; utama?: boolean }) {
  const Ikon = ikonAksi[aksi];
  return <Button {...props} variant={utama ? "default" : "outline"} data-aksi={aksi} data-utama={utama || undefined}
    className={cn(tombolUtamaHP, "whitespace-normal", (aksi === "void" || aksi === "hapus") && tombolBahaya, className)}>
    {Ikon && <Ikon aria-hidden="true" />}{children}
  </Button>;
}

export function TombolBilah({ children, className }: { children: ReactNode; className?: string }) {
  return <div data-tombol-bilah className={cn(
    "grid grid-cols-2 gap-2 md:flex md:flex-wrap md:justify-end max-md:[&>[data-utama]]:col-span-2",
    "md:[&:has(>[data-aksi=void]:only-child)]:col-span-full md:[&:has(>[data-aksi=void]:only-child)]:justify-start",
    className,
  )}>{children}</div>;
}
