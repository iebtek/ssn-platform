import { Ban, Wallet, Check, CircleCheck, Eye, FileText, MessageCircle, Pencil, Plus, Printer, Receipt, Save, Send, Settings2, Trash2, Upload, X } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { cn } from "@ssn/ui/utils";
import type { ComponentProps } from "react";
import { tombolUtamaHP } from "./kelas-tabel";

export const ikonAksi = {
  bayar: Wallet, void: Ban, hapus: Trash2, ubah: Pencil, cetak: Printer, wa: MessageCircle, draf: Save,
  simpan: Check, tambah: Plus, faktur: Receipt, import: Upload, lihat: Eye, kolom: Settings2, batal: X,
  "pakai-po": FileText, setujui: CircleCheck, kirim: Send,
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
