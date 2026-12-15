import Link from "next/link";
import { Ban, CircleAlert, CircleCheck, Clock, TriangleAlert } from "lucide-react";
import { Card } from "../gaya/b/_ui/card";

export const labelStatusWallet = {
  belum_tercatat: "Menunggu Wallet", tercatat: "Tercatat", gagal: "Gagal", manual: "Tercatat · manual",
  dibatalkan: "Dibatalkan", menghapus: "Menghapus di Wallet…", gagal_hapus: "Gagal hapus",
  hapus_manual: "Hapus manual di Wallet",
};
export type NilaiStatusWallet = keyof typeof labelStatusWallet;
const ikon = {
  belum_tercatat: Clock, tercatat: CircleCheck, gagal: CircleAlert, manual: CircleCheck, dibatalkan: Ban,
  menghapus: Clock, gagal_hapus: CircleAlert, hapus_manual: TriangleAlert,
};
const warna = {
  belum_tercatat: "bg-warning text-warning-foreground",
  tercatat: "bg-success text-success-foreground",
  gagal: "bg-destructive/10 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]",
  manual: "bg-success text-success-foreground",
  dibatalkan: "bg-muted text-muted-foreground",
  menghapus: "bg-warning text-warning-foreground",
  gagal_hapus: "bg-destructive/10 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]",
  hapus_manual: "bg-warning text-warning-foreground",
};

export function StatusWallet({ status }: { status: NilaiStatusWallet }) {
  const Ikon = ikon[status];
  return <span className={"inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium " + warna[status]}>
    <Ikon aria-hidden className="size-3" />{labelStatusWallet[status]}
  </span>;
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
