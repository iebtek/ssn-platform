import Link from "next/link";
import { CircleHelp, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@ssn/ui/components/button";
import { Popover, PopoverContent, PopoverTrigger } from "@ssn/ui/components/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";
import { Status } from "../central-kitchen/_bersama/status";
import { Card } from "../gaya/b/_ui/card";

export const labelStatusWallet = {
  belum_tercatat: "Menunggu Wallet", tercatat: "Tercatat", gagal: "Gagal", manual: "Tercatat · manual",
  dibatalkan: "Dibatalkan", menghapus: "Menghapus di Wallet…", gagal_hapus: "Gagal hapus",
  hapus_manual: "Hapus manual di Wallet",
};
export type NilaiStatusWallet = keyof typeof labelStatusWallet;
const varianStatusWallet = {
  belum_tercatat: "Menunggu", tercatat: "Final", gagal: "Gagal", manual: "Final",
  dibatalkan: "Nonaktif", menghapus: "Menunggu", gagal_hapus: "Gagal", hapus_manual: "Menipis",
} as const;

export function StatusWallet({ status }: { status: NilaiStatusWallet }) {
  return <Status nilai={labelStatusWallet[status]} varian={varianStatusWallet[status]} />;
}

const tanggal = new Intl.DateTimeFormat("id-ID", { dateStyle: "short", timeZone: "Asia/Jakarta" });

export const alamatSambunganWallet = "/head-office/pengaturan-wallet/#sambungan";

export function TautanSambunganWallet() {
  return <Link className="underline" href={alamatSambunganWallet}>Cara menyambungkan →</Link>;
}

export function BantuanSambunganWallet() {
  return <Popover>
    <Tooltip>
      <TooltipTrigger asChild>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" size="icon" aria-label="Cara menyambungkan">
            <CircleHelp aria-hidden />
          </Button>
        </PopoverTrigger>
      </TooltipTrigger>
      <TooltipContent>Cara menyambungkan</TooltipContent>
    </Tooltip>
    <PopoverContent aria-label="Cara menyambungkan" align="end"
      onOpenAutoFocus={(event) => {
        const tautan = (event.currentTarget as HTMLElement | null)?.querySelector("a");
        if (!tautan) return;
        event.preventDefault();
        tautan.focus();
      }}
      className="grid max-w-[calc(100vw-2rem)] gap-2 text-sm">
      <ol className="grid list-decimal gap-1 pl-5">
        <li>Buka Pengaturan di aplikasi Wallet dan buat token di bagian REST API.</li>
        <li>Buka tab Sambungan di Pengaturan Wallet, tempel token, lalu klik Simpan.</li>
      </ol>
      <Link className="font-medium text-action-primary underline" href={alamatSambunganWallet}>Buka Pengaturan Wallet</Link>
    </PopoverContent>
  </Popover>;
}
export function WalletTerputus({ sejak, menunggu, tautan, bantuan }: {
  sejak: string; menunggu?: number; tautan?: boolean; bantuan?: ReactNode;
}) {
  return <Card role="status" className="flex-row items-start gap-3 bg-warning p-3 text-sm text-warning-foreground">
    <TriangleAlert aria-hidden className="size-5 shrink-0" />
    <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p><strong>Sambungan Wallet terputus sejak {tanggal.format(new Date(sejak))}.</strong></p>
        <p>Pembayaran tetap bisa disimpan. Owner dapat menyambungkan kembali dari Pengaturan Wallet.</p>
        {menunggu !== undefined && <p>{menunggu} kiriman tertahan.</p>}
      </div>
      {(bantuan || tautan) && <div className="shrink-0">{bantuan ?? <TautanSambunganWallet />}</div>}
    </div>
  </Card>;
}
