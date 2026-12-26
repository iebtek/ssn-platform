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

const tombolBahaya = "border-bahaya/35 text-action-bahaya hover:bg-bahaya/10";

export function TombolAksi({ aksi, utama, tanpaIkon = false, className, children, ...props }:
  Omit<ComponentProps<typeof Button>, "variant"> & { aksi: JenisTombolAksi | "putuskan"; utama?: boolean; tanpaIkon?: boolean }) {
  const Ikon = tanpaIkon || aksi === "putuskan" ? undefined : ikonAksi[aksi];
  return <Button {...props} variant={utama ? "default" : "outline"} data-aksi={aksi} data-utama={utama || undefined}
    className={cn(tombolUtamaHP, "whitespace-normal", (aksi === "void" || aksi === "hapus" || aksi === "putuskan") && tombolBahaya, className)}>
    {Ikon && <Ikon aria-hidden="true" />}{children}
  </Button>;
}
