import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, Clock, TriangleAlert } from "lucide-react";
import { Card } from "../gaya/b/_ui/card";

export const labelStatusWallet = { belum_tercatat: "Belum tercatat", tercatat: "Tercatat", gagal: "Gagal" };
type Status = keyof typeof labelStatusWallet;
const ikon = { belum_tercatat: Clock, tercatat: CircleCheck, gagal: CircleAlert };
const warna = {
  belum_tercatat: "bg-muted text-muted-foreground",
  tercatat: "bg-success text-success-foreground",
  gagal: "bg-warning text-warning-foreground",
};

export function StatusWallet({ status }: { status: Status }) {
  const Ikon = ikon[status];
  return <span className={"inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium " + warna[status]}>
    <Ikon aria-hidden className="size-3" />{labelStatusWallet[status]}
  </span>;
}

const tanggal = new Intl.DateTimeFormat("id-ID", { dateStyle: "short", timeZone: "Asia/Jakarta" });

export function WalletTerputus({ sejak, menunggu, tautan }: { sejak: string; menunggu?: number; tautan?: ReactNode }) {
  return <Card role="status" className="flex-row items-start gap-3 bg-warning p-3 text-sm text-warning-foreground">
    <TriangleAlert aria-hidden className="size-5 shrink-0" />
    <div>
      <p><strong>Sambungan Wallet terputus sejak {tanggal.format(new Date(sejak))}.</strong></p>
      <p>Pembayaran tetap bisa disimpan. Owner dapat menyambungkan kembali dari Pengaturan Wallet.</p>
      {!!menunggu && <p>{menunggu} pembayaran menunggu.</p>}
      {tautan}
    </div>
  </Card>;
}
