import Link from "next/link";
import { TriangleAlert } from "lucide-react";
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

export function WalletTerputus({ sejak, menunggu, tautan }: { sejak: string; menunggu?: number; tautan?: boolean }) {
  return <Card role="status" className="flex-row items-start gap-3 bg-warning p-3 text-sm text-warning-foreground">
    <TriangleAlert aria-hidden className="size-5 shrink-0" />
    <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p><strong>Sambungan Wallet terputus sejak {tanggal.format(new Date(sejak))}.</strong></p>
        <p>Pembayaran tetap bisa disimpan. Owner dapat menyambungkan kembali dari Pengaturan Wallet.</p>
        {menunggu !== undefined && <p>{menunggu} kiriman tertahan.</p>}
      </div>
      {tautan && <div className="shrink-0"><TautanSambunganWallet /></div>}
    </div>
  </Card>;
}
